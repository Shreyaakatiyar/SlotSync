"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  DAY_NAMES,
  DISPLAY_DAY_ORDER,
  minutesToTime,
  timeToMinutes,
} from "@/lib/format";
import { apiErrorMessage } from "@/lib/forms";

export type HoursItem = {
  dayOfWeek: number;
  startMinute: number;
  endMinute: number;
};

type DayState = { open: boolean; start: string; end: string };

// This editor supports one opening window per day. The API allows several,
// so a split shift (lunch break) is a natural future upgrade.
function buildInitial(hours: HoursItem[]): DayState[] {
  return Array.from({ length: 7 }, (_, day) => {
    const first = hours.find((item) => item.dayOfWeek === day);
    return first
      ? {
          open: true,
          start: minutesToTime(first.startMinute),
          end: minutesToTime(first.endMinute),
        }
      : { open: false, start: "09:00", end: "18:00" };
  });
}

export function HoursEditor({
  businessId,
  initialHours,
}: {
  businessId: string;
  initialHours: HoursItem[];
}) {
  const router = useRouter();
  const [days, setDays] = useState<DayState[]>(() =>
    buildInitial(initialHours),
  );
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  function updateDay(day: number, patch: Partial<DayState>) {
    setSaved(false);
    setDays((previous) =>
      previous.map((state, index) =>
        index === day ? { ...state, ...patch } : state,
      ),
    );
  }

  function copyMondayToAll() {
    setSaved(false);
    setDays((previous) => previous.map(() => ({ ...previous[1] })));
  }

  async function save() {
    setError(null);
    setSaved(false);

    const hours = days.flatMap((state, dayOfWeek) =>
      state.open
        ? [
            {
              dayOfWeek,
              startMinute: timeToMinutes(state.start),
              endMinute: timeToMinutes(state.end),
            },
          ]
        : [],
    );

    const invalid = hours.some(
      (item) =>
        Number.isNaN(item.startMinute) ||
        Number.isNaN(item.endMinute) ||
        item.startMinute >= item.endMinute,
    );
    if (invalid) {
      setError("On every open day, closing time must be after opening time.");
      return;
    }

    setSaving(true);
    try {
      const response = await fetch(
        `/api/businesses/${businessId}/working-hours`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ hours }),
        },
      );
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        setError(apiErrorMessage(data));
        return;
      }

      setSaved(true);
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Opening hours</CardTitle>
        <CardDescription>
          Customers can only book slots inside these hours.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {error && (
          <p
            role="alert"
            className="text-destructive bg-destructive/10 rounded-md px-3 py-2 text-sm"
          >
            {error}
          </p>
        )}

        <ul className="divide-y rounded-lg border">
          {DISPLAY_DAY_ORDER.map((day) => {
            const state = days[day];
            return (
              <li
                key={day}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
              >
                <label className="flex w-36 items-center gap-3 text-sm font-medium">
                  <input
                    type="checkbox"
                    checked={state.open}
                    onChange={(event) =>
                      updateDay(day, { open: event.target.checked })
                    }
                    className="accent-primary size-4"
                  />
                  {DAY_NAMES[day]}
                </label>

                {state.open ? (
                  <div className="flex items-center gap-2">
                    <Input
                      type="time"
                      value={state.start}
                      onChange={(event) =>
                        updateDay(day, { start: event.target.value })
                      }
                      aria-label={`${DAY_NAMES[day]} opening time`}
                      className="w-32"
                    />
                    <span className="text-muted-foreground text-sm">to</span>
                    <Input
                      type="time"
                      value={state.end}
                      onChange={(event) =>
                        updateDay(day, { end: event.target.value })
                      }
                      aria-label={`${DAY_NAMES[day]} closing time`}
                      className="w-32"
                    />
                  </div>
                ) : (
                  <span className="text-muted-foreground text-sm">Closed</span>
                )}
              </li>
            );
          })}
        </ul>

        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={save} disabled={saving}>
            {saving ? "Saving..." : "Save hours"}
          </Button>
          <Button variant="outline" onClick={copyMondayToAll} type="button">
            Copy Monday to all days
          </Button>
          {saved && <span className="text-primary text-sm">Saved</span>}
        </div>
      </CardContent>
    </Card>
  );
}
