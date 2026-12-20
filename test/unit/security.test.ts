import { afterEach, describe, expect, test, vi } from "vitest";
import user from "../../models/user";

describe("Public response boundaries", () => {
  test("only serializes profile fields intended for the account owner", () => {
    const profile = {
      id: "account",
      username: "owner",
      email: "owner@example.test",
      created_at: null,
      updated_at: null,
    };
    const row = { ...profile, password: "private", internal: "private" };
    expect(user.profile(row)).toEqual(profile);
  });
});

describe("Support destination", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });
  test.each([
    ["https://support.example.test/help", "https://support.example.test/help"],
    ["mailto:support@example.test", "mailto:support@example.test"],
    ["http://support.example.test", null],
    ["https://", null],
    ["", null],
  ])("validates configured address %s", async (address, expected) => {
    vi.stubEnv("NEXT_PUBLIC_SUPPORT_URL", address);
    vi.resetModules();
    const { supportUrl } = await import("../../config/support");
    expect(supportUrl).toBe(expected);
  });
});
