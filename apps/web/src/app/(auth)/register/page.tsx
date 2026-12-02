import type { Metadata } from "next";
import { oauthProviders } from "@/backend/auth/config";
import { redirectIfSignedIn } from "@/backend/auth/guards";
import RegisterView from "@/frontend/views/register";

export const metadata: Metadata = { title: "Create an account" };

export default async function RegisterPage() {
  await redirectIfSignedIn();
  return <RegisterView oauth={oauthProviders} />;
}
