import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api/errors";
import { availabilityQuerySchema } from "@/lib/validations/availability";
import { getAvailability } from "@/services/availability.service";

type Context = { params: Promise<{ slug: string }> };

export async function GET(request: Request, { params }: Context) {
  try {
    const { slug } = await params;
    const query = availabilityQuerySchema.parse(
      Object.fromEntries(new URL(request.url).searchParams),
    );
    const result = await getAvailability(slug, query.serviceId, query.date);
    return NextResponse.json(result);
  } catch (error) {
    return handleApiError(error);
  }
}
