import { redirect } from "next/navigation";
import { LogoutButton } from "@/components/auth/logout-button";
import { getCurrentUser } from "@/lib/auth/current-user";

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <main className="mx-auto max-w-3xl space-y-6 px-6 py-16">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-muted-foreground text-sm">
            Signed in as {user.role.toLowerCase()}
          </p>
          <h1 className="text-3xl font-semibold tracking-tight">
            Hi, {user.name}
          </h1>
        </div>
        <LogoutButton />
      </div>
      <p className="text-muted-foreground">
        Your dashboard is on its way. In the next phase we add businesses and
        services.
      </p>
    </main>
  );
}
