import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api/errors";
import { requireUser } from "@/lib/auth/current-user";
import { cancelBooking } from "@/services/booking.service";

type Context = { params: Promise<{ bookingId: string }> };

export async function POST(_request: Request, { params }: Context) {
  try {
    const user = await requireUser();
    const { bookingId } = await params;
    const booking = await cancelBooking(bookingId, user.id);
    return NextResponse.json({ booking });
  } catch (error) {
    return handleApiError(error);
  }
}
