import "server-only";

import { createHash } from "node:crypto";
import Redis from "ioredis";

const WINDOW_SECONDS = 15 * 60;
const MAX_FAILED_ATTEMPTS = 10;
const REGISTRATION_WINDOW_SECONDS = 60 * 60;
const MAX_REGISTRATION_ATTEMPTS = 5;

const globalForRedis = globalThis as typeof globalThis & {
  authRateLimitRedis?: Redis;
};

function getRedisClient(): Redis {
  const url = process.env.REDIS_URL;
  if (!url) {
    throw new Error("REDIS_URL is required for authentication rate limiting.");
  }

  if (!globalForRedis.authRateLimitRedis) {
    const client = new Redis(url, {
      lazyConnect: true,
      maxRetriesPerRequest: 1,
      retryStrategy: () => null,
    });
    client.on("error", () => {
      console.error("The authentication rate-limit Redis client is unavailable.");
    });
    globalForRedis.authRateLimitRedis = client;
  }

  return globalForRedis.authRateLimitRedis;
}

function getEmailKey(email: string): string {
  const digest = createHash("sha256").update(email).digest("hex");
  return `auth:login:failed:${digest}`;
}

function getRegistrationKey(email: string): string {
  const digest = createHash("sha256").update(email).digest("hex");
  return `auth:registration:attempts:${digest}`;
}

export async function recordRegistrationAttempt(email: string): Promise<boolean> {
  const attempts = Number(
    await getRedisClient().eval(
      "local count = redis.call('INCR', KEYS[1]); if count == 1 then redis.call('EXPIRE', KEYS[1], ARGV[1]); end; return count",
      1,
      getRegistrationKey(email),
      REGISTRATION_WINDOW_SECONDS,
    ),
  );

  return attempts > MAX_REGISTRATION_ATTEMPTS;
}

export async function isLoginRateLimited(email: string): Promise<boolean> {
  const attempts = await getRedisClient().get(getEmailKey(email));
  return Number(attempts ?? 0) >= MAX_FAILED_ATTEMPTS;
}

export async function recordFailedLogin(email: string): Promise<boolean> {
  const attempts = Number(
    await getRedisClient().eval(
      "local count = redis.call('INCR', KEYS[1]); if count == 1 then redis.call('EXPIRE', KEYS[1], ARGV[1]); end; return count",
      1,
      getEmailKey(email),
      WINDOW_SECONDS,
    ),
  );

  return attempts >= MAX_FAILED_ATTEMPTS;
}

export async function clearFailedLogins(email: string): Promise<void> {
  await getRedisClient().del(getEmailKey(email));
}
