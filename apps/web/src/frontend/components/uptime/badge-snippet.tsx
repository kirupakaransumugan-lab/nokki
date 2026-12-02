"use client";

import { useEffect, useState } from "react";
import { Check, Copy } from "lucide-react";

/** Shows the badge and a copyable Markdown snippet for a README (PRD F-12, US-10). */
export function BadgeSnippet({ monitorId }: { monitorId: string }) {
  const [origin, setOrigin] = useState("");
  const [copied, setCopied] = useState(false);
  useEffect(() => setOrigin(window.location.origin), []);

  const url = `${origin}/badge/${monitorId}.svg`;
  const markdown = `![uptime](${url})`;

  return (
    <div className="space-y-3">
      {origin && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`/badge/${monitorId}.svg`} alt="Uptime badge preview" height={20} />
      )}
      <div className="flex items-center gap-2">
        <code className="min-w-0 flex-1 truncate rounded-lg bg-black/40 px-3 py-2 text-xs">{markdown}</code>
        <button
          type="button"
          aria-label="Copy badge Markdown"
          onClick={async () => {
            await navigator.clipboard.writeText(markdown);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 hover:border-white/25"
        >
          {copied ? <Check className="h-4 w-4 text-success" /> : <Copy className="h-4 w-4" />}
        </button>
      </div>
    </div>
  );
}
