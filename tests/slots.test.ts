import { describe, expect, it } from "vitest";
import { generateSlots, type GenerateSlotsInput } from "../lib/slots";

const THURSDAY = 4;
const longAgo = new Date("2020-01-01T00:00:00Z");

function input(
  overrides: Partial<GenerateSlotsInput> = {},
): GenerateSlotsInput {
  return {
    date: "2026-12-10",
    timezone: "Asia/Kolkata",
    workingHours: [{ dayOfWeek: THURSDAY, startMinute: 360, endMinute: 1320 }], // 06:00-22:00
    durationMinutes: 60,
    bufferMinutes: 0,
    bookings: [],
    isBlocked: false,
    now: longAgo,
    ...overrides,
  };
}

function availabilityByLabel(slots: ReturnType<typeof generateSlots>) {
  return Object.fromEntries(slots.map((slot) => [slot.label, slot.available]));
}

describe("generateSlots", () => {
  it("fills a normal day from opening until the last slot that fits", () => {
    const slots = generateSlots(input());

    expect(slots).toHaveLength(31); // 06:00, 06:30 ... 21:00
    expect(slots[0].label).toBe("6:00 AM");
    expect(slots[slots.length - 1].label).toBe("9:00 PM");
    expect(slots.every((slot) => slot.available)).toBe(true);
  });

  it("stores times in UTC but labels them in the business time zone", () => {
    const [first] = generateSlots(input());

    expect(first.startsAt.toISOString()).toBe("2026-12-10T00:30:00.000Z"); // 06:00 in India
    expect(first.endsAt.toISOString()).toBe("2026-12-10T01:30:00.000Z");
  });

  it("returns nothing on a day the business is closed", () => {
    const slots = generateSlots(
      input({
        workingHours: [{ dayOfWeek: 5, startMinute: 360, endMinute: 1320 }],
      }),
    );
    expect(slots).toEqual([]);
  });

  it("returns nothing on a blocked date", () => {
    expect(generateSlots(input({ isBlocked: true }))).toEqual([]);
  });

  it("does not offer a slot that would run past closing time", () => {
    const slots = generateSlots(
      input({
        workingHours: [
          { dayOfWeek: THURSDAY, startMinute: 360, endMinute: 450 },
        ],
      }), // 06:00-07:30
    );
    expect(slots.map((slot) => slot.label)).toEqual(["6:00 AM", "6:30 AM"]);
  });

  it("handles a business that closes at midnight", () => {
    const slots = generateSlots(
      input({
        workingHours: [
          { dayOfWeek: THURSDAY, startMinute: 1320, endMinute: 1440 },
        ],
      }),
    );
    expect(slots.map((slot) => slot.label)).toEqual([
      "10:00 PM",
      "10:30 PM",
      "11:00 PM",
    ]);
    expect(slots[2].endsAt.toISOString()).toBe("2026-12-10T18:30:00.000Z"); // midnight in India
  });

  describe("existing bookings", () => {
    const booking = {
      startsAt: new Date("2026-12-10T04:30:00Z"),
      endsAt: new Date("2026-12-10T05:30:00Z"),
    };

    it("blocks overlapping slots", () => {
      const result = availabilityByLabel(
        generateSlots(input({ bookings: [booking] })),
      );

      expect(result["9:00 AM"]).toBe(true);
      expect(result["9:30 AM"]).toBe(false);
      expect(result["10:00 AM"]).toBe(false);
      expect(result["10:30 AM"]).toBe(false);
      expect(result["11:00 AM"]).toBe(true);
    });

    it("keeps the cleanup buffer after every booking", () => {
      const result = availabilityByLabel(
        generateSlots(input({ bookings: [booking], bufferMinutes: 10 })),
      );

      expect(result["8:30 AM"]).toBe(true);
      expect(result["9:00 AM"]).toBe(false);
      expect(result["11:00 AM"]).toBe(false);
      expect(result["11:30 AM"]).toBe(true);
    });
  });

  describe("the current time", () => {
    it("hides slots that have already started", () => {
      const now = new Date("2026-12-10T04:45:00Z"); // 10:15 in India
      const slots = generateSlots(input({ now }));

      expect(slots[0].label).toBe("10:30 AM");
    });

    it("respects a minimum notice period", () => {
      const now = new Date("2026-12-10T04:45:00Z"); // 10:15 in India
      const slots = generateSlots(input({ now, minNoticeMinutes: 60 }));

      expect(slots[0].label).toBe("11:30 AM"); // earliest allowed start is 11:15
    });
  });

  it("keeps wall-clock times correct when the clocks change (US daylight saving)", () => {
    // 14 March 2027: at 2:00 AM New York jumps straight to 3:00 AM.
    const slots = generateSlots(
      input({
        date: "2027-03-14",
        timezone: "America/New_York",
        workingHours: [{ dayOfWeek: 0, startMinute: 60, endMinute: 240 }], // 01:00-04:00
        stepMinutes: 60,
      }),
    );

    expect(slots.map((slot) => slot.label)).toEqual(["1:00 AM", "3:00 AM"]);
  });

  it("returns nothing for an invalid date", () => {
    expect(generateSlots(input({ date: "2026-13-45" }))).toEqual([]);
  });

  it("refuses a step of zero instead of looping forever", () => {
    expect(() => generateSlots(input({ stepMinutes: 0 }))).toThrow();
  });
});
