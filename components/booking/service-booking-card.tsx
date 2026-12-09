"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { addDays, formatDayChip, formatLongDate, todayIn } from "@/lib/dates";
import { formatMoney } from "@/lib/format";
import { apiErrorMessage } from "@/lib/forms";
import { cn } from "@/lib/utils";

type Slot = {
  startsAt: string;
  endsAt: string;
  label: string;
  available: boolean;
};
type Status = "idle" | "loading" | "ready" | "error";

type Props = {
  slug: string;
  timezone: string;
  service: {
    id: string;
    name: string;
    description: string | null;
    durationMinutes: number;
    priceMinor: number;
    currency: string;
  };
};

const DAYS_SHOWN = 14;

export function ServiceBookingCard({ slug, timezone, service }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [days, setDays] = useState<string[]>([]);
  const [selectedDate, setSelectedDate] = useState("");
  const [slots, setSlots] = useState<Slot[]>([]);
  const [status, setStatus] = useState<Status>("idle");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selected, setSelected] = useState<Slot | null>(null);
  const [booking, setBooking] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState<{
    label: string;
    date: string;
  } | null>(null);

  const latestRequest = useRef(0);

  async function loadSlots(date: string) {
    const requestId = ++latestRequest.current;
    setSelectedDate(date);
    setSelected(null);
    setStatus("loading");
    setLoadError(null);

    try {
      const response = await fetch(
        `/api/public/businesses/${slug}/availability?serviceId=${service.id}&date=${date}`,
      );
      const data = await response.json().catch(() => ({}));
      if (requestId !== latestRequest.current) return;

      if (!response.ok) {
        setStatus("error");
        setLoadError(apiErrorMessage(data));
        return;
      }

      setSlots(data.slots);
      setStatus("ready");
    } catch {
      if (requestId !== latestRequest.current) return;
      setStatus("error");
      setLoadError("Network error. Check your connection and try again.");
    }
  }

  function togglePanel() {
    if (open) {
      setOpen(false);
      return;
    }

    setOpen(true);
    if (days.length === 0) {
      const today = todayIn(timezone);
      setDays(
        Array.from({ length: DAYS_SHOWN }, (_, index) => addDays(today, index)),
      );
      loadSlots(today);
    }
  }

  function pickDate(date: string) {
    setBookingError(null);
    setConfirmed(null);
    loadSlots(date);
  }

  async function confirmBooking() {
    if (!selected) return;
    setBooking(true);
    setBookingError(null);

    try {
      const response = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceId: service.id,
          startsAt: selected.startsAt,
        }),
      });

      if (response.status === 401) {
        router.push(`/login?next=${encodeURIComponent(`/b/${slug}`)}`);
        return;
      }

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        setBookingError(apiErrorMessage(data));
        await loadSlots(selectedDate);
        return;
      }

      setConfirmed({ label: selected.label, date: selectedDate });
      await loadSlots(selectedDate);
    } catch {
      setBookingError("Network error. Please try again.");
    } finally {
      setBooking(false);
    }
  }

  const fullyBooked =
    status === "ready" &&
    slots.length > 0 &&
    slots.every((slot) => !slot.available);

  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between gap-4">
        <div className="space-y-1">
          <CardTitle>{service.name}</CardTitle>
          <CardDescription>
            {service.durationMinutes} min ·{" "}
            {formatMoney(service.priceMinor, service.currency)}
          </CardDescription>
          {service.description && (
            <p className="text-muted-foreground pt-1 text-sm">
              {service.description}
            </p>
          )}
        </div>
        <Button
          variant={open ? "outline" : "default"}
          onClick={togglePanel}
          aria-expanded={open}
        >
          {open ? "Close" : "Book"}
        </Button>
      </CardHeader>

      {open && (
        <CardContent className="space-y-5">
          {confirmed && (
            <div
              role="status"
              className="border-primary/30 bg-primary/5 space-y-2 rounded-lg border p-4"
            >
              <p className="font-medium">
                You are booked: {formatLongDate(confirmed.date)} at{" "}
                {confirmed.label}
              </p>
              <div className="flex flex-wrap gap-3 text-sm">
                <Link
                  href="/dashboard/bookings"
                  className="text-primary font-medium underline-offset-4 hover:underline"
                >
                  View my bookings
                </Link>
                <button
                  type="button"
                  className="text-muted-foreground hover:text-foreground"
                  onClick={() => setConfirmed(null)}
                >
                  Book another time
                </button>
              </div>
            </div>
          )}

          <div className="space-y-2">
            <p className="text-muted-foreground text-xs">
              Times shown in {timezone}
            </p>
            <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-2">
              {days.map((day) => {
                const chip = formatDayChip(day);
                const active = day === selectedDate;
                return (
                  <button
                    key={day}
                    type="button"
                    aria-pressed={active}
                    onClick={() => pickDate(day)}
                    className={cn(
                      "flex w-14 shrink-0 flex-col items-center rounded-lg border px-2 py-2 text-xs transition-colors",
                      active
                        ? "border-primary bg-primary text-primary-foreground"
                        : "hover:bg-muted",
                    )}
                  >
                    <span className="opacity-80">{chip.weekday}</span>
                    <span className="text-base font-semibold">{chip.day}</span>
                    <span className="opacity-80">{chip.month}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {status === "loading" && (
            <div
              className="grid grid-cols-3 gap-2 sm:grid-cols-4"
              aria-label="Loading slots"
            >
              {Array.from({ length: 8 }, (_, index) => (
                <div
                  key={index}
                  className="bg-muted h-8 animate-pulse rounded-md"
                />
              ))}
            </div>
          )}

          {status === "error" && (
            <div className="space-y-2">
              <p role="alert" className="text-destructive text-sm">
                {loadError}
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => loadSlots(selectedDate)}
              >
                Try again
              </Button>
            </div>
          )}

          {status === "ready" && slots.length === 0 && (
            <p className="text-muted-foreground text-sm">
              No slots on this day. Try another date.
            </p>
          )}

          {fullyBooked && (
            <p className="text-muted-foreground text-sm">
              Fully booked on this day.
            </p>
          )}

          {status === "ready" && slots.length > 0 && (
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {slots.map((slot) => {
                const isSelected = selected?.startsAt === slot.startsAt;
                return (
                  <Button
                    key={slot.startsAt}
                    variant={isSelected ? "default" : "outline"}
                    size="sm"
                    disabled={!slot.available}
                    aria-pressed={isSelected}
                    className={cn(!slot.available && "line-through")}
                    onClick={() => {
                      setSelected(slot);
                      setBookingError(null);
                      setConfirmed(null);
                    }}
                  >
                    {slot.label}
                  </Button>
                );
              })}
            </div>
          )}

          {selected && (
            <div className="bg-muted/50 flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4">
              <div>
                <p className="text-sm font-medium">
                  {formatLongDate(selectedDate)} · {selected.label}
                </p>
                <p className="text-muted-foreground text-sm">
                  {service.durationMinutes} min ·{" "}
                  {formatMoney(service.priceMinor, service.currency)}
                </p>
              </div>
              <Button onClick={confirmBooking} disabled={booking}>
                {booking ? "Booking..." : "Confirm booking"}
              </Button>
            </div>
          )}

          {bookingError && (
            <p
              role="alert"
              className="text-destructive bg-destructive/10 rounded-md px-3 py-2 text-sm"
            >
              {bookingError}
            </p>
          )}
        </CardContent>
      )}
    </Card>
  );
}
