"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatMoney } from "@/lib/format";
import { apiErrorMessage } from "@/lib/forms";

export type ServiceItem = {
  id: string;
  name: string;
  durationMinutes: number;
  bufferMinutes: number;
  priceMinor: number;
  currency: string;
  isActive: boolean;
};

const JSON_HEADERS = { "Content-Type": "application/json" };

export function ServicesManager({
  businessId,
  initialServices,
}: {
  businessId: string;
  initialServices: ServiceItem[];
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const baseUrl = `/api/businesses/${businessId}/services`;

  async function handleAdd(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget; // grab it before any await
    const form = new FormData(formElement);
    setError(null);
    setSaving(true);

    try {
      const response = await fetch(baseUrl, {
        method: "POST",
        headers: JSON_HEADERS,
        body: JSON.stringify({
          name: String(form.get("name") ?? ""),
          durationMinutes: Number(form.get("duration")),
          bufferMinutes: Number(form.get("buffer") || 0),
          // The form takes rupees; the API takes paise.
          priceMinor: Math.round(Number(form.get("price")) * 100),
        }),
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        setError(apiErrorMessage(data));
        return;
      }

      formElement.reset();
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  async function setActive(service: ServiceItem, active: boolean) {
    setError(null);
    setBusyId(service.id);

    try {
      const response = await fetch(
        `${baseUrl}/${service.id}`,
        active
          ? {
              method: "PATCH",
              headers: JSON_HEADERS,
              body: JSON.stringify({ isActive: true }),
            }
          : { method: "DELETE" },
      );
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        setError(apiErrorMessage(data));
        return;
      }

      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Services</CardTitle>
        <CardDescription>
          Each service is one bookable unit, such as a court, a pitch or a
          chair.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-6">
        {error && (
          <p
            role="alert"
            className="text-destructive bg-destructive/10 rounded-md px-3 py-2 text-sm"
          >
            {error}
          </p>
        )}

        {initialServices.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            No services yet. Add your first one below.
          </p>
        ) : (
          <ul className="divide-y rounded-lg border">
            {initialServices.map((service) => (
              <li
                key={service.id}
                className="flex items-center justify-between gap-4 px-4 py-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p
                      className={
                        service.isActive
                          ? "truncate font-medium"
                          : "text-muted-foreground truncate font-medium"
                      }
                    >
                      {service.name}
                    </p>
                    {!service.isActive && (
                      <Badge variant="secondary">Archived</Badge>
                    )}
                  </div>
                  <p className="text-muted-foreground text-sm">
                    {service.durationMinutes} min
                    {service.bufferMinutes > 0 &&
                      ` + ${service.bufferMinutes} min buffer`}
                    {" · "}
                    {formatMoney(service.priceMinor, service.currency)}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={busyId === service.id}
                  onClick={() => setActive(service, !service.isActive)}
                >
                  {service.isActive ? "Archive" : "Restore"}
                </Button>
              </li>
            ))}
          </ul>
        )}

        <form
          onSubmit={handleAdd}
          className="space-y-4 rounded-lg border border-dashed p-4"
        >
          <p className="text-sm font-medium">Add a service</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="service-name">Name</Label>
              <Input
                id="service-name"
                name="name"
                placeholder="e.g. 5-a-side Pitch"
                required
                minLength={2}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="service-duration">Duration (minutes)</Label>
              <Input
                id="service-duration"
                name="duration"
                type="number"
                min={15}
                max={480}
                step={5}
                defaultValue={60}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="service-buffer">Buffer after (minutes)</Label>
              <Input
                id="service-buffer"
                name="buffer"
                type="number"
                min={0}
                max={120}
                step={5}
                defaultValue={0}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="service-price">Price (₹)</Label>
              <Input
                id="service-price"
                name="price"
                type="number"
                min={1}
                step="0.01"
                placeholder="1200"
                required
              />
            </div>
          </div>
          <Button type="submit" disabled={saving}>
            {saving ? "Adding..." : "Add service"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
