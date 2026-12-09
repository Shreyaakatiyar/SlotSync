import { DateTime } from "luxon";
import { ApiError } from "@/lib/api/errors";
import { prisma } from "@/lib/prisma";
import { generateSlots } from "@/lib/slots";

export const MAX_ADVANCE_DAYS = 60;

const ACTIVE_STATUSES = ["PENDING_PAYMENT", "CONFIRMED"] as const;

export async function getAvailability(
  slug: string,
  serviceId: string,
  date: string,
) {
  const business = await prisma.business.findUnique({
    where: { slug },
    select: { id: true, timezone: true },
  });
  if (!business) throw new ApiError(404, "Business not found");

  const service = await prisma.service.findFirst({
    where: { id: serviceId, businessId: business.id, isActive: true },
    select: {
      id: true,
      name: true,
      durationMinutes: true,
      bufferMinutes: true,
      priceMinor: true,
      currency: true,
    },
  });
  if (!service) throw new ApiError(404, "Service not found");

  const dayStart = DateTime.fromISO(date, { zone: business.timezone }).startOf(
    "day",
  );
  if (!dayStart.isValid) throw new ApiError(400, "Invalid date");

  const today = DateTime.now().setZone(business.timezone).startOf("day");
  if (dayStart.toMillis() < today.toMillis()) {
    throw new ApiError(400, "That date is in the past");
  }
  if (dayStart.toMillis() > today.plus({ days: MAX_ADVANCE_DAYS }).toMillis()) {
    throw new ApiError(
      400,
      `Bookings open up to ${MAX_ADVANCE_DAYS} days ahead`,
    );
  }

  const dayEnd = dayStart.plus({ days: 1 });

  const [workingHours, bookings, blocked] = await Promise.all([
    prisma.workingHours.findMany({
      where: { businessId: business.id },
      select: { dayOfWeek: true, startMinute: true, endMinute: true },
    }),
    prisma.booking.findMany({
      where: {
        serviceId: service.id,
        status: { in: [...ACTIVE_STATUSES] },
        startsAt: { lt: dayEnd.toJSDate() },
        endsAt: {
          gt: dayStart.minus({ minutes: service.bufferMinutes }).toJSDate(),
        },
      },
      select: { startsAt: true, endsAt: true },
    }),
    prisma.blockedDate.findFirst({
      where: {
        businessId: business.id,
        date: new Date(`${date}T00:00:00.000Z`),
      },
      select: { id: true },
    }),
  ]);

  const slots = generateSlots({
    date,
    timezone: business.timezone,
    workingHours,
    durationMinutes: service.durationMinutes,
    bufferMinutes: service.bufferMinutes,
    bookings,
    isBlocked: Boolean(blocked),
    now: new Date(),
  });

  return {
    date,
    timezone: business.timezone,
    service,
    slots: slots.map((slot) => ({
      startsAt: slot.startsAt.toISOString(),
      endsAt: slot.endsAt.toISOString(),
      label: slot.label,
      available: slot.available,
    })),
  };
}
