import { expect, test, type Page } from "@playwright/test";

/**
 * Signed-in flows. Use a dedicated test account (never a real one):
 *   E2E_EMAIL=... E2E_PASSWORD=... pnpm test:e2e
 */
const email = process.env.E2E_EMAIL;
const password = process.env.E2E_PASSWORD;
test.skip(!email || !password, "Set E2E_EMAIL and E2E_PASSWORD to run the signed-in tests");

async function logIn(page: Page) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email!);
  await page.getByLabel("Password", { exact: true }).fill(password!);
  await page.getByRole("button", { name: /log ?in|sign ?in/i }).click();
  await expect(page).toHaveURL(/\/(dashboard|onboarding)/);
}

test.beforeEach(async ({ page }) => logIn(page));

test("dashboard renders stats and connects live updates", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Welcome back");
  for (const label of ["Projects", "Deployments", "Uptime", "Open Tasks"]) {
    await expect(page.getByText(label, { exact: true }).first()).toBeVisible();
  }
  await expect(page.getByText("Live", { exact: true })).toBeVisible({ timeout: 15_000 });
});

test("dashboard date range updates the URL", async ({ page }) => {
  await page.goto("/dashboard");
  await page.getByLabel("Date range").selectOption("7d");
  await expect(page).toHaveURL(/range=7d/);
});

test("repos page loads (connected or with a connect prompt)", async ({ page }) => {
  await page.goto("/repos");
  await expect(page.getByRole("heading", { name: "Repositories" })).toBeVisible();
});

test("unknown repo shows 404", async ({ page }) => {
  const res = await page.goto("/repos/does-not-exist");
  expect(res?.status()).toBe(404);
});

test("settings shows the integrations section", async ({ page }) => {
  await page.goto("/settings#integrations");
  await expect(page.getByRole("heading", { name: "Integrations" })).toBeVisible();
});

test("live updates stream answers with text/event-stream", async ({ page }) => {
  await page.goto("/dashboard");
  const contentType = await page.evaluate(async () => {
    const controller = new AbortController();
    const res = await fetch("/api/events", { signal: controller.signal });
    const type = res.headers.get("content-type");
    controller.abort();
    return type;
  });
  expect(contentType).toContain("text/event-stream");
});
