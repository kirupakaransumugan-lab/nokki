import type { Metadata } from "next";
import { requireUser } from "@/backend/auth/guards";
import { listStatusPages } from "@/backend/services/status-pages/status-pages";
import StatusPagesView from "@/frontend/views/status-pages";

export const metadata: Metadata = { title: "Status pages" };

export default async function StatusPagesPage() {
  const user = await requireUser();
  return <StatusPagesView pages={await listStatusPages(user.id)} />;
}
