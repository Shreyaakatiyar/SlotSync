import Link from "next/link";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-8 px-4 py-12">
      <Link href="/" className="text-xl font-semibold tracking-tight">
        SlotSync
      </Link>
      <div className="w-full max-w-md">{children}</div>
    </div>
  );
}
