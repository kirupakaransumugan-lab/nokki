import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublicStatusPage } from "@/backend/services/status-pages/status-pages";
import PublicStatusView from "@/frontend/views/status-pages/public";

// Public page: always rendered fresh; the browser reloads it every 60 s.
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const data = await getPublicStatusPage((await params).slug);
  return { title: data ? `${data.title} status` : "Status page", other: { refresh: "60" } };
}

export default async function PublicStatusPage({ params }: { params: Promise<{ slug: string }> }) {
  const data = await getPublicStatusPage((await params).slug);
  if (!data) notFound();
  return <PublicStatusView data={data} />;
}
