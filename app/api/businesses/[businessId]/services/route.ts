import { NextResponse } from "next/server";
import { handleApiError, readJson } from "@/lib/api/errors";
import { requireRole } from "@/lib/auth/current-user";
import { createServiceSchema } from "@/lib/validations/business";
import { createService, listServices } from "@/services/catalog.service";

type Context = { params: Promise<{ businessId: string }> };

export async function GET(_request: Request, { params }: Context) {
  try {
    const user = await requireRole("OWNER");
    const { businessId } = await params;
    const services = await listServices(businessId, user.id);
    return NextResponse.json({ services });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request, { params }: Context) {
  try {
    const user = await requireRole("OWNER");
    const { businessId } = await params;
    const input = createServiceSchema.parse(await readJson(request));
    const service = await createService(businessId, user.id, input);
    return NextResponse.json({ service }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
