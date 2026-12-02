import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireUser } from "@/backend/auth/guards";
import { ServiceError } from "@/backend/lib/errors/service-error";
import { getStatusPageForEdit } from "@/backend/services/status-pages/status-pages";
import StatusPageEditView from "@/frontend/views/status-pages/edit";

export const metadata: Metadata = { title: "Edit status page" };

export default async function EditStatusPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const data = await getStatusPageForEdit(user.id, (await params).id).catch((err) => {
    if (err instanceof ServiceError && err.status === 404) notFound();
    throw err;
  });
  return <StatusPageEditView data={data} />;
}
