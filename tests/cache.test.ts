import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  store: new Map<string, string>(),
  env: { CACHE_ENABLED: true },
  redisDown: { value: false },
}));

vi.mock("../lib/env", () => ({ env: mocks.env }));

vi.mock("../lib/redis", () => {
  const guard = () => {
    if (mocks.redisDown.value) throw new Error("redis is down");
  };

  return {
    redis: {
      get: async (key: string) => {
        guard();
        return mocks.store.get(key) ?? null;
      },
      set: async (key: string, value: string) => {
        guard();
        mocks.store.set(key, value);
        return "OK";
      },
      incr: async (key: string) => {
        guard();
        const next = Number(mocks.store.get(key) ?? 0) + 1;
        mocks.store.set(key, String(next));
        return next;
      },
      expire: async () => 1,
    },
  };
});

import { invalidateAvailability, withAvailabilityCache } from "../lib/cache";

const SLUG = "green-arena";
const SERVICE = "svc-1";
const DATE = "2026-12-10";

beforeEach(() => {
  mocks.store.clear();
  mocks.env.CACHE_ENABLED = true;
  mocks.redisDown.value = false;
});

describe("withAvailabilityCache", () => {
  it("computes on a miss, then serves the next call from the cache", async () => {
    const compute = vi.fn(async () => ({ slots: ["10:00 AM"] }));

    const first = await withAvailabilityCache(SLUG, SERVICE, DATE, compute);
    const second = await withAvailabilityCache(SLUG, SERVICE, DATE, compute);

    expect(first).toEqual({ data: { slots: ["10:00 AM"] }, cache: "miss" });
    expect(second).toEqual({ data: { slots: ["10:00 AM"] }, cache: "hit" });
    expect(compute).toHaveBeenCalledTimes(1);
  });

  it("caches each date separately", async () => {
    const compute = vi.fn(async () => ({ slots: [] as string[] }));

    await withAvailabilityCache(SLUG, SERVICE, "2026-12-10", compute);
    await withAvailabilityCache(SLUG, SERVICE, "2026-12-11", compute);

    expect(compute).toHaveBeenCalledTimes(2);
  });

  it("recomputes after the business is invalidated", async () => {
    const compute = vi.fn(async () => ({ slots: ["10:00 AM"] }));

    await withAvailabilityCache(SLUG, SERVICE, DATE, compute);
    await invalidateAvailability(SLUG);
    const after = await withAvailabilityCache(SLUG, SERVICE, DATE, compute);

    expect(after.cache).toBe("miss");
    expect(compute).toHaveBeenCalledTimes(2);
  });

  it("does not let a slow, stale reader overwrite fresh data", async () => {
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const slowCompute = vi.fn(async () => {
      await gate;
      return { slots: ["old"] };
    });

    const slowRead = withAvailabilityCache(SLUG, SERVICE, DATE, slowCompute);
    await new Promise((resolve) => setTimeout(resolve, 0));

    await invalidateAvailability(SLUG);

    release();
    await slowRead;

    const fresh = vi.fn(async () => ({ slots: ["new"] }));
    const result = await withAvailabilityCache(SLUG, SERVICE, DATE, fresh);

    expect(result.data).toEqual({ slots: ["new"] });
    expect(fresh).toHaveBeenCalledTimes(1);
  });

  it("falls back to the database when Redis is down", async () => {
    mocks.redisDown.value = true;
    const compute = vi.fn(async () => ({ slots: ["10:00 AM"] }));

    const result = await withAvailabilityCache(SLUG, SERVICE, DATE, compute);

    expect(result).toEqual({ data: { slots: ["10:00 AM"] }, cache: "bypass" });
  });

  it("never caches an error", async () => {
    const failing = vi.fn(async () => {
      throw new Error("service not found");
    });

    await expect(
      withAvailabilityCache(SLUG, SERVICE, DATE, failing),
    ).rejects.toThrow("service not found");

    const working = vi.fn(async () => ({ slots: [] as string[] }));
    const result = await withAvailabilityCache(SLUG, SERVICE, DATE, working);
    expect(result.cache).toBe("miss");
  });

  it("is skipped entirely when the kill switch is off", async () => {
    mocks.env.CACHE_ENABLED = false;
    const compute = vi.fn(async () => ({ slots: [] as string[] }));

    await withAvailabilityCache(SLUG, SERVICE, DATE, compute);
    const second = await withAvailabilityCache(SLUG, SERVICE, DATE, compute);

    expect(second.cache).toBe("bypass");
    expect(compute).toHaveBeenCalledTimes(2);
  });
});

describe("invalidateAvailability", () => {
  it("does not throw when Redis is down", async () => {
    mocks.redisDown.value = true;
    await expect(invalidateAvailability(SLUG)).resolves.toBeUndefined();
  });
});
