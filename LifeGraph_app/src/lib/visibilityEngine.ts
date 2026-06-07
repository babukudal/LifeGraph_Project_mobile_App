export const RECORD_VISIBILITY = {
  PRIVATE: "private",
  UNLISTED: "unlisted",
  PUBLIC: "public",
} as const;

export type RecordVisibility =
  (typeof RECORD_VISIBILITY)[keyof typeof RECORD_VISIBILITY];

/** Shown on `/u/username` — link sharing, not community discovery */
export const PORTFOLIO_VISIBILITY_VALUES = ["public", "unlisted"] as const;

export function isPortfolioVisible(
  visibility: string | null | undefined
): boolean {
  return (
    visibility === RECORD_VISIBILITY.PUBLIC ||
    visibility === RECORD_VISIBILITY.UNLISTED
  );
}

/** Shown in Community feed, Explore rankings, following discovery */
export function isCommunityVisible(
  visibility: string | null | undefined
): boolean {
  return visibility === RECORD_VISIBILITY.PUBLIC;
}

export function getVisibilityLabel(visibility: string | null | undefined) {
  switch (visibility) {
    case RECORD_VISIBILITY.PUBLIC:
      return "Public";
    case RECORD_VISIBILITY.UNLISTED:
      return "Link only";
    case RECORD_VISIBILITY.PRIVATE:
    default:
      return "Private";
  }
}

export function getVisibilityDescription(visibility: string | null | undefined) {
  switch (visibility) {
    case RECORD_VISIBILITY.PUBLIC:
      return "On your portfolio link and in Community / Explore.";
    case RECORD_VISIBILITY.UNLISTED:
      return "On your portfolio link only — hidden from feed and Explore.";
    case RECORD_VISIBILITY.PRIVATE:
    default:
      return "Only you can see this record when logged in.";
  }
}
