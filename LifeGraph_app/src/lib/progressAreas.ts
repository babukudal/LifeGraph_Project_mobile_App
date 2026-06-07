export type ProgressAreaKey =
  | "general"
  | "technical"
  | "leadership"
  | "communication"
  | "creativity"
  | "fitness"
  | "education"
  | "career"
  | "social_work";

export type ProgressAreaDefinition = {
  key: ProgressAreaKey;
  label: string;
  tagline: string;
};

/** Thematic tags for the form — no overlap with Life Stage chapters. */
export const PROGRESS_AREA_OPTIONS: ProgressAreaDefinition[] = [
  {
    key: "general",
    label: "Everyday Wins",
    tagline: "Small steps that still deserve a place in your story",
  },
  {
    key: "technical",
    label: "Technical Craft",
    tagline:
      "Skills you earned through repetition, failure, and finally getting it right",
  },
  {
    key: "leadership",
    label: "Leadership",
    tagline: "The moments others looked to you — and you didn't look away",
  },
  {
    key: "communication",
    label: "Communication",
    tagline: "Words that opened a door, healed something, or made someone feel seen",
  },
  {
    key: "creativity",
    label: "Creativity",
    tagline: "What you made when logic alone wasn't enough",
  },
  {
    key: "fitness",
    label: "Fitness",
    tagline: "The body and discipline you built one hard day at a time",
  },
  {
    key: "education",
    label: "Academic Journey",
    tagline:
      "Every exam survived, certificate earned, and lesson that proved you kept going",
  },
];

/** Retired from the form; still supported for older records. */
const LEGACY_PROGRESS_AREAS: ProgressAreaDefinition[] = [
  { key: "career", label: "Career", tagline: "Use Life Stage -> Career instead" },
  {
    key: "social_work",
    label: "Social Work",
    tagline: "Use Life Stage -> Social Work instead",
  },
];

export const PROGRESS_AREAS = [...PROGRESS_AREA_OPTIONS, ...LEGACY_PROGRESS_AREAS];

const areaByKey = Object.fromEntries(
  PROGRESS_AREAS.map((area) => [area.key, area])
) as Record<ProgressAreaKey, ProgressAreaDefinition>;

export function normalizeProgressArea(value?: string | null): ProgressAreaKey {
  const raw = (value || "general").toLowerCase().trim();
  if (raw in areaByKey) return raw as ProgressAreaKey;
  return "general";
}

export function getProgressAreaLabel(value?: string | null) {
  return areaByKey[normalizeProgressArea(value)].label;
}

export function getProgressAreaTagline(value?: string | null) {
  return areaByKey[normalizeProgressArea(value)].tagline;
}
