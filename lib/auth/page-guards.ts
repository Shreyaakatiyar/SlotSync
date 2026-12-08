import { redirect } from "next/navigation";
import { getCurrentUser } from "./current-user";

export async function requirePageUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requirePageOwner() {
  const user = await requirePageUser();
  if (user.role !== "OWNER") redirect("/dashboard");
  return user;
}
