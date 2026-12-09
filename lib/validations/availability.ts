import { z } from "zod";

export const availabilityQuerySchema = z.object({
  serviceId: z.string().min(1, "serviceId is required").max(64),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "date must look like 2026-12-10"),
});
