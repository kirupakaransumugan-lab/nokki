import { handleWebhook } from "@/backend/webhooks/handler";

// vercel → PingBoard webhook. Verified per integration, then triggers a background re-sync.
export async function POST(request: Request, { params }: { params: Promise<{ integrationId: string }> }) {
  return handleWebhook("vercel", request, (await params).integrationId);
}
