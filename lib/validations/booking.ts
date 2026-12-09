import { z } from "zod";

export const createBookingSchema = z.object({
  serviceId: z.string().min(1, "serviceId is required"),
  startsAt: z
    .string()
    .datetime("startsAt must be an ISO timestamp like 2026-12-10T04:30:00.000Z")
    .transform((value) => new Date(value)),
});

export type CreateBookingInput = z.infer<typeof createBookingSchema>;
