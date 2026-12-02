import { handleWebhook } from "@/backend/webhooks/handler";

// railway → PingBoard webhook. Verified per integration, then triggers a background re-sync.
export async function POST(request: Request, { params }: { params: Promise<{ integrationId: string }> }) {
  return handleWebhook("railway", request, (await params).integrationId);
}
