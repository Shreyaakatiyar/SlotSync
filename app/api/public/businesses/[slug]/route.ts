import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api/errors";
import { getPublicBusiness } from "@/services/business.service";

type Context = { params: Promise<{ slug: string }> };

export async function GET(_request: Request, { params }: Context) {
  try {
    const { slug } = await params;
    const business = await getPublicBusiness(slug);
    return NextResponse.json({ business });
  } catch (error) {
    return handleApiError(error);
  }
}
