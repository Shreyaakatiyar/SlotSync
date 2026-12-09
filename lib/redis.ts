import Redis from "ioredis";
import { env } from "./env";

const globalForRedis = globalThis as unknown as { redis?: Redis };

function createClient() {
  const client = new Redis(env.REDIS_URL, {
    maxRetriesPerRequest: 1,
    commandTimeout: 300,
    connectTimeout: 2000,
  });

  client.on("error", (error) => {
    console.warn("Redis connection problem:", error.message);
  });

  return client;
}

export const redis = globalForRedis.redis ?? createClient();

if (env.NODE_ENV !== "production") {
  globalForRedis.redis = redis;
}
