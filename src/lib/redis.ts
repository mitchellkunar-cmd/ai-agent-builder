import { createClient, type RedisClientType } from "redis";

/**
 * Resolves the Redis connection URL from the environment.
 *
 * The app originally used @vercel/kv (which auto-read KV_* vars) and later
 * migrated to the raw `redis` client expecting REDIS_URL. Vercel's KV/Upstash
 * integration injects KV_URL (and sometimes UPSTASH_REDIS_URL) rather than
 * REDIS_URL, so we accept any of them. This prevents the silent fallback to
 * redis://localhost:6379, which always fails in a serverless function.
 */
export function getRedisUrl(): string {
  const url =
    process.env.REDIS_URL ||
    process.env.KV_URL ||
    process.env.UPSTASH_REDIS_URL ||
    process.env.REDIS_TLS_URL;

  if (!url) {
    throw new Error(
      "No Redis URL configured. Set REDIS_URL (or KV_URL) in the environment. " +
        "On Vercel: Project → Settings → Environment Variables, then redeploy."
    );
  }
  return url;
}

/**
 * Creates and connects a Redis client. Throws a clear error if no URL is set
 * or the connection fails, instead of silently hanging on localhost.
 */
export async function getRedisClient(): Promise<RedisClientType> {
  const client: RedisClientType = createClient({
    url: getRedisUrl(),
    socket: {
      // Fail fast in a serverless function instead of hanging until the
      // platform kills the request. Without these, an unreachable or
      // misconfigured Redis URL leaves connect() retrying and the HTTP
      // request pending — the UI freezes on "Creating…" / skeletons.
      connectTimeout: 5000,
      reconnectStrategy: false,
    },
  });
  // Swallow post-connect socket errors so an async 'error' event can't crash
  // the function; connection failures still reject the connect() below.
  client.on("error", (err) => console.error("Redis error:", err));
  await client.connect();
  return client;
}
