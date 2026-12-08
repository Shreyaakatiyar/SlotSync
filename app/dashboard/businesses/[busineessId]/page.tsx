import Link from "next/link";
import { notFound } from "next/navigation";
import { HoursEditor } from "@/components/business/hours-editor";
import { ServicesManager } from "@/components/business/services-manager";
import { buttonVariants } from "@/components/ui/button";
import { ApiError } from "@/lib/api/errors";
import { requirePageOwner } from "@/lib/auth/page-guards";
import { getOwnedBusiness } from "@/services/business.service";
import { listServices } from "@/services/catalog.service";
import { getWorkingHours } from "@/services/schedule.service";

type Props = { params: Promise<{ businessId: string }> };

export default async function ManageBusinessPage({ params }: Props) {
  const user = await requirePageOwner();
  const { businessId } = await params;

  // Someone else's business (or a made-up id) both end up as a 404 page.
  const business = await getOwnedBusiness(businessId, user.id).catch(
    (error) => {
      if (error instanceof ApiError && error.status === 404) notFound();
      throw error;
    },
  );

  const [services, hours] = await Promise.all([
    listServices(businessId, user.id),
    getWorkingHours(businessId, user.id),
  ]);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <Link
            href="/dashboard"
            className="text-muted-foreground hover:text-foreground text-sm"
          >
            ← All businesses
          </Link>
          <h1 className="text-3xl font-semibold tracking-tight">
            {business.name}
          </h1>
          <p className="text-muted-foreground text-sm">
            Public page: /b/{business.slug}
          </p>
        </div>
        <Link
          href={`/b/${business.slug}`}
          target="_blank"
          className={buttonVariants({ variant: "outline" })}
        >
          View public page
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <ServicesManager
          businessId={business.id}
          initialServices={services.map((service) => ({
            id: service.id,
            name: service.name,
            durationMinutes: service.durationMinutes,
            bufferMinutes: service.bufferMinutes,
            priceMinor: service.priceMinor,
            currency: service.currency,
            isActive: service.isActive,
          }))}
        />
        <HoursEditor
          businessId={business.id}
          initialHours={hours.map((item) => ({
            dayOfWeek: item.dayOfWeek,
            startMinute: item.startMinute,
            endMinute: item.endMinute,
          }))}
        />
      </div>
    </div>
  );
}
