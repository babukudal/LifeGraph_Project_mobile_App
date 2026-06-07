/** Minimal class-name joiner for NativeWind className strings. */
export function cn(...values: (string | false | null | undefined)[]): string {
  return values.filter(Boolean).join(" ");
}
