import { prisma } from "@/lib/prisma";
import type { WorkingHoursInput } from "@/lib/validations/business";
import { getOwnedBusiness } from "./business.service";

export async function getWorkingHours(businessId: string, ownerId: string) {
  await getOwnedBusiness(businessId, ownerId);
  return prisma.workingHours.findMany({
    where: { businessId },
    orderBy: [{ dayOfWeek: "asc" }, { startMinute: "asc" }],
  });
}

export async function replaceWorkingHours(
  businessId: string,
  ownerId: string,
  input: WorkingHoursInput,
) {
  await getOwnedBusiness(businessId, ownerId);

  await prisma.$transaction([
    prisma.workingHours.deleteMany({ where: { businessId } }),
    prisma.workingHours.createMany({
      data: input.hours.map((interval) => ({ businessId, ...interval })),
    }),
  ]);

  return getWorkingHours(businessId, ownerId);
}
