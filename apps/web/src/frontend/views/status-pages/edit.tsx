import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { StatusPageEditor } from "@/frontend/components/status-pages/status-page-editor";
import { PageHeader } from "@/frontend/components/ui/ui";

type Props = {
  data: {
    page: { id: string; title: string; slug: string; logoUrl: string | null; isPublic: boolean };
    selected: { monitorId: string; displayName: string }[];
    monitors: { id: string; name: string; status: string }[];
  };
};

export default function StatusPageEditView({ data }: Props) {
  return (
    <div className="space-y-6">
      <Link href="/status-pages" className="inline-flex items-center gap-2 text-text/80 hover:text-white">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> All status pages
      </Link>
      <PageHeader title="Edit status page" subtitle="The preview updates as you type. Save to publish your changes." />
      <StatusPageEditor page={data.page} selected={data.selected} monitors={data.monitors} />
    </div>
  );
}
