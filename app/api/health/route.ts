import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { redis } from "@/lib/redis";

export async function GET() {
  const [database, cache] = await Promise.all([
    prisma.$queryRaw`SELECT 1`.then(
      () => "up",
      () => "down",
    ),
    redis.ping().then(
      () => "up",
      () => "down",
    ),
  ]);

  const healthy = database === "up";

  return NextResponse.json(
    { status: healthy ? "ok" : "error", database, cache },
    { status: healthy ? 200 : 503 },
  );
}
