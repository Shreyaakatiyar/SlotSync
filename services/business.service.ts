import { ApiError } from "@/lib/api/errors";
import { isUniqueViolation } from "@/lib/db-errors";
import { prisma } from "@/lib/prisma";
import { randomSuffix, slugify } from "@/lib/slug";
import type {
  CreateBusinessInput,
  UpdateBusinessInput,
} from "@/lib/validations/business";
import { invalidateAvailability } from "@/lib/cache";

export async function createBusiness(
  ownerId: string,
  input: CreateBusinessInput,
) {
  const base = slugify(input.name);

  for (let attempt = 0; attempt < 5; attempt++) {
    const slug = attempt === 0 ? base : `${base}-${randomSuffix()}`;
    try {
      return await prisma.business.create({
        data: {
          ownerId,
          name: input.name,
          description: input.description,
          timezone: input.timezone,
          slug,
        },
      });
    } catch (error) {
      if (!isUniqueViolation(error)) throw error;
    }
  }

  throw new ApiError(
    409,
    "Could not create a unique address. Try a different name.",
  );
}

export function listBusinesses(ownerId: string) {
  return prisma.business.findMany({
    where: { ownerId },
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { services: true } } },
  });
}

export async function getOwnedBusiness(businessId: string, ownerId: string) {
  const business = await prisma.business.findFirst({
    where: { id: businessId, ownerId },
  });
  if (!business) throw new ApiError(404, "Business not found");
  return business;
}

export async function updateBusiness(
  businessId: string,
  ownerId: string,
  input: UpdateBusinessInput,
) {
  const existing = await getOwnedBusiness(businessId, ownerId);
  const updated = await prisma.business.update({
    where: { id: businessId },
    data: input,
  });

  await invalidateAvailability(existing.slug);
  return updated;
}

export async function getPublicBusiness(slug: string) {
  const business = await prisma.business.findUnique({
    where: { slug },
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      timezone: true,
      services: {
        where: { isActive: true },
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          name: true,
          description: true,
          durationMinutes: true,
          priceMinor: true,
          currency: true,
        },
      },
      workingHours: {
        orderBy: [{ dayOfWeek: "asc" }, { startMinute: "asc" }],
        select: { dayOfWeek: true, startMinute: true, endMinute: true },
      },
    },
  });

  if (!business) throw new ApiError(404, "Business not found");
  return business;
}
