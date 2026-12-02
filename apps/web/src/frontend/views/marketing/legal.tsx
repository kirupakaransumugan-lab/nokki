import { BRAND } from "@/frontend/lib/brand";
import { ContentPage } from "./content-page";

// NOTE: placeholder wording for a portfolio project. Have it reviewed before any commercial launch.

export function PrivacyView() {
  return (
    <ContentPage title="Privacy Policy" intro="Short version: we store only what the product needs, and you can export or delete it any time.">
      <section>
        <h2>What we store</h2>
        <ul>
          <li>Your name, email and a hashed password (never the password itself).</li>
          <li>The projects, monitors, tasks, status pages and alert channels you create.</li>
          <li>Uptime check results (kept up to 30 days) and incidents.</li>
          <li>Hosting provider tokens and alert targets, encrypted with AES-256-GCM.</li>
        </ul>
      </section>
      <section>
        <h2>What we don&apos;t do</h2>
        <p>No selling data, no advertising trackers. {BRAND.name} reads from the services you connect and only links out to them.</p>
      </section>
      <section>
        <h2>Your controls</h2>
        <p>Settings → Your data lets you download everything as JSON. Settings → Danger zone deletes your account and all its data permanently.</p>
      </section>
    </ContentPage>
  );
}

export function TermsView() {
  return (
    <ContentPage title="Terms of Service" intro={`The rules for using ${BRAND.name}.`}>
      <section>
        <h2>Using the service</h2>
        <ul>
          <li>Only monitor sites and connect accounts you own or are allowed to manage.</li>
          <li>Don&apos;t use monitors to load-test, scan or attack other people&apos;s systems.</li>
          <li>Keep your login and API tokens safe; you&apos;re responsible for activity on your account.</li>
        </ul>
      </section>
      <section>
        <h2>Availability</h2>
        <p>We aim for high availability but the service is provided as is, without guarantees. Don&apos;t rely on it as your only alerting for critical systems.</p>
      </section>
      <section>
        <h2>Ending your account</h2>
        <p>You can delete your account at any time from Settings. We may suspend accounts that break these terms.</p>
      </section>
    </ContentPage>
  );
}
