import { NextResponse } from "next/server";
import { handleApiError, readJson } from "@/lib/api/errors";
import { requireRole } from "@/lib/auth/current-user";
import { updateBusinessSchema } from "@/lib/validations/business";
import { getOwnedBusiness, updateBusiness } from "@/services/business.service";

type Context = { params: Promise<{ businessId: string }> };

export async function GET(_request: Request, { params }: Context) {
  try {
    const user = await requireRole("OWNER");
    const { businessId } = await params;
    const business = await getOwnedBusiness(businessId, user.id);
    return NextResponse.json({ business });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request, { params }: Context) {
  try {
    const user = await requireRole("OWNER");
    const { businessId } = await params;
    const input = updateBusinessSchema.parse(await readJson(request));
    const business = await updateBusiness(businessId, user.id, input);
    return NextResponse.json({ business });
  } catch (error) {
    return handleApiError(error);
  }
}
