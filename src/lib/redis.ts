import { Redis } from "ioredis";

// Set REDIS_URL to persist sessions and graph checkpoints in Redis.
// Leave it unset to keep everything in this process's memory (lost on restart,
// single instance only).
export const redisUrl = process.env.REDIS_URL || null;

export const redis = redisUrl ? new Redis(redisUrl) : null;
