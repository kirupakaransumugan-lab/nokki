"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { signOut } from "next-auth/react";
import { CircleCheck, Copy, Download, Loader2, RefreshCw, Send, Trash2, TriangleAlert } from "lucide-react";
import { btn, Card, inputClass, StatusChip } from "@/frontend/components/ui/ui";
import { PROVIDER_NAMES, ProviderLogo } from "@/frontend/components/shared/provider-logo";
import { apiSend, timeAgo } from "@/frontend/lib/format";

function Notice({ msg }: { msg: { ok: boolean; text: string } | null }) {
  if (!msg) return null;
  return (
    <p role={msg.ok ? "status" : "alert"} className={`text-sm ${msg.ok ? "text-success" : "text-danger"}`}>
      {msg.text}
    </p>
  );
}

// ---------------------------------------------------------------- profile

export function ProfileSection({ profile, timezones }: { profile: { name: string; email: string; timezone: string; plan: string; role: string }; timezones: string[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    const res = await apiSend("/api/account", "PATCH", Object.fromEntries(new FormData(e.currentTarget)));
    setBusy(false);
    setMsg(res.ok ? { ok: true, text: "Profile saved." } : { ok: false, text: Object.values(res.fieldErrors)[0] ?? res.error ?? "Couldn't save." });
    router.refresh();
  }

  return (
    <Card title="Profile" id="profile">
      <form onSubmit={save} className="grid gap-4 md:grid-cols-2">
        <div>
          <label htmlFor="s-name" className="mb-1.5 block font-medium">Name</label>
          <input id="s-name" name="name" defaultValue={profile.name} className={inputClass} />
        </div>
        <div>
          <label htmlFor="s-email" className="mb-1.5 block font-medium">Email</label>
          <input id="s-email" value={profile.email} disabled className={`${inputClass} opacity-60`} />
        </div>
        <div>
          <label htmlFor="s-tz" className="mb-1.5 block font-medium">Timezone</label>
          <select id="s-tz" name="timezone" defaultValue={profile.timezone} className={inputClass}>
            {timezones.map((tz) => (
              <option key={tz} value={tz} className="bg-surface">{tz}</option>
            ))}
          </select>
        </div>
        <div>
          <p className="mb-1.5 font-medium">Plan</p>
          <p className="flex h-12 items-center gap-2 capitalize">
            {profile.plan}
            {profile.role === "admin" && <span className="rounded-full bg-accent/15 px-2 py-0.5 text-sm text-accent">Admin</span>}
          </p>
        </div>
        <div className="flex items-center gap-4 md:col-span-2">
          <button type="submit" disabled={busy} className={btn.primary}>
            {busy && <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />} Save profile
          </button>
          <Notice msg={msg} />
        </div>
      </form>
    </Card>
  );
}

// ---------------------------------------------------------------- integrations

type ProviderId = "github" | "vercel" | "netlify" | "railway" | "aws_amplify";
type Webhook = { path: string; secret: string | null; signed: boolean };
type Integration = { id: string; provider: ProviderId; teamId: string | null; status: string; lastSyncedAt: string | null; projectCount: number; webhook: Webhook | null };

/** Where to paste the webhook in each provider (instant updates instead of waiting for the 10-minute sync). */
const WEBHOOK_HELP: Partial<Record<ProviderId, string>> = {
  github: "On each repo: Settings → Webhooks → Add webhook. Paste the URL, content type application/json, paste the secret, and pick \"Send me everything\" (or push, pull requests, PR reviews and issues).",
  netlify: "Site configuration → Notifications → Deploy notifications → Add notification → HTTP POST request. Event: deploy succeeded / failed / started. Paste the URL and put the secret in \"JWS secret token\".",
  vercel: "Team Settings → Webhooks → Create webhook. Events: deployment created, succeeded, error, canceled. Paste the URL (the token in it proves the call is yours).",
  railway: "Project → Settings → Webhooks → paste the URL (the token in it proves the call is yours).",
};

function CopyField({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex items-center gap-2">
      <span className="w-14 shrink-0 text-sm text-text-muted">{label}</span>
      <code className="min-w-0 flex-1 truncate rounded-lg bg-black/40 px-3 py-2 text-sm">{value}</code>
      <button
        type="button"
        className={btn.icon}
        aria-label={`Copy ${label.toLowerCase()}`}
        onClick={() => void navigator.clipboard.writeText(value).then(() => setCopied(true), () => setCopied(false))}
      >
        {copied ? <CircleCheck className="h-4 w-4 text-success" /> : <Copy className="h-4 w-4" />}
      </button>
    </div>
  );
}

function WebhookDetails({ provider, webhook, origin }: { provider: ProviderId; webhook: Webhook; origin: string }) {
  return (
    <details className="basis-full rounded-xl border border-white/10 bg-white/[0.02] px-4 py-3">
      <summary className="cursor-pointer text-sm font-medium">Webhook for instant updates (optional)</summary>
      <div className="mt-3 space-y-2">
        <CopyField label="URL" value={`${origin}${webhook.path}`} />
        {webhook.secret && <CopyField label="Secret" value={webhook.secret} />}
        <p className="text-sm text-text-muted">{WEBHOOK_HELP[provider]}</p>
        {origin.includes("localhost") && (
          <p className="text-sm text-accent-2">Providers can&apos;t reach localhost. Use your deployed URL (or a tunnel) for webhooks.</p>
        )}
      </div>
    </details>
  );
}

const TOKEN_HELP: Record<ProviderId, string> = {
  github: "GitHub → Settings → Developer settings → Personal access tokens → Fine-grained: read-only access to Metadata and Contents (or a classic token with the repo scope for private repos).",
  vercel: "Vercel → Account Settings → Tokens → Create.",
  netlify: "Netlify → User settings → Applications → Personal access tokens.",
  railway: "Railway → Account Settings → Tokens → Create an account token (beta support).",
  aws_amplify:
    "AWS IAM → Users → create a user with only amplify:ListApps, amplify:ListBranches and amplify:ListJobs (read-only) → Security credentials → Create access key.",
};

const AWS_REGIONS = ["us-east-1", "us-east-2", "us-west-1", "us-west-2", "ca-central-1", "eu-west-1", "eu-west-2", "eu-central-1", "eu-north-1", "ap-south-1", "ap-southeast-1", "ap-southeast-2", "ap-northeast-1", "ap-northeast-2", "sa-east-1"];

export function IntegrationsSection({ integrations, encryptionReady, origin }: { integrations: Integration[]; encryptionReady: boolean; origin: string }) {
  const router = useRouter();
  const [provider, setProvider] = useState<ProviderId>("github");
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function connect(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fields = Object.fromEntries(new FormData(form)) as Record<string, string>;
    // AWS keys travel as one "ACCESS_KEY_ID:SECRET" token (encrypted on the server); the region goes in teamId.
    const body =
      provider === "aws_amplify"
        ? { provider, token: `${fields.accessKeyId?.trim() ?? ""}:${fields.secretAccessKey?.trim() ?? ""}`, teamId: fields.region }
        : fields;
    setBusy("connect");
    setMsg(null);
    const res = await apiSend("/api/integrations", "POST", body);
    setBusy(null);
    if (!res.ok) {
      setMsg({ ok: false, text: Object.values(res.fieldErrors)[0] ?? res.error ?? "Couldn't connect." });
      return;
    }
    form.reset();
    setMsg({ ok: true, text: "Connected. Projects and deployments are synced." });
    router.refresh();
  }

  async function act(id: string, action: "sync" | "delete") {
    if (action === "delete" && !window.confirm("Disconnect this provider? Its synced projects and deployments are removed.")) return;
    setBusy(id);
    setMsg(null);
    const res = action === "sync" ? await apiSend<{ deployments?: number }>(`/api/integrations/${id}/sync`, "POST") : await apiSend(`/api/integrations/${id}`, "DELETE");
    setBusy(null);
    setMsg(res.ok ? { ok: true, text: action === "sync" ? "Synced." : "Disconnected." } : { ok: false, text: res.error ?? "That didn't work." });
    router.refresh();
  }

  return (
    <Card title="Integrations" id="integrations">
      {!encryptionReady && (
        <p className="mb-4 flex items-start gap-2 rounded-xl border border-accent-2/30 bg-accent-2/10 px-4 py-3 text-sm text-accent-2">
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          TOKEN_ENCRYPTION_KEY isn&apos;t set in apps/web/.env.local, so tokens can&apos;t be stored yet. Add it and restart the server.
        </p>
      )}

      <ul className="space-y-3">
        {integrations.map((i) => (
          <li key={i.id} className="flex flex-wrap items-center gap-4 rounded-2xl border border-white/10 p-4">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-black/60"><ProviderLogo provider={i.provider} /></span>
            <div className="min-w-0 flex-1">
              <p className="font-medium">{PROVIDER_NAMES[i.provider]}{i.teamId ? ` · ${i.teamId}` : ""}</p>
              <p className="text-sm text-text-muted">
                {i.provider === "github" ? "repositories and commits" : `${i.projectCount} projects`} · last synced {timeAgo(i.lastSyncedAt)}
              </p>
            </div>
            <StatusChip status={i.status === "active" ? "up" : i.status === "revoked" ? "down" : "degraded"} label={i.status === "active" ? "Active" : i.status === "revoked" ? "Token rejected" : "Sync error"} />
            <button type="button" aria-label={`Sync ${i.provider} now`} disabled={!!busy} onClick={() => act(i.id, "sync")} className={btn.icon}>
              {busy === i.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
            </button>
            <button type="button" aria-label={`Disconnect ${i.provider}`} disabled={!!busy} onClick={() => act(i.id, "delete")} className={`${btn.icon} hover:border-danger/50 hover:text-danger`}>
              <Trash2 className="h-4 w-4" />
            </button>
            {i.webhook && <WebhookDetails provider={i.provider} webhook={i.webhook} origin={origin} />}
          </li>
        ))}
      </ul>

      <form onSubmit={connect} className={`mt-5 grid gap-3 ${provider === "aws_amplify" ? "md:grid-cols-[160px_1fr_1fr_160px_auto]" : "md:grid-cols-[160px_1fr_180px_auto]"}`}>
        <label className="sr-only" htmlFor="i-provider">Provider</label>
        <select id="i-provider" name="provider" value={provider} onChange={(e) => setProvider(e.target.value as typeof provider)} className={inputClass}>
          <option value="github" className="bg-surface">GitHub</option>
          <option value="vercel" className="bg-surface">Vercel</option>
          <option value="netlify" className="bg-surface">Netlify</option>
          <option value="railway" className="bg-surface">Railway (beta)</option>
          <option value="aws_amplify" className="bg-surface">AWS Amplify</option>
        </select>
        {provider === "aws_amplify" ? (
          <>
            <label className="sr-only" htmlFor="i-akid">Access key ID</label>
            <input id="i-akid" name="accessKeyId" autoComplete="off" placeholder="Access key ID (AKIA…)" className={inputClass} />
            <label className="sr-only" htmlFor="i-secret">Secret access key</label>
            <input id="i-secret" name="secretAccessKey" type="password" autoComplete="off" placeholder="Secret access key" className={inputClass} />
            <label className="sr-only" htmlFor="i-region">AWS region</label>
            <select id="i-region" name="region" defaultValue="us-east-1" className={inputClass}>
              {AWS_REGIONS.map((r) => (
                <option key={r} value={r} className="bg-surface">{r}</option>
              ))}
            </select>
          </>
        ) : (
          <>
            <label className="sr-only" htmlFor="i-token">API token</label>
            <input id="i-token" name="token" type="password" autoComplete="off" placeholder="API token" className={inputClass} />
            <label className="sr-only" htmlFor="i-team">Team ID (optional)</label>
            <input id="i-team" name="teamId" placeholder={provider === "vercel" ? "Team ID (optional)" : "—"} disabled={provider !== "vercel"} className={inputClass} />
          </>
        )}
        <button type="submit" disabled={busy === "connect"} className={btn.primary}>
          {busy === "connect" && <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />} Connect
        </button>
      </form>
      <p className="mt-2 text-sm text-text-muted">{TOKEN_HELP[provider]} Tokens are encrypted before they&apos;re stored and never shown again.</p>
      <p className="mt-1 text-sm text-text-muted">Everything re-syncs automatically every 10 minutes. Add a webhook to an integration for instant updates.</p>
      <div className="mt-3"><Notice msg={msg} /></div>
    </Card>
  );
}

// ---------------------------------------------------------------- alert channels

type Channel = { id: string; type: "email" | "telegram" | "discord"; target: string; isEnabled: boolean; verifiedAt: string | null };

const CHANNEL_HELP: Record<Channel["type"], string> = {
  email: "Alert emails go to this address.",
  telegram: "Message your bot, then enter your chat id.",
  discord: "Server settings → Integrations → Webhooks → New webhook → Copy URL.",
};

export function AlertChannelsSection({ channels, availability, encryptionReady }: { channels: Channel[]; availability: Record<Channel["type"], boolean>; encryptionReady: boolean }) {
  const router = useRouter();
  const [type, setType] = useState<Channel["type"]>("discord");
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy("add");
    setMsg(null);
    const res = await apiSend("/api/alert-channels", "POST", Object.fromEntries(new FormData(form)));
    setBusy(null);
    if (!res.ok) {
      setMsg({ ok: false, text: Object.values(res.fieldErrors)[0] ?? res.error ?? "Couldn't add the channel." });
      return;
    }
    form.reset();
    setMsg({ ok: true, text: "Channel added. Send a test to check it works." });
    router.refresh();
  }

  async function act(c: Channel, action: "test" | "toggle" | "delete") {
    if (action === "delete" && !window.confirm("Remove this alert channel?")) return;
    setBusy(c.id);
    setMsg(null);
    const res =
      action === "test"
        ? await apiSend(`/api/alert-channels/${c.id}/test`, "POST")
        : action === "toggle"
          ? await apiSend(`/api/alert-channels/${c.id}`, "PATCH", { isEnabled: !c.isEnabled })
          : await apiSend(`/api/alert-channels/${c.id}`, "DELETE");
    setBusy(null);
    setMsg(res.ok ? { ok: true, text: action === "test" ? "Test alert sent. Check your channel." : "Updated." } : { ok: false, text: res.error ?? "That didn't work." });
    router.refresh();
  }

  return (
    <Card title="Alert channels" id="alerts">
      <p className="mb-4 text-text/80">When a monitor goes down or recovers, every enabled channel gets an alert.</p>
      <ul className="space-y-3">
        {channels.map((c) => (
          <li key={c.id} className="flex flex-wrap items-center gap-4 rounded-2xl border border-white/10 p-4">
            <span className="w-20 font-medium capitalize">{c.type}</span>
            <span className="min-w-0 flex-1 truncate text-text/80">{c.target}</span>
            {c.verifiedAt && (
              <span className="inline-flex items-center gap-1 text-sm text-success">
                <CircleCheck className="h-4 w-4" aria-hidden="true" /> Verified
              </span>
            )}
            {!availability[c.type] && <span className="text-sm text-accent-2">Server not configured</span>}
            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <input type="checkbox" checked={c.isEnabled} disabled={!!busy} onChange={() => act(c, "toggle")} className="h-5 w-5 accent-[#b9a2ff]" />
              Enabled
            </label>
            <button type="button" disabled={!!busy} onClick={() => act(c, "test")} className={btn.secondary}>
              {busy === c.id ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Send className="h-4 w-4" aria-hidden="true" />} Send test
            </button>
            <button type="button" aria-label={`Remove ${c.type} channel`} disabled={!!busy} onClick={() => act(c, "delete")} className={`${btn.icon} hover:border-danger/50 hover:text-danger`}>
              <Trash2 className="h-4 w-4" />
            </button>
          </li>
        ))}
      </ul>

      <form onSubmit={add} className="mt-5 grid gap-3 md:grid-cols-[160px_1fr_auto]">
        <label className="sr-only" htmlFor="c-type">Channel type</label>
        <select id="c-type" name="type" value={type} onChange={(e) => setType(e.target.value as Channel["type"])} className={inputClass}>
          <option value="discord" className="bg-surface">Discord</option>
          <option value="telegram" className="bg-surface">Telegram</option>
          <option value="email" className="bg-surface">Email</option>
        </select>
        <label className="sr-only" htmlFor="c-target">Target</label>
        <input
          id="c-target"
          name="target"
          placeholder={type === "email" ? "you@example.com" : type === "telegram" ? "123456789" : "https://discord.com/api/webhooks/..."}
          className={inputClass}
        />
        <button type="submit" disabled={busy === "add" || !encryptionReady} className={btn.primary}>
          {busy === "add" && <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />} Add channel
        </button>
      </form>
      <p className="mt-2 text-sm text-text-muted">
        {CHANNEL_HELP[type]}
        {!availability[type] && type === "email" && " Email also needs RESEND_API_KEY and ALERT_EMAIL_FROM on the server."}
        {!availability[type] && type === "telegram" && " Telegram also needs TELEGRAM_BOT_TOKEN on the server."}
        {!encryptionReady && " Needs TOKEN_ENCRYPTION_KEY (targets are stored encrypted)."}
      </p>
      <div className="mt-3"><Notice msg={msg} /></div>
    </Card>
  );
}

// ---------------------------------------------------------------- data + danger zone

export function DataSection({ email }: { email: string }) {
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function deleteAccount(e: FormEvent) {
    e.preventDefault();
    if (!window.confirm("This permanently deletes your account and all its data. Continue?")) return;
    setBusy(true);
    const res = await apiSend("/api/account", "DELETE", { confirmEmail: confirm });
    if (!res.ok) {
      setBusy(false);
      setMsg({ ok: false, text: Object.values(res.fieldErrors)[0] ?? res.error ?? "Couldn't delete the account." });
      return;
    }
    await signOut({ redirectTo: "/" });
  }

  return (
    <>
      <Card title="Your data" id="data">
        <p className="mb-4 text-text/80">Download everything stored for your account as JSON. Tokens and passwords are never included.</p>
        <a href="/api/account/export" className={btn.secondary}>
          <Download className="h-4 w-4" aria-hidden="true" /> Export data
        </a>
      </Card>

      <section id="danger" className="scroll-mt-24 rounded-3xl border border-danger/40 bg-danger/[0.04] p-6">
        <h2 className="text-[22px] font-semibold text-danger">Danger zone</h2>
        <p className="mt-2 text-text/80">Deleting your account removes all projects, monitors, incidents, tasks, status pages and integrations. This can&apos;t be undone.</p>
        <form onSubmit={deleteAccount} className="mt-4 flex flex-col gap-3 md:flex-row">
          <label className="sr-only" htmlFor="d-confirm">Type your email to confirm</label>
          <input id="d-confirm" value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder={`Type ${email} to confirm`} className={`${inputClass} md:max-w-md`} />
          <button type="submit" disabled={busy || confirm.trim().toLowerCase() !== email} className={btn.danger}>
            {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />} Delete account
          </button>
        </form>
        <div className="mt-3"><Notice msg={msg} /></div>
      </section>
    </>
  );
}
