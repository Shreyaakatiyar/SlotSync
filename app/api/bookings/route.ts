import { NextResponse } from "next/server";
import { handleApiError, readJson } from "@/lib/api/errors";
import { requireUser } from "@/lib/auth/current-user";
import { createBookingSchema } from "@/lib/validations/booking";
import { createBooking, listMyBookings } from "@/services/booking.service";

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const input = createBookingSchema.parse(await readJson(request));
    const booking = await createBooking(user.id, input);
    return NextResponse.json({ booking }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function GET() {
  try {
    const user = await requireUser();
    const bookings = await listMyBookings(user.id);
    return NextResponse.json({ bookings });
  } catch (error) {
    return handleApiError(error);
  }
}
