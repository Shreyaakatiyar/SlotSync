import { env } from "./env";
import { redis } from "./redis";

const AVAILABILITY_TTL_SECONDS = 30;
const VERSION_TTL_SECONDS = 60 * 60 * 24;

export type CacheStatus = "hit" | "miss" | "bypass";

const versionKey = (slug: string) => `avail:ver:${slug}`;
const dataKey = (
  slug: string,
  version: string,
  serviceId: string,
  date: string,
) => `avail:${slug}:v${version}:${serviceId}:${date}`;

function warn(error: unknown) {
  console.warn(
    "Redis cache unavailable, using the database:",
    error instanceof Error ? error.message : error,
  );
}

export async function withAvailabilityCache<T>(
  slug: string,
  serviceId: string,
  date: string,
  compute: () => Promise<T>,
): Promise<{ data: T; cache: CacheStatus }> {
  if (!env.CACHE_ENABLED) return { data: await compute(), cache: "bypass" };

  let version = "0";
  try {
    version = (await redis.get(versionKey(slug))) ?? "0";
    const cached = await redis.get(dataKey(slug, version, serviceId, date));
    if (cached) return { data: JSON.parse(cached) as T, cache: "hit" };
  } catch (error) {
    warn(error);
    return { data: await compute(), cache: "bypass" };
  }

  const data = await compute();

  try {
    await redis.set(
      dataKey(slug, version, serviceId, date),
      JSON.stringify(data),
      "EX",
      AVAILABILITY_TTL_SECONDS,
    );
  } catch (error) {
    warn(error);
  }

  return { data, cache: "miss" };
}

export async function invalidateAvailability(slug: string) {
  if (!env.CACHE_ENABLED) return;

  try {
    await redis.incr(versionKey(slug));
    await redis.expire(versionKey(slug), VERSION_TTL_SECONDS);
  } catch (error) {
    warn(error);
  }
}
