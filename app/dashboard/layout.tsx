import Link from "next/link";
import { LogoutButton } from "@/components/auth/logout-button";
import { requirePageUser } from "@/lib/auth/page-guards";

const navLink =
  "text-muted-foreground hover:text-foreground rounded-md px-3 py-1.5 text-sm font-medium transition-colors";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requirePageUser();

  return (
    <div className="min-h-screen">
      <header className="border-b">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-6">
          <div className="flex items-center gap-6">
            <Link
              href="/dashboard"
              className="text-lg font-semibold tracking-tight"
            >
              SlotSync
            </Link>
            <nav className="flex items-center gap-1">
              {user.role === "OWNER" && (
                <Link href="/dashboard" className={navLink}>
                  Businesses
                </Link>
              )}
              <Link href="/dashboard/bookings" className={navLink}>
                My bookings
              </Link>
            </nav>
          </div>
          <div className="flex items-center gap-4">
            <div className="hidden text-right sm:block">
              <p className="text-sm leading-none font-medium">{user.name}</p>
              <p className="text-muted-foreground mt-1 text-xs capitalize">
                {user.role.toLowerCase()}
              </p>
            </div>
            <LogoutButton />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-6 py-10">{children}</main>
    </div>
  );
}
