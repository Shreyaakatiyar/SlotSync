import { generateSlots } from "../lib/slots";

const workingHours = [0, 1, 2, 3, 4, 5, 6].map((dayOfWeek) => ({
  dayOfWeek,
  startMinute: 360,
  endMinute: 1380,
}));

const base = Date.parse("2026-12-10T01:00:00Z");
const bookings = Array.from({ length: 20 }, (_, index) => {
  const start = base + index * 45 * 60_000;
  return { startsAt: new Date(start), endsAt: new Date(start + 60 * 60_000) };
});

const runs = 1000;
const startedAt = performance.now();

for (let run = 0; run < runs; run++) {
  generateSlots({
    date: "2026-12-10",
    timezone: "Asia/Kolkata",
    workingHours,
    durationMinutes: 60,
    bufferMinutes: 10,
    bookings,
    isBlocked: false,
    now: new Date("2020-01-01T00:00:00Z"),
  });
}

const total = performance.now() - startedAt;
console.log(
  `${runs} days generated in ${total.toFixed(1)} ms (${(total / runs).toFixed(3)} ms per day)`,
);
