import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { SignJWT } from "jose";
import { DateTime } from "luxon";
import { PrismaClient } from "../generated/prisma/client";

const BASE_URL = process.env.BASE_URL ?? "http://localhost:3000";
const CONCURRENCY = Number(process.argv[2] ?? 100);

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: `${process.env.DATABASE_URL}` }),
});
const secret = new TextEncoder().encode(process.env.JWT_SECRET);

async function main() {
  const service = await prisma.service.findFirst({
    where: { name: "5-a-side Pitch", business: { slug: "green-arena" } },
    select: { id: true, business: { select: { timezone: true } } },
  });
  if (!service)
    throw new Error("Green Arena not found. Run `npx prisma db seed` first.");

  const target = DateTime.now()
    .setZone(service.business.timezone)
    .plus({ days: 3 })
    .set({ hour: 10, minute: 0, second: 0, millisecond: 0 });
  const startsAt = target.toUTC().toISO();
  if (!startsAt) throw new Error("Could not build the target time");

  await prisma.booking.deleteMany({ where: { serviceId: service.id } });

  const emails = Array.from(
    { length: CONCURRENCY },
    (_, i) => `racer-${i + 1}@slotsync.test`,
  );
  await prisma.user.createMany({
    data: emails.map((email, i) => ({
      email,
      name: `Racer ${i + 1}`,
      passwordHash: "not-a-real-hash",
    })),
    skipDuplicates: true,
  });
  const racers = await prisma.user.findMany({
    where: { email: { in: emails } },
    select: { id: true },
  });

  const cookies = await Promise.all(
    racers.map(async (racer) => {
      const token = await new SignJWT({ role: "CUSTOMER" })
        .setProtectedHeader({ alg: "HS256" })
        .setSubject(racer.id)
        .setIssuedAt()
        .setExpirationTime("1h")
        .sign(secret);
      return `slotsync_session=${token}`;
    }),
  );

  await fetch(`${BASE_URL}/api/bookings`, { method: "POST" }).catch(
    () => undefined,
  );

  console.log(
    `Firing ${cookies.length} simultaneous requests for ${startsAt} ...`,
  );
  const startedAt = performance.now();

  const results = await Promise.all(
    cookies.map(async (cookie) => {
      const began = performance.now();
      try {
        const response = await fetch(`${BASE_URL}/api/bookings`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Cookie: cookie },
          body: JSON.stringify({ serviceId: service.id, startsAt }),
        });
        return { status: response.status, ms: performance.now() - began };
      } catch {
        return { status: 0, ms: performance.now() - began };
      }
    }),
  );

  const totalMs = performance.now() - startedAt;

  const tally = new Map<number, number>();
  for (const { status } of results)
    tally.set(status, (tally.get(status) ?? 0) + 1);

  const stored = await prisma.booking.count({
    where: {
      serviceId: service.id,
      status: { in: ["PENDING_PAYMENT", "CONFIRMED"] },
      startsAt: new Date(startsAt),
    },
  });

  const sorted = results.map((result) => result.ms).sort((a, b) => a - b);
  const percentile = (q: number) =>
    sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))];

  console.log("\nHTTP status codes returned:");
  for (const [status, count] of [...tally.entries()].sort(
    (a, b) => a[0] - b[0],
  )) {
    const meaning =
      status === 201
        ? "booked"
        : status === 409
          ? "slot taken"
          : status === 0
            ? "network error"
            : "";
    console.log(`  ${status || "error"}  x${count}  ${meaning}`);
  }
  console.log(`\nActive bookings stored for that one slot: ${stored}`);
  console.log(
    `Latency p50 / p95: ${percentile(0.5).toFixed(0)} ms / ${percentile(0.95).toFixed(0)} ms  (all done in ${totalMs.toFixed(0)} ms)`,
  );

  const passed = stored === 1 && (tally.get(201) ?? 0) === 1;
  console.log(
    passed
      ? "\nPASS: exactly one request won the slot."
      : `\nFAIL: ${stored} bookings exist for ONE slot. That is a double booking.`,
  );
  process.exitCode = passed ? 0 : 1;
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
