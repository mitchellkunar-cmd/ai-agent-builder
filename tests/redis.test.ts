import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getRedisUrl } from "../src/lib/redis";

const VARIABLES = ["REDIS_URL", "KV_URL", "UPSTASH_REDIS_URL", "REDIS_TLS_URL"] as const;

describe("getRedisUrl", () => {
  beforeEach(() => {
    for (const name of VARIABLES) vi.stubEnv(name, "");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("prefers REDIS_URL over the variables Vercel's integrations inject", () => {
    vi.stubEnv("REDIS_URL", "redis://primary:6379");
    vi.stubEnv("KV_URL", "rediss://kv:6379");
    vi.stubEnv("UPSTASH_REDIS_URL", "rediss://upstash:6379");
    expect(getRedisUrl()).toBe("redis://primary:6379");
  });

  it.each([
    ["KV_URL", "rediss://kv:6379"],
    ["UPSTASH_REDIS_URL", "rediss://upstash:6379"],
    ["REDIS_TLS_URL", "rediss://tls:6379"],
  ])("falls back to %s", (name, url) => {
    vi.stubEnv(name, url);
    expect(getRedisUrl()).toBe(url);
  });

  it("uses KV_URL before UPSTASH_REDIS_URL", () => {
    vi.stubEnv("UPSTASH_REDIS_URL", "rediss://upstash:6379");
    vi.stubEnv("KV_URL", "rediss://kv:6379");
    expect(getRedisUrl()).toBe("rediss://kv:6379");
  });

  it("throws a clear error instead of falling back to localhost when nothing is set", () => {
    expect(() => getRedisUrl()).toThrow(/No Redis URL configured/);
  });
});
