import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api/errors";
import { requireUser } from "@/lib/auth/current-user";

export async function GET() {
  try {
    const user = await requireUser();
    return NextResponse.json({ user });
  } catch (error) {
    return handleApiError(error);
  }
}
