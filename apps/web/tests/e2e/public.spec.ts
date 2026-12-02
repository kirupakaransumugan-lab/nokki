import { expect, test } from "@playwright/test";

test.describe("public pages", () => {
  test("landing page shows the hero and a way to log in", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Monitor. Deploy. Track.");
    await expect(page.getByRole("link", { name: /log ?in|sign ?in/i }).first()).toBeVisible();
  });

  test("login page has email and password fields", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByLabel("Email")).toBeVisible();
    await expect(page.getByLabel("Password", { exact: true })).toBeVisible();
  });

  for (const path of ["/dashboard", "/repos", "/repos/does-not-exist", "/settings", "/uptime"]) {
    test(`${path} redirects signed-out visitors to /login`, async ({ page }) => {
      await page.goto(path);
      await expect(page).toHaveURL(/\/login/);
    });
  }
});

test.describe("API without a session", () => {
  test("health check answers", async ({ request }) => {
    const res = await request.get("/api/health");
    expect([200, 503]).toContain(res.status()); // 503 = app up, database unreachable
    expect(await res.json()).toHaveProperty("status");
  });

  for (const [method, path] of [
    ["GET", "/api/events"],
    ["GET", "/api/repos"],
    ["POST", "/api/repos/sync"],
    ["PATCH", "/api/repos/some-id"],
  ] as const) {
    test(`${method} ${path} requires login`, async ({ request }) => {
      const res = await request.fetch(path, { method, data: method === "PATCH" ? { isPinned: true } : undefined });
      expect(res.status()).toBe(401);
    });
  }
});

test.describe("webhooks", () => {
  test("reject an unsigned GitHub call", async ({ request }) => {
    const res = await request.post("/api/webhooks/github/unknown-integration", {
      headers: { "x-github-event": "push", "x-hub-signature-256": "sha256=deadbeef" },
      data: { ref: "refs/heads/main" },
    });
    expect(res.status()).toBe(401);
  });

  test("reject a Vercel call without the URL token", async ({ request }) => {
    const res = await request.post("/api/webhooks/vercel/unknown-integration", { data: { type: "deployment.succeeded" } });
    expect(res.status()).toBe(401);
  });

  test("reject a Netlify call with a malformed signature", async ({ request }) => {
    const res = await request.post("/api/webhooks/netlify/unknown-integration", {
      headers: { "x-webhook-signature": "not-a-jwt" },
      data: { state: "ready" },
    });
    expect(res.status()).toBe(401);
  });
});
