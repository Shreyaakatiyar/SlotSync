import { NextResponse } from "next/server";
import { handleApiError, readJson } from "@/lib/api/errors";
import { requireRole } from "@/lib/auth/current-user";
import { createBusinessSchema } from "@/lib/validations/business";
import { createBusiness, listBusinesses } from "@/services/business.service";

export async function GET() {
  try {
    const user = await requireRole("OWNER");
    const businesses = await listBusinesses(user.id);
    return NextResponse.json({ businesses });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireRole("OWNER");
    const input = createBusinessSchema.parse(await readJson(request));
    const business = await createBusiness(user.id, input);
    return NextResponse.json({ business }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
