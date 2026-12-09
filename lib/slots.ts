import { DateTime } from "luxon";

export type WorkingInterval = {
  dayOfWeek: number;
  startMinute: number;
  endMinute: number;
};

export type BusyRange = { startsAt: Date; endsAt: Date };

export type Slot = {
  startsAt: Date;
  endsAt: Date;
  label: string;
  available: boolean;
};

export type GenerateSlotsInput = {
  date: string; // "2026-12-10": the business's local calendar date
  timezone: string; // IANA name, e.g. "Asia/Kolkata"
  workingHours: WorkingInterval[];
  durationMinutes: number;
  bufferMinutes: number;
  bookings: BusyRange[]; // active bookings for this service near that day
  isBlocked: boolean; // holiday or day off
  now: Date; // passed in so tests are deterministic
  stepMinutes?: number; // gap between start times, default 30
  minNoticeMinutes?: number; // earliest a slot can start from now, default 0
};

const MS_PER_MINUTE = 60_000;

function atMinuteOfDay(dayStart: DateTime, minute: number): DateTime {
  if (minute >= 1440) return dayStart.plus({ days: 1 });
  return dayStart.set({
    hour: Math.floor(minute / 60),
    minute: minute % 60,
    second: 0,
    millisecond: 0,
  });
}

export function generateSlots(input: GenerateSlotsInput): Slot[] {
  const {
    date,
    timezone,
    workingHours,
    durationMinutes,
    bufferMinutes,
    bookings,
    isBlocked,
    now,
  } = input;
  const stepMinutes = input.stepMinutes ?? 30;
  const minNoticeMinutes = input.minNoticeMinutes ?? 0;

  if (stepMinutes <= 0 || durationMinutes <= 0) {
    throw new Error("stepMinutes and durationMinutes must be positive");
  }
  if (isBlocked) return [];

  const dayStart = DateTime.fromISO(date, { zone: timezone }).startOf("day");
  if (!dayStart.isValid) return [];

  const dayOfWeek = dayStart.weekday % 7;
  const earliestStartMs = now.getTime() + minNoticeMinutes * MS_PER_MINUTE;
  const bufferMs = bufferMinutes * MS_PER_MINUTE;

  const intervals = workingHours
    .filter((interval) => interval.dayOfWeek === dayOfWeek)
    .sort((a, b) => a.startMinute - b.startMinute);

  const slots: Slot[] = [];

  for (const interval of intervals) {
    const closeAtMs = atMinuteOfDay(dayStart, interval.endMinute).toMillis();
    let cursor = atMinuteOfDay(dayStart, interval.startMinute);

    while (cursor.plus({ minutes: durationMinutes }).toMillis() <= closeAtMs) {
      const start = cursor;
      const end = cursor.plus({ minutes: durationMinutes });
      cursor = cursor.plus({ minutes: stepMinutes });

      if (start.toMillis() < earliestStartMs) continue; // already in the past

      const startMs = start.toMillis();
      const occupiedUntilMs = end.toMillis() + bufferMs;

      const clashes = bookings.some(
        (booking) =>
          startMs < booking.endsAt.getTime() + bufferMs &&
          booking.startsAt.getTime() < occupiedUntilMs,
      );

      slots.push({
        startsAt: start.toJSDate(),
        endsAt: end.toJSDate(),
        label: start.setLocale("en-US").toFormat("h:mm a"),
        available: !clashes,
      });
    }
  }

  return slots;
}
