import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col items-center justify-center gap-6 px-6 text-center">
      <span className="text-muted-foreground rounded-full border px-3 py-1 text-xs font-medium">
        Booking made simple
      </span>
      <h1 className="text-4xl font-semibold tracking-tight sm:text-6xl">
        Fill your calendar, not your inbox.
      </h1>
      <p className="text-muted-foreground max-w-xl text-lg">
        SlotSync gives turfs, salons and studios their own booking page, with
        live availability and online payments.
      </p>
      <div className="flex gap-3">
        <Link href="/signup" className={buttonVariants({ size: "lg" })}>
          Get started
        </Link>
        <Link
          href="/login"
          className={buttonVariants({ size: "lg", variant: "outline" })}
        >
          Log in
        </Link>
      </div>
    </main>
  );
}
