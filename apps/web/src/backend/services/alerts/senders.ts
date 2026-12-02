import "server-only";

export type AlertMessage = { title: string; body: string; url?: string; ok: boolean };
type SendResult = { success: boolean; error?: string };

const TIMEOUT_MS = 10_000;

/** Discord: POST to the channel's webhook URL. Needs no server keys. */
async function sendDiscord(webhookUrl: string, msg: AlertMessage): Promise<SendResult> {
  if (!/^https:\/\/(discord\.com|discordapp\.com)\/api\/webhooks\//.test(webhookUrl)) {
    return { success: false, error: "Not a Discord webhook URL" };
  }
  const res = await fetch(webhookUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal: AbortSignal.timeout(TIMEOUT_MS),
    body: JSON.stringify({
      embeds: [
        {
          title: msg.title,
          description: msg.body,
          url: msg.url,
          color: msg.ok ? 0x7be3a5 : 0xf87171,
          timestamp: new Date().toISOString(),
        },
      ],
    }),
  });
  return res.ok ? { success: true } : { success: false, error: `Discord returned HTTP ${res.status}` };
}

/** Telegram: needs TELEGRAM_BOT_TOKEN on the server; the channel stores the chat id. */
async function sendTelegram(chatId: string, msg: AlertMessage): Promise<SendResult> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return { success: false, error: "TELEGRAM_BOT_TOKEN isn't configured on the server" };
  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal: AbortSignal.timeout(TIMEOUT_MS),
    body: JSON.stringify({ chat_id: chatId, text: `${msg.title}\n\n${msg.body}${msg.url ? `\n${msg.url}` : ""}` }),
  });
  return res.ok ? { success: true } : { success: false, error: `Telegram returned HTTP ${res.status}` };
}

/** Email via Resend: needs RESEND_API_KEY and ALERT_EMAIL_FROM on the server. */
async function sendEmail(to: string, msg: AlertMessage): Promise<SendResult> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.ALERT_EMAIL_FROM;
  if (!apiKey || !from) return { success: false, error: "Email isn't configured on the server (RESEND_API_KEY / ALERT_EMAIL_FROM)" };
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    signal: AbortSignal.timeout(TIMEOUT_MS),
    body: JSON.stringify({ from, to, subject: msg.title, text: `${msg.body}${msg.url ? `\n\n${msg.url}` : ""}` }),
  });
  return res.ok ? { success: true } : { success: false, error: `Resend returned HTTP ${res.status}` };
}

export async function sendToChannel(type: "email" | "telegram" | "discord", target: string, msg: AlertMessage): Promise<SendResult> {
  try {
    if (type === "discord") return await sendDiscord(target, msg);
    if (type === "telegram") return await sendTelegram(target, msg);
    return await sendEmail(target, msg);
  } catch (err) {
    return { success: false, error: (err instanceof Error ? err.message : "Send failed").slice(0, 255) };
  }
}

export function channelAvailability() {
  return {
    discord: true,
    telegram: Boolean(process.env.TELEGRAM_BOT_TOKEN),
    email: Boolean(process.env.RESEND_API_KEY && process.env.ALERT_EMAIL_FROM),
  };
}
