import { AuthForm } from "@/components/auth/auth-form";
import { safeRedirectPath } from "@/lib/safe-redirect";

export const metadata = { title: "Sign up | SlotSync" };

type Props = { searchParams: Promise<{ next?: string | string[] }> };

export default async function SignupPage({ searchParams }: Props) {
  const { next } = await searchParams;
  return <AuthForm mode="signup" redirectTo={safeRedirectPath(next)} />;
}
