export function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: string }).code === "P2002"
  );
}

export function isExclusionViolation(error: unknown): boolean {
  let current: unknown = error;

  for (let depth = 0; depth < 5 && current; depth++) {
    const text = current instanceof Error ? current.message : String(current);
    if (text.includes("booking_no_overlap") || text.includes("23P01"))
      return true;
    current =
      current instanceof Error
        ? (current as { cause?: unknown }).cause
        : undefined;
  }

  return false;
}
