import Link from "next/link";
import { BRAND } from "@/frontend/lib/brand";
import { ContentPage } from "./content-page";

export default function DocsView() {
  return (
    <ContentPage title="Docs" intro={`How to get the most out of ${BRAND.name}.`}>
      <section>
        <h2>1. Create an account</h2>
        <p>
          <Link href="/register">Sign up</Link> with your email. After logging in, the dashboard links to a short setup checklist.
        </p>
      </section>
      <section>
        <h2>2. Monitor a site</h2>
        <ul>
          <li>Go to <strong>Uptime → New monitor</strong>, enter a URL and how often to check it (1, 5 or 15 minutes).</li>
          <li>One failed check marks it <strong>Degraded</strong>; two in a row mark it <strong>Down</strong> and open an incident.</li>
          <li>The next successful check closes the incident automatically.</li>
          <li>Only public addresses can be monitored. Private and local network URLs are blocked for security.</li>
        </ul>
      </section>
      <section>
        <h2>3. Get alerts</h2>
        <p>
          In <strong>Settings → Alert channels</strong>, add a Discord webhook, a Telegram chat id or an email address, then press
          <strong> Send test</strong>. Every enabled channel is notified when a monitor goes down and when it recovers.
        </p>
      </section>
      <section>
        <h2>4. Track deployments</h2>
        <p>
          In <strong>Settings → Integrations</strong>, paste a Vercel or Netlify API token. Projects and recent deployments sync
          straight away and every 10 minutes after that. Tokens are encrypted before they&apos;re stored.
        </p>
      </section>
      <section>
        <h2>5. Status pages and badges</h2>
        <ul>
          <li>Create a public page under <strong>Uptime → Status pages</strong>, choose monitors and share <code>/s/your-slug</code>.</li>
          <li>Each monitor&apos;s detail page has a README badge: <code>![uptime](https://your-domain/badge/MONITOR_ID.svg)</code>.</li>
        </ul>
      </section>
      <section>
        <h2>6. Projects and tasks</h2>
        <p>
          Group your work into <strong>Projects</strong> and link each one to its uptime monitor to see its health. Use
          <strong> Tasks</strong> for to-dos; open an incident and press <strong>Create task</strong> to link the fix to the outage.
        </p>
      </section>
    </ContentPage>
  );
}
