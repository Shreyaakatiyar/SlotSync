import Link from "next/link";
import { CancelBookingButton } from "@/components/booking/cancel-booking-button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { requirePageUser } from "@/lib/auth/page-guards";
import { formatDateTimeInZone } from "@/lib/dates";
import { formatMoney } from "@/lib/format";
import { getMyBookingGroups } from "@/services/booking.service";

type Item = Awaited<ReturnType<typeof getMyBookingGroups>>["upcoming"][number];

const STATUS_LABEL = {
  CONFIRMED: "Confirmed",
  PENDING_PAYMENT: "Awaiting payment",
  CANCELLED: "Cancelled",
  EXPIRED: "Expired",
} as const;

function statusVariant(status: Item["status"]) {
  if (status === "CONFIRMED") return "default" as const;
  if (status === "PENDING_PAYMENT") return "outline" as const;
  return "secondary" as const;
}

function BookingRow({ booking }: { booking: Item }) {
  return (
    <Card>
      <CardContent className="flex flex-wrap items-center justify-between gap-4 py-4">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-medium">{booking.service.name}</p>
            <Badge variant={statusVariant(booking.status)}>
              {STATUS_LABEL[booking.status]}
            </Badge>
          </div>
          <p className="text-muted-foreground text-sm">
            <Link
              href={`/b/${booking.business.slug}`}
              className="hover:text-foreground underline-offset-4 hover:underline"
            >
              {booking.business.name}
            </Link>
            {" · "}
            {formatDateTimeInZone(booking.startsAt, booking.business.timezone)}
            {" · "}
            {formatMoney(booking.priceMinor, booking.currency)}
          </p>
        </div>
        {booking.canCancel && <CancelBookingButton bookingId={booking.id} />}
      </CardContent>
    </Card>
  );
}

export default async function MyBookingsPage() {
  const user = await requirePageUser();
  const { upcoming, history } = await getMyBookingGroups(user.id);

  return (
    <div className="space-y-10">
      <div className="space-y-1">
        <h1 className="text-3xl font-semibold tracking-tight">My bookings</h1>
        <p className="text-muted-foreground">
          Your upcoming sessions and past history.
        </p>
      </div>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Upcoming</h2>
        {upcoming.length === 0 ? (
          <div className="text-muted-foreground rounded-xl border border-dashed p-10 text-center text-sm">
            Nothing booked yet. Open a business page and pick a slot.
          </div>
        ) : (
          <div className="space-y-3">
            {upcoming.map((booking) => (
              <BookingRow key={booking.id} booking={booking} />
            ))}
          </div>
        )}
      </section>

      {history.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-lg font-semibold">History</h2>
          <div className="space-y-3">
            {history.map((booking) => (
              <BookingRow key={booking.id} booking={booking} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
