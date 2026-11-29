import { describe, it, expect } from "vitest";
import { generateSessionToken, hashToken } from "../services/session";

describe("session token utilities", () => {
  it("generates a 64-character hex token", () => {
    const token = generateSessionToken();
    expect(token).toMatch(/^[0-9a-f]{64}$/);
  });

  it("generates unique tokens each call", () => {
    const a = generateSessionToken();
    const b = generateSessionToken();
    expect(a).not.toBe(b);
  });

  it("hashes token to a 64-character sha256 hex", () => {
    const token = generateSessionToken();
    const hash = hashToken(token);
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
  });

  it("produces the same hash for the same token", () => {
    const token = generateSessionToken();
    expect(hashToken(token)).toBe(hashToken(token));
  });

  it("produces different hashes for different tokens", () => {
    expect(hashToken(generateSessionToken())).not.toBe(hashToken(generateSessionToken()));
  });
});
