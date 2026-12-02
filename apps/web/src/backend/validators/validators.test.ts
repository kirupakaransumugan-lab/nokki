import { describe, expect, it } from "vitest";
import { loginSchema, registerSchema } from "./auth";
import { createMonitorSchema } from "./monitor";
import { projectSchema } from "./project";

const validRegistration = { name: "Test User", email: "  Test@Example.com ", password: "longenough1", confirmPassword: "longenough1", acceptTerms: true };

describe("registerSchema", () => {
  it("accepts valid input and normalises the email", () => {
    const parsed = registerSchema.parse(validRegistration);
    expect(parsed.email).toBe("test@example.com");
  });
  it("rejects mismatched passwords", () => {
    const r = registerSchema.safeParse({ ...validRegistration, confirmPassword: "different1" });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]?.path).toEqual(["confirmPassword"]);
  });
  it("rejects short and over-long (bcrypt 72-byte) passwords", () => {
    expect(registerSchema.safeParse({ ...validRegistration, password: "short", confirmPassword: "short" }).success).toBe(false);
    const long = "a".repeat(73);
    expect(registerSchema.safeParse({ ...validRegistration, password: long, confirmPassword: long }).success).toBe(false);
  });
  it("requires accepting the terms", () => {
    expect(registerSchema.safeParse({ ...validRegistration, acceptTerms: false }).success).toBe(false);
  });
});

describe("loginSchema", () => {
  it("requires an email and a password", () => {
    expect(loginSchema.safeParse({ email: "a@b.co", password: "" }).success).toBe(false);
    expect(loginSchema.safeParse({ email: "a@b.co", password: "x" }).success).toBe(true);
  });
});

describe("createMonitorSchema", () => {
  const base = { name: "Site", url: "https://example.com", intervalSec: "300" };
  it("coerces form strings and applies defaults", () => {
    const m = createMonitorSchema.parse(base);
    expect(m).toMatchObject({ intervalSec: 300, method: "GET", timeoutMs: 10000, expectedStatus: 200, keyword: null });
  });
  it("only allows 1, 5 or 15 minute intervals", () => {
    expect(createMonitorSchema.safeParse({ ...base, intervalSec: "30" }).success).toBe(false);
  });
});

describe("projectSchema", () => {
  const base = { name: "kelu-web", type: "web_app" };
  it("accepts a GitHub repo URL", () => {
    expect(projectSchema.safeParse({ ...base, repoUrl: "https://github.com/you/repo" }).success).toBe(true);
  });
  it("rejects non-GitHub URLs", () => {
    expect(projectSchema.safeParse({ ...base, repoUrl: "https://gitlab.com/you/repo" }).success).toBe(false);
  });
});
