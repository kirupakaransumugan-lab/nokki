import { describe, expect, it } from "vitest";
import { assertPublicHttpUrl, isPrivateIP, UnsafeTargetError } from "./public-target";

describe("isPrivateIP (SSRF guard)", () => {
  it.each(["127.0.0.1", "10.1.2.3", "172.16.0.1", "172.31.255.255", "192.168.1.10", "169.254.169.254", "100.64.0.1", "0.0.0.0", "224.0.0.1"])(
    "blocks %s",
    (ip) => expect(isPrivateIP(ip)).toBe(true),
  );

  it.each(["::1", "::", "fd00::1", "fe80::1", "::ffff:127.0.0.1", "::ffff:10.0.0.1"])("blocks IPv6 %s", (ip) =>
    expect(isPrivateIP(ip)).toBe(true),
  );

  it.each(["1.1.1.1", "8.8.8.8", "172.32.0.1", "2606:4700:4700::1111"])("allows public %s", (ip) =>
    expect(isPrivateIP(ip)).toBe(false),
  );
});

describe("assertPublicHttpUrl", () => {
  it("rejects non-http protocols", async () => {
    await expect(assertPublicHttpUrl("ftp://example.com")).rejects.toBeInstanceOf(UnsafeTargetError);
    await expect(assertPublicHttpUrl("file:///etc/passwd")).rejects.toBeInstanceOf(UnsafeTargetError);
  });

  it("rejects URLs with credentials", async () => {
    await expect(assertPublicHttpUrl("https://user:pass@1.1.1.1/")).rejects.toThrow(/username or password/);
  });

  it("rejects private IP literals without a DNS lookup", async () => {
    await expect(assertPublicHttpUrl("http://127.0.0.1:3306")).rejects.toThrow(/private or local/);
    await expect(assertPublicHttpUrl("http://[::1]/")).rejects.toThrow(/private or local/);
  });

  it("accepts a public IP literal", async () => {
    await expect(assertPublicHttpUrl("https://1.1.1.1/")).resolves.toBeInstanceOf(URL);
  });

  it("rejects garbage", async () => {
    await expect(assertPublicHttpUrl("not a url")).rejects.toThrow(/valid URL/);
  });
});
