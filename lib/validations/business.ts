import { z } from "zod";

function isValidTimeZone(value: string) {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

const businessFields = {
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  description: z.string().trim().max(500).optional(),
  timezone: z
    .string()
    .refine(isValidTimeZone, "Unknown time zone. Use a name like Asia/Kolkata"),
};

export const createBusinessSchema = z.object({
  ...businessFields,
  timezone: businessFields.timezone.default("Asia/Kolkata"),
});

export const updateBusinessSchema = z.object(businessFields).partial();

const serviceFields = {
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  description: z.string().trim().max(300).optional(),
  durationMinutes: z.number().int().min(15).max(480),
  priceMinor: z.number().int().min(100).max(10_000_000),
};

export const createServiceSchema = z.object({
  ...serviceFields,
  bufferMinutes: z.number().int().min(0).max(120).default(0),
});

export const updateServiceSchema = z
  .object({
    ...serviceFields,
    bufferMinutes: z.number().int().min(0).max(120),
    isActive: z.boolean(),
  })
  .partial();

const intervalSchema = z
  .object({
    dayOfWeek: z.number().int().min(0).max(6),
    startMinute: z.number().int().min(0).max(1439),
    endMinute: z.number().int().min(1).max(1440),
  })
  .refine((interval) => interval.startMinute < interval.endMinute, {
    message: "Opening time must be before closing time",
    path: ["endMinute"],
  });

export const workingHoursSchema = z
  .object({ hours: z.array(intervalSchema).max(28) })
  .superRefine((value, ctx) => {
    const byDay = new Map<
      number,
      { startMinute: number; endMinute: number }[]
    >();
    for (const interval of value.hours) {
      const list = byDay.get(interval.dayOfWeek) ?? [];
      list.push(interval);
      byDay.set(interval.dayOfWeek, list);
    }

    for (const [day, list] of byDay) {
      const sorted = [...list].sort((a, b) => a.startMinute - b.startMinute);
      for (let i = 1; i < sorted.length; i++) {
        if (sorted[i].startMinute < sorted[i - 1].endMinute) {
          ctx.addIssue({
            code: "custom",
            message: `Overlapping hours on day ${day}`,
            path: ["hours"],
          });
        }
      }
    }
  });

export type CreateBusinessInput = z.infer<typeof createBusinessSchema>;
export type UpdateBusinessInput = z.infer<typeof updateBusinessSchema>;
export type CreateServiceInput = z.infer<typeof createServiceSchema>;
export type UpdateServiceInput = z.infer<typeof updateServiceSchema>;
export type WorkingHoursInput = z.infer<typeof workingHoursSchema>;
