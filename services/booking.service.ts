import { DateTime } from "luxon";
import { ApiError } from "@/lib/api/errors";
import { prisma } from "@/lib/prisma";
import type { CreateBookingInput } from "@/lib/validations/booking";
import { loadSlotsForDay } from "./availability.service";
import { isExclusionViolation } from "@/lib/db-errors";
import { invalidateAvailability } from "@/lib/cache";

const bookingSelect = {
  id: true,
  serviceId: true,
  startsAt: true,
  endsAt: true,
  status: true,
  priceMinor: true,
  currency: true,
} as const;

const TX_OPTIONS = { maxWait: 10_000, timeout: 15_000 };

export async function createBooking(
  customerId: string,
  input: CreateBookingInput,
) {
  const service = await prisma.service.findFirst({
    where: { id: input.serviceId, isActive: true },
    select: {
      id: true,
      businessId: true,
      durationMinutes: true,
      bufferMinutes: true,
      priceMinor: true,
      currency: true,
      business: { select: { timezone: true, slug: true } },
    },
  });
  if (!service) throw new ApiError(404, "Service not found");

  const timezone = service.business.timezone;
  const date = DateTime.fromJSDate(input.startsAt, {
    zone: timezone,
  }).toISODate();
  if (!date) throw new ApiError(400, "Invalid start time");

  const context = { businessId: service.businessId, timezone, service };

  try {
    const booking = await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "Service" WHERE id = ${service.id} FOR UPDATE`;

      const slots = await loadSlotsForDay(tx, context, date);
      const slot = slots.find(
        (candidate) =>
          candidate.startsAt.getTime() === input.startsAt.getTime(),
      );
      if (!slot)
        throw new ApiError(400, "That start time is not a bookable slot");
      if (!slot.available)
        throw new ApiError(409, "Sorry, that slot has just been taken");

      return tx.booking.create({
        data: {
          businessId: service.businessId,
          serviceId: service.id,
          customerId,
          startsAt: slot.startsAt,
          endsAt: slot.endsAt,
          status: "CONFIRMED",
          priceMinor: service.priceMinor,
          currency: service.currency,
        },
        select: bookingSelect,
      });
    }, TX_OPTIONS);

    await invalidateAvailability(service.business.slug);
    return booking;
  } catch (error) {
    if (isExclusionViolation(error)) {
      throw new ApiError(409, "Sorry, that slot has just been taken");
    }
    throw error;
  }
}

export function listMyBookings(customerId: string) {
  return prisma.booking.findMany({
    where: { customerId },
    orderBy: { startsAt: "desc" },
    take: 50,
    select: {
      ...bookingSelect,
      service: { select: { name: true } },
      business: { select: { name: true, slug: true, timezone: true } },
    },
  });
}

export async function cancelBooking(bookingId: string, customerId: string) {
  const booking = await prisma.booking.findFirst({
    where: { id: bookingId, customerId },
    include: { business: { select: { slug: true } } },
  });
  if (!booking) throw new ApiError(404, "Booking not found");

  if (booking.status === "CANCELLED") {
    return prisma.booking.findUniqueOrThrow({
      where: { id: booking.id },
      select: bookingSelect,
    });
  }

  if (booking.startsAt.getTime() <= Date.now()) {
    throw new ApiError(
      400,
      "Bookings that have already started cannot be cancelled",
    );
  }

  const cancelled = await prisma.booking.update({
    where: { id: booking.id },
    data: { status: "CANCELLED", cancelledAt: new Date() },
    select: bookingSelect,
  });

  await invalidateAvailability(booking.business.slug);
  return cancelled;
}

export async function getMyBookingGroups(customerId: string) {
  const bookings = await listMyBookings(customerId);
  const now = Date.now();

  const isActive = (status: string) =>
    status === "CONFIRMED" || status === "PENDING_PAYMENT";

  const upcoming = bookings
    .filter(
      (booking) => isActive(booking.status) && booking.endsAt.getTime() > now,
    )
    .map((booking) => ({
      ...booking,
      canCancel: booking.startsAt.getTime() > now,
    }))
    .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());

  const upcomingIds = new Set(upcoming.map((booking) => booking.id));
  const history = bookings
    .filter((booking) => !upcomingIds.has(booking.id))
    .map((booking) => ({ ...booking, canCancel: false }));

  return { upcoming, history };
}
