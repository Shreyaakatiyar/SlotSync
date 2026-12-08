// Turns a list of validation issues into { fieldName: "first message" }.
export function issuesToFieldErrors(
  issues: { path: PropertyKey[]; message: string }[],
) {
  const errors: Record<string, string> = {};
  for (const issue of issues) {
    const key = String(issue.path[0] ?? "form");
    if (!errors[key]) errors[key] = issue.message;
  }
  return errors;
}

export function apiErrorMessage(
  data: unknown,
  fallback = "Something went wrong. Please try again.",
) {
  if (typeof data === "object" && data !== null) {
    const body = data as { error?: string; issues?: { message: string }[] };
    if (body.issues?.length) return body.issues[0].message;
    if (body.error) return body.error;
  }
  return fallback;
}
