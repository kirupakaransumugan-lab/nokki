import type { ReactNode } from "react";
import { requireUser } from "@/backend/auth/guards";
import { AppShell } from "@/frontend/components/app-shell/app-shell";

/** Every page in (app) requires a signed-in user and shares the sidebar + top bar. */
export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  return <AppShell user={user}>{children}</AppShell>;
}
