import { Redis } from "ioredis";

function resolveRedisUrl(): string {
  const url = process.env.REDIS_URL;
  if (url) return url;
  if (process.env.NODE_ENV === "production") {
    throw new Error("REDIS_URL must be set in production");
  }
  return "redis://localhost:6379";
}

export const redisUrl = resolveRedisUrl();

export const redis = new Redis(redisUrl);
