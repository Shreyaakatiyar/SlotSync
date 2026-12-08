import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { requirePageUser } from "@/lib/auth/page-guards";
import { listBusinesses } from "@/services/business.service";

export default async function DashboardPage() {
  const user = await requirePageUser();

  if (user.role !== "OWNER") {
    return (
      <div className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">
          Hi, {user.name}
        </h1>
        <p className="text-muted-foreground">
          Your bookings will appear here once online booking opens.
        </p>
      </div>
    );
  }

  const businesses = await listBusinesses(user.id);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-3xl font-semibold tracking-tight">
            Your businesses
          </h1>
          <p className="text-muted-foreground">
            Manage services, opening hours and your public booking page.
          </p>
        </div>
        <Link href="/dashboard/businesses/new" className={buttonVariants()}>
          New business
        </Link>
      </div>

      {businesses.length === 0 ? (
        <div className="rounded-xl border border-dashed p-12 text-center">
          <h2 className="text-lg font-medium">No businesses yet</h2>
          <p className="text-muted-foreground mx-auto mt-1 max-w-sm text-sm">
            Create your first business to get a public booking page you can
            share.
          </p>
          <Link
            href="/dashboard/businesses/new"
            className={buttonVariants({ className: "mt-6" })}
          >
            Create a business
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {businesses.map((business) => (
            <Link
              key={business.id}
              href={`/dashboard/businesses/${business.id}`}
              className="group block"
            >
              <Card className="transition-shadow group-hover:shadow-md">
                <CardHeader>
                  <CardTitle>{business.name}</CardTitle>
                  <CardDescription>
                    /b/{business.slug} · {business._count.services}{" "}
                    {business._count.services === 1 ? "service" : "services"}
                  </CardDescription>
                </CardHeader>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
