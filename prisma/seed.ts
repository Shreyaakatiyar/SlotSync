import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";
import { hashPassword } from "../lib/auth/password";

const connectionString = `${process.env.DATABASE_URL}`;
const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

async function main() {
  await prisma.booking.deleteMany();
  await prisma.workingHours.deleteMany();
  await prisma.blockedDate.deleteMany();
  await prisma.service.deleteMany();
  await prisma.business.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await hashPassword("password123");

  const owner = await prisma.user.create({
    data: {
      email: "owner@slotsync.dev",
      name: "Demo Owner",
      passwordHash,
      role: "OWNER",
    },
  });

  await prisma.user.create({
    data: {
      email: "customer@slotsync.dev",
      name: "Demo Customer",
      passwordHash,
    },
  });

  const business = await prisma.business.create({
    data: {
      ownerId: owner.id,
      name: "Green Arena Turf",
      slug: "green-arena",
      description: "Floodlit turf with 5-a-side and 7-a-side pitches.",
      services: {
        create: [
          {
            name: "5-a-side Pitch",
            durationMinutes: 60,
            bufferMinutes: 10,
            priceMinor: 120000, // Rs 1,200
          },
          {
            name: "7-a-side Pitch",
            durationMinutes: 60,
            bufferMinutes: 10,
            priceMinor: 180000, // Rs 1,800
          },
        ],
      },
      workingHours: {
        create: [0, 1, 2, 3, 4, 5, 6].map((dayOfWeek) => ({
          dayOfWeek,
          startMinute: 6 * 60, // 06:00
          endMinute: 23 * 60, // 23:00
        })),
      },
    },
    include: { services: true },
  });

  console.log(
    `Seeded "${business.name}" with ${business.services.length} services.`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
