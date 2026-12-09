import { AuthForm } from "@/components/auth/auth-form";
import { safeRedirectPath } from "@/lib/safe-redirect";

export const metadata = { title: "Log in | SlotSync" };

type Props = { searchParams: Promise<{ next?: string | string[] }> };

export default async function LoginPage({ searchParams }: Props) {
  const { next } = await searchParams;
  return <AuthForm mode="login" redirectTo={safeRedirectPath(next)} />;
}
