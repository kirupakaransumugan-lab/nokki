import type { ReactNode } from "react";
import { MobileNav } from "./mobile-nav";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";

type ShellUser = { name: string; email: string; role: "user" | "admin" };

/** Layout for every signed-in page: sidebar on the left, top bar + page content on the right. */
export function AppShell({ user, children }: { user: ShellUser; children: ReactNode }) {
  return (
    <div className="flex min-h-screen bg-[radial-gradient(ellipse_at_top_right,#140b2a_0%,#08060f_55%,#050506_100%)]">
      <Sidebar />
      <div className="min-w-0 flex-1">
        <Topbar user={user} />
        <div className="px-4 sm:px-8">
          <MobileNav />
        </div>
        <main className="px-4 pt-4 pb-12 sm:px-8">{children}</main>
      </div>
    </div>
  );
}
