/**
 * Public client configuration for the LifeGraph mobile app.
 * Only EXPO_PUBLIC_* values are available at runtime (bundled into the app).
 */

export const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? "";

/** Storage provider used by the deployed web backend. "r2" => media via API. */
export const STORAGE_PROVIDER =
  process.env.EXPO_PUBLIC_STORAGE_PROVIDER ?? "supabase";

/** Base URL of the deployed Next.js web app that serves /api/ai/* and /api/media/*. */
export const API_BASE_URL = (process.env.EXPO_PUBLIC_API_BASE_URL ?? "").replace(
  /\/$/,
  ""
);

/** Email confirmation + OAuth return URL (web app route). */
export function getAuthCallbackUrl(redirectPath = "/dashboard") {
  if (!API_BASE_URL) return undefined;
  const base = `${API_BASE_URL}/auth/callback`;
  if (redirectPath === "/dashboard") return base;
  return `${base}?redirect=${encodeURIComponent(redirectPath)}`;
}

export function isR2Storage() {
  return STORAGE_PROVIDER === "r2";
}

/** Whether AI + R2-backed media features can work (requires a deployed backend). */
export function hasApiBackend() {
  return API_BASE_URL.length > 0;
}

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.warn(
    "[LifeGraph] Missing EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_ANON_KEY. " +
      "Copy .env.example to .env and fill in your Supabase project keys."
  );
}
