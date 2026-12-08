import { NextResponse } from "next/server";
import { handleApiError, readJson } from "@/lib/api/errors";
import { requireRole } from "@/lib/auth/current-user";
import { workingHoursSchema } from "@/lib/validations/business";
import {
  getWorkingHours,
  replaceWorkingHours,
} from "@/services/schedule.service";

type Context = { params: Promise<{ businessId: string }> };

export async function GET(_request: Request, { params }: Context) {
  try {
    const user = await requireRole("OWNER");
    const { businessId } = await params;
    const hours = await getWorkingHours(businessId, user.id);
    return NextResponse.json({ hours });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: Request, { params }: Context) {
  try {
    const user = await requireRole("OWNER");
    const { businessId } = await params;
    const input = workingHoursSchema.parse(await readJson(request));
    const hours = await replaceWorkingHours(businessId, user.id, input);
    return NextResponse.json({ hours });
  } catch (error) {
    return handleApiError(error);
  }
}
