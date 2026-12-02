import { StatusPageList } from "@/frontend/components/status-pages/status-page-list";
import { PageHeader } from "@/frontend/components/ui/ui";

type Page = { id: string; title: string; slug: string; isPublic: boolean; monitorCount: number };

export default function StatusPagesView({ pages }: { pages: Page[] }) {
  return (
    <div className="space-y-6">
      <PageHeader title="Status pages" subtitle="Public pages that show your services' health and incident history." />
      <StatusPageList pages={pages} />
    </div>
  );
}
