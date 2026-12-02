import NextAuth, { CredentialsSignin, type DefaultSession } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import GitHub from "next-auth/providers/github";
import Google from "next-auth/providers/google";
import { clientIp, rateLimit } from "@/backend/lib/rate-limit";
import { verifyCredentials } from "@/backend/services/auth/login";
import { findOrCreateOAuthUser, type UserRole } from "@/backend/repositories/users";

declare module "next-auth" {
  interface User {
    role?: UserRole;
  }
  interface Session {
    user: { id: string; role: UserRole } & DefaultSession["user"];
  }
}

/** Social logins are only offered when their keys are set in apps/web/.env.local. */
export const oauthProviders = {
  google: Boolean(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET),
  github: Boolean(process.env.AUTH_GITHUB_ID && process.env.AUTH_GITHUB_SECRET),
};

/** Shown on the login form as "Too many attempts" (Auth.js passes `code` to the client). */
class TooManyAttempts extends CredentialsSignin {
  code = "rate_limited";
}

/**
 * GitHub may hide the profile email or return an unverified one. Ask the emails API for the
 * primary *verified* address; linking accounts by email is only safe with a verified email.
 */
async function githubVerifiedEmail(accessToken: string | undefined): Promise<string | null> {
  if (!accessToken) return null;
  const res = await fetch("https://api.github.com/user/emails", {
    headers: { Authorization: `Bearer ${accessToken}`, Accept: "application/vnd.github+json", "User-Agent": "PingBoard" },
    signal: AbortSignal.timeout(10_000),
  }).catch(() => null);
  if (!res?.ok) return null;
  const emails = (await res.json()) as { email: string; primary: boolean; verified: boolean }[];
  return emails.find((e) => e.primary && e.verified)?.email ?? null;
}

/**
 * Auth.js setup. Sessions are signed JWT cookies (HTTP-only), so no sessions table is needed.
 * Requires AUTH_SECRET. Google: AUTH_GOOGLE_ID/SECRET. GitHub: AUTH_GITHUB_ID/SECRET (read automatically).
 */
export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: "jwt", maxAge: 30 * 24 * 60 * 60 },
  // Errors land on our own login page (as /login?error=...) instead of Auth.js's built-in page.
  pages: { signIn: "/login", error: "/login" },
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      authorize: async (credentials, request) => {
        // 10 attempts per 15 min per IP + email: slows down password guessing.
        const email = typeof credentials?.email === "string" ? credentials.email.toLowerCase() : "";
        if (!rateLimit(`login:${clientIp(request?.headers)}:${email}`, 10, 15 * 60_000).ok) throw new TooManyAttempts();
        return verifyCredentials(credentials);
      },
    }),
    ...(oauthProviders.google ? [Google] : []),
    ...(oauthProviders.github ? [GitHub] : []),
  ],
  callbacks: {
    async signIn({ account, profile }) {
      if (account?.provider === "google") return profile?.email_verified === true && !!profile.email;
      if (account?.provider === "github") return Boolean(await githubVerifiedEmail(account.access_token));
      return true;
    },
    // Runs at login (user/account set) and on every request. Puts our own user id + role in the token.
    async jwt({ token, user, account, profile }) {
      if (account?.provider === "google" && profile?.email) {
        const dbUser = await findOrCreateOAuthUser({
          email: profile.email,
          name: typeof profile.name === "string" ? profile.name : null,
          avatarUrl: typeof profile.picture === "string" ? profile.picture : null,
        });
        token.sub = dbUser.id; // our users.id, not the provider's account id
        token.role = dbUser.role;
      } else if (account?.provider === "github") {
        const email = await githubVerifiedEmail(account.access_token);
        if (!email) throw new Error("GitHub account has no verified email");
        const dbUser = await findOrCreateOAuthUser({
          email,
          name: typeof profile?.name === "string" ? profile.name : typeof profile?.login === "string" ? profile.login : null,
          avatarUrl: typeof profile?.avatar_url === "string" ? profile.avatar_url : null,
          githubLogin: typeof profile?.login === "string" ? profile.login : null,
        });
        token.sub = dbUser.id;
        token.role = dbUser.role;
      } else if (user?.role) {
        token.role = user.role;
      }
      return token;
    },
    session({ session, token }) {
      if (token.sub) session.user.id = token.sub;
      session.user.role = token.role === "admin" ? "admin" : "user";
      return session;
    },
  },
});
