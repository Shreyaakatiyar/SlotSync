import { ApiError } from "@/lib/api/errors";
import { prisma } from "@/lib/prisma";
import type {
  CreateServiceInput,
  UpdateServiceInput,
} from "@/lib/validations/business";
import { getOwnedBusiness } from "./business.service";
import { invalidateAvailability } from "@/lib/cache";

export async function listServices(businessId: string, ownerId: string) {
  await getOwnedBusiness(businessId, ownerId);
  return prisma.service.findMany({
    where: { businessId },
    orderBy: { createdAt: "asc" },
  });
}

export async function createService(
  businessId: string,
  ownerId: string,
  input: CreateServiceInput,
) {
  await getOwnedBusiness(businessId, ownerId);
  return prisma.service.create({ data: { businessId, ...input } });
}

export async function updateService(
  businessId: string,
  serviceId: string,
  ownerId: string,
  input: UpdateServiceInput,
) {
  const business = await getOwnedBusiness(businessId, ownerId);

  const result = await prisma.service.updateMany({
    where: { id: serviceId, businessId },
    data: input,
  });
  if (result.count === 0) throw new ApiError(404, "Service not found");

  await invalidateAvailability(business.slug);
  return prisma.service.findUniqueOrThrow({ where: { id: serviceId } });
}

export function archiveService(
  businessId: string,
  serviceId: string,
  ownerId: string,
) {
  return updateService(businessId, serviceId, ownerId, { isActive: false });
}
