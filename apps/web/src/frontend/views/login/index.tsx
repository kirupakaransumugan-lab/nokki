import { AuthBackground } from "@/frontend/components/auth/auth-showcase";
import { LoginForm } from "@/frontend/components/auth/login-form";
import { LoginShowcase } from "@/frontend/components/auth/login-showcase";

export default function LoginView({
  defaultEmail,
  authError,
  oauth = { google: false, github: false },
}: {
  defaultEmail?: string;
  authError?: string;
  oauth?: { google: boolean; github: boolean };
}) {
  return (
    <div className="relative min-h-screen overflow-hidden bg-[radial-gradient(ellipse_at_top_left,#140b2a_0%,#09060f_55%,#050506_100%)]">
      <AuthBackground />
      <main className="relative z-10 mx-auto flex min-h-screen max-w-7xl items-center justify-center gap-16 px-4 py-10 sm:px-8 lg:justify-between">
        <LoginShowcase />
        <div className="w-full max-w-[640px] rounded-[32px] border border-accent/40 bg-[#0d0a16]/80 p-6 shadow-[0_0_60px_rgba(165,125,255,0.15)] backdrop-blur-xl sm:p-12">
          <LoginForm defaultEmail={defaultEmail} authError={authError} oauth={oauth} />
        </div>
      </main>
    </div>
  );
}
