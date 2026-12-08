import { notFound } from "next/navigation";
import { cache } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ApiError } from "@/lib/api/errors";
import {
  DAY_NAMES,
  DISPLAY_DAY_ORDER,
  formatMoney,
  formatTimeLabel,
} from "@/lib/format";
import { getPublicBusiness } from "@/services/business.service";

type Props = { params: Promise<{ slug: string }> };

const loadBusiness = cache(async (slug: string) => {
  try {
    return await getPublicBusiness(slug);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
});

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const business = await loadBusiness(slug);
  return {
    title: business ? `${business.name} | SlotSync` : "Not found | SlotSync",
    description: business?.description ?? undefined,
  };
}

export default async function PublicBusinessPage({ params }: Props) {
  const { slug } = await params;
  const business = await loadBusiness(slug);
  if (!business) notFound();

  const hoursByDay = DISPLAY_DAY_ORDER.map((day) => ({
    day,
    intervals: business.workingHours.filter((item) => item.dayOfWeek === day),
  }));

  return (
    <div className="min-h-screen">
      <section className="border-b">
        <div className="mx-auto max-w-4xl space-y-3 px-6 py-14">
          <p className="text-primary text-sm font-medium">Book online</p>
          <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
            {business.name}
          </h1>
          {business.description && (
            <p className="text-muted-foreground max-w-2xl text-lg">
              {business.description}
            </p>
          )}
        </div>
      </section>

      <div className="mx-auto grid max-w-4xl gap-6 px-6 py-10 lg:grid-cols-[1fr_18rem]">
        <section className="space-y-4">
          <h2 className="text-xl font-semibold tracking-tight">Services</h2>
          {business.services.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              This business has not added any services yet.
            </p>
          ) : (
            business.services.map((service) => (
              <Card key={service.id}>
                <CardHeader className="flex-row items-start justify-between gap-4">
                  <div className="space-y-1">
                    <CardTitle>{service.name}</CardTitle>
                    <CardDescription>
                      {service.durationMinutes} min ·{" "}
                      {formatMoney(service.priceMinor, service.currency)}
                    </CardDescription>
                  </div>
                  <Button disabled>Book (soon)</Button>
                </CardHeader>
              </Card>
            ))
          )}
        </section>

        <aside>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Opening hours</CardTitle>
              <CardDescription>{business.timezone}</CardDescription>
            </CardHeader>
            <CardContent>
              <dl className="space-y-2 text-sm">
                {hoursByDay.map(({ day, intervals }) => (
                  <div key={day} className="flex justify-between gap-4">
                    <dt className="font-medium">
                      {DAY_NAMES[day].slice(0, 3)}
                    </dt>
                    <dd className="text-muted-foreground text-right">
                      {intervals.length === 0
                        ? "Closed"
                        : intervals
                            .map(
                              (item) =>
                                `${formatTimeLabel(item.startMinute)} – ${formatTimeLabel(item.endMinute)}`,
                            )
                            .join(", ")}
                    </dd>
                  </div>
                ))}
              </dl>
            </CardContent>
          </Card>
        </aside>
      </div>

      <footer className="text-muted-foreground border-t py-6 text-center text-sm">
        Powered by SlotSync
      </footer>
    </div>
  );
}
