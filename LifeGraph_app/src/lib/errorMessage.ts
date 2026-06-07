export function getErrorMessage(error: unknown, fallback = "Something went wrong.") {
  if (error instanceof Error) return error.message;
  if (typeof error === "string") return error;
  if (error && typeof error === "object" && "message" in error) {
    const message = (error as { message: unknown }).message;
    if (typeof message === "string") return message;
  }
  return fallback;
}

/** User-friendly Supabase / auth errors — ported from the web app. */
export function formatSupabaseError(message: string): string {
  const lower = message.toLowerCase();

  if (
    lower.includes("exceed_egress_quota") ||
    (lower.includes("egress") && lower.includes("quota"))
  ) {
    return "LifeGraph's database is temporarily over its data limit. Please try again in a little while.";
  }
  if (lower.includes("restricted") && lower.includes("violations")) {
    return "The database service is temporarily restricted. Please try again later.";
  }
  if (lower.includes("failed to fetch") || lower.includes("network")) {
    return "Could not reach the server. Check your internet connection and try again.";
  }
  if (
    lower.includes("fk_user") ||
    (lower.includes("foreign key") && lower.includes("user"))
  ) {
    return "Your profile wasn't fully set up. Log out and log back in, then try again.";
  }
  return message;
}
