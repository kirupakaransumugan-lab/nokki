import type { Metadata } from "next";
import { ResetPasswordView } from "@/frontend/views/forgot-password";

export const metadata: Metadata = { title: "Choose a new password" };

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  return <ResetPasswordView token={typeof token === "string" ? token : ""} />;
}
