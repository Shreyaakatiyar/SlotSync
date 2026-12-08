import { NextResponse } from "next/server";
import { handleApiError, readJson } from "@/lib/api/errors";
import { requireRole } from "@/lib/auth/current-user";
import { updateServiceSchema } from "@/lib/validations/business";
import { archiveService, updateService } from "@/services/catalog.service";

type Context = { params: Promise<{ businessId: string; serviceId: string }> };

export async function PATCH(request: Request, { params }: Context) {
  try {
    const user = await requireRole("OWNER");
    const { businessId, serviceId } = await params;
    const input = updateServiceSchema.parse(await readJson(request));
    const service = await updateService(businessId, serviceId, user.id, input);
    return NextResponse.json({ service });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(_request: Request, { params }: Context) {
  try {
    const user = await requireRole("OWNER");
    const { businessId, serviceId } = await params;
    const service = await archiveService(businessId, serviceId, user.id);
    return NextResponse.json({ service });
  } catch (error) {
    return handleApiError(error);
  }
}
