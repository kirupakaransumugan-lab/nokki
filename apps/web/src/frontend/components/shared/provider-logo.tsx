import { GitHubIcon } from "@/frontend/components/landing/icons";

type ProviderId = "github" | "vercel" | "netlify" | "railway" | "aws_amplify";

/** Generic shapes for hosting providers (not official logos); GitHub uses its mark. */
export function ProviderLogo({ provider, className = "h-6 w-6" }: { provider: ProviderId; className?: string }) {
  if (provider === "github") return <GitHubIcon className={`${className} text-white`} />;
  if (provider === "aws_amplify") {
    // Generic orange "cloud" shape (not the official AWS logo).
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
        <path d="M7 18h10a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.1 9.1 4.5 4.5 0 0 0 7 18Z" className="fill-[#ff9900]" />
        <path d="M8 21c3 1.3 5 1.3 8 0" className="stroke-[#ff9900]" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      </svg>
    );
  }
  if (provider === "vercel") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true" className={`${className} fill-white`}>
        <path d="M12 3 22 20H2z" />
      </svg>
    );
  }
  if (provider === "netlify") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
        <path d="M12 2 22 12 12 22 2 12z" className="fill-[#32c8c8]" />
        <path d="M12 6v12M6 12h12M8 8l8 8M16 8l-8 8" className="stroke-[#0b4f4f]" strokeWidth="1.2" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <circle cx="12" cy="12" r="10" className="fill-accent" />
      <path d="M4 10h16M3 13h18M5 16h14" className="stroke-bg" strokeWidth="1.5" />
    </svg>
  );
}

export const PROVIDER_NAMES: Record<ProviderId, string> = {
  github: "GitHub",
  vercel: "Vercel",
  netlify: "Netlify",
  railway: "Railway",
  aws_amplify: "AWS Amplify",
};
