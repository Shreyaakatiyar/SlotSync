const BASE_URL = process.env.BASE_URL ?? "http://localhost:3000";
const SLUG = "green-arena";
const CONCURRENCY = Number(process.argv[2] ?? 50);
const SECONDS = Number(process.argv[3] ?? 10);

async function main() {
  const businessResponse = await fetch(
    `${BASE_URL}/api/public/businesses/${SLUG}`,
  );
  const { business } = await businessResponse.json();
  const serviceId: string | undefined = business?.services?.[0]?.id;
  if (!serviceId)
    throw new Error("Green Arena has no services. Run `npx prisma db seed`.");

  const dates = Array.from({ length: 7 }, (_, index) =>
    new Date(Date.now() + (index + 2) * 86_400_000).toISOString().slice(0, 10),
  );
  const urlFor = (date: string) =>
    `${BASE_URL}/api/public/businesses/${SLUG}/availability?serviceId=${serviceId}&date=${date}`;

  for (const date of dates) {
    await fetch(urlFor(date)).then((response) => response.arrayBuffer());
  }

  const latencies: number[] = [];
  const cacheStatuses = new Map<string, number>();
  let failures = 0;
  const stopAt = performance.now() + SECONDS * 1000;

  async function worker(offset: number) {
    let turn = offset;
    while (performance.now() < stopAt) {
      const began = performance.now();
      try {
        const response = await fetch(urlFor(dates[turn++ % dates.length]));
        await response.arrayBuffer();
        if (!response.ok) {
          failures++;
          continue;
        }
        latencies.push(performance.now() - began);
        const status = response.headers.get("x-cache") ?? "none";
        cacheStatuses.set(status, (cacheStatuses.get(status) ?? 0) + 1);
      } catch {
        failures++;
      }
    }
  }

  const startedAt = performance.now();
  await Promise.all(
    Array.from({ length: CONCURRENCY }, (_, index) => worker(index)),
  );
  const elapsedSeconds = (performance.now() - startedAt) / 1000;

  const sorted = [...latencies].sort((a, b) => a - b);
  const percentile = (q: number) =>
    sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))] ?? 0;
  const average =
    sorted.reduce((sum, value) => sum + value, 0) / (sorted.length || 1);

  console.log(
    `\n${CONCURRENCY} concurrent clients for ${SECONDS}s against ${BASE_URL}`,
  );
  console.log(
    `Requests completed: ${latencies.length}  (failures: ${failures})`,
  );
  console.log(
    `Throughput: ${(latencies.length / elapsedSeconds).toFixed(0)} requests/second`,
  );
  console.log(
    `Latency  avg ${average.toFixed(1)} ms | p50 ${percentile(0.5).toFixed(1)} ms | p95 ${percentile(0.95).toFixed(1)} ms | p99 ${percentile(0.99).toFixed(1)} ms`,
  );
  console.log(
    `X-Cache header counts: ${JSON.stringify(Object.fromEntries(cacheStatuses))}`,
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
