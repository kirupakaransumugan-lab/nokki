import type { Metadata } from "next";
import { oauthProviders } from "@/backend/auth/config";
import { redirectIfSignedIn } from "@/backend/auth/guards";
import LoginView from "@/frontend/views/login";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string; error?: string }>;
}) {
  await redirectIfSignedIn();
  const { email, error } = await searchParams;
  return (
    <LoginView
      defaultEmail={typeof email === "string" ? email : ""}
      authError={typeof error === "string" ? error : undefined}
      oauth={oauthProviders}
    />
  );
}
