import { describe, expect, it } from "vitest";

import { createSessionCookie } from "../../src/lib/session.js";

describe("createSessionCookie", () => {
  it("uses a first-party lax cookie in production and development", () => {
    const sessionId = "b6a7b4e0-654a-4c19-9c84-7edb95d9416f";
    const production = createSessionCookie(sessionId, true);
    const development = createSessionCookie(sessionId, false);

    expect(production).toContain("HttpOnly");
    expect(production).toContain("SameSite=Lax");
    expect(production).toContain("Secure");
    expect(production).not.toContain("SameSite=None");
    expect(development).toContain("SameSite=Lax");
    expect(development).not.toContain("Secure");
  });
});
