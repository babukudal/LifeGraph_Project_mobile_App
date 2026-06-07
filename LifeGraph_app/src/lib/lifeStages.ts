export type LifeStageKey =
  | "childhood"
  | "school"
  | "diploma"
  | "engineering"
  | "career"
  | "startup"
  | "personal_growth"
  | "social_work";

export type LifeStageDefinition = {
  key: LifeStageKey;
  label: string;
  color: string;
  tagline: string;
  chapterIntro: string;
};

/** Narrative order — how LifeGraph tells your story from origin to today. */
export const LIFE_STAGES: LifeStageDefinition[] = [
  {
    key: "childhood",
    label: "Childhood",
    color: "#f472b6",
    tagline: "The first pages of your story",
    chapterIntro:
      "Before the world had expectations — small wins, family moments, and the child you still carry inside.",
  },
  {
    key: "school",
    label: "School Life",
    color: "#34d399",
    tagline: "Where you learned to believe in yourself",
    chapterIntro:
      "Exam halls and friendships, report cards and certificates — the school years that shaped who you became.",
  },
  {
    key: "diploma",
    label: "Diploma",
    color: "#a78bfa",
    tagline: "When learning became your ladder",
    chapterIntro:
      "The certifications and foundations that said: you are ready for what comes next.",
  },
  {
    key: "engineering",
    label: "Engineering",
    color: "#818cf8",
    tagline: "Where ideas met late nights",
    chapterIntro:
      "Labs, projects, and sleepless builds — proof that you can turn theory into something real.",
  },
  {
    key: "career",
    label: "Career",
    color: "#22d3ee",
    tagline: "Showing up when it counted",
    chapterIntro:
      "Roles you grew into, work you stood behind, and the professional chapters that tell your story.",
  },
  {
    key: "startup",
    label: "Startup",
    color: "#fbbf24",
    tagline: "Betting on yourself before anyone else did",
    chapterIntro:
      "Launches, risks, and brave first steps — the moments you chose to build instead of wait.",
  },
  {
    key: "personal_growth",
    label: "Personal Growth",
    color: "#c084fc",
    tagline: "The quiet work nobody posts about",
    chapterIntro:
      "Habits, healing, mindset shifts — the inner journey behind every public win.",
  },
  {
    key: "social_work",
    label: "Social Work",
    color: "#4ade80",
    tagline: "Growth that reached someone else",
    chapterIntro:
      "Volunteering, community, and the days your progress helped another person breathe easier.",
  },
];

const STAGE_ALIASES: Record<string, LifeStageKey> = {
  college: "engineering",
  public_work: "social_work",
};

const stageByKey = Object.fromEntries(
  LIFE_STAGES.map((stage) => [stage.key, stage])
) as Record<LifeStageKey, LifeStageDefinition>;

export function normalizeLifeStage(value?: string | null): LifeStageKey {
  const raw = (value || "career").toLowerCase().trim();
  const aliased = STAGE_ALIASES[raw] || raw;
  if (aliased in stageByKey) return aliased as LifeStageKey;
  return "career";
}

export function getLifeStageLabel(value?: string | null) {
  return stageByKey[normalizeLifeStage(value)].label;
}

export function getLifeStageColor(value?: string | null) {
  return stageByKey[normalizeLifeStage(value)].color;
}

export function getLifeStageDefinition(value?: string | null) {
  return stageByKey[normalizeLifeStage(value)];
}

export function getChapterStory(value?: string | null) {
  const stage = getLifeStageDefinition(value);
  return { tagline: stage.tagline, intro: stage.chapterIntro };
}

export function sortLifeStageKeys(keys: string[]) {
  const order = LIFE_STAGES.map((stage) => stage.key);
  return [...keys].sort(
    (a, b) =>
      order.indexOf(normalizeLifeStage(a)) - order.indexOf(normalizeLifeStage(b))
  );
}

export type ChapterYearGroup<T> = { year: string; items: T[] };

export type JourneyChapter<T> = {
  key: LifeStageKey;
  label: string;
  color: string;
  tagline: string;
  chapterIntro: string;
  items: T[];
  years: ChapterYearGroup<T>[];
  proofCount: number;
  yearSpan: string | null;
};

export function groupRecordsIntoChapters<
  T extends {
    life_stage?: string | null;
    date: string;
    proof_url?: string | null;
  },
>(records: T[]): JourneyChapter<T>[] {
  const buckets = new Map<LifeStageKey, T[]>();

  records.forEach((record) => {
    const key = normalizeLifeStage(record.life_stage);
    const existing = buckets.get(key) || [];
    existing.push(record);
    buckets.set(key, existing);
  });

  return LIFE_STAGES.filter((stage) => buckets.has(stage.key)).map((stage) => {
    const items = [...(buckets.get(stage.key) || [])].sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );

    const yearMap = new Map<string, T[]>();
    items.forEach((item) => {
      const year = new Date(item.date).getFullYear().toString();
      const yearItems = yearMap.get(year) || [];
      yearItems.push(item);
      yearMap.set(year, yearItems);
    });

    const years = [...yearMap.entries()]
      .sort(([a], [b]) => Number(b) - Number(a))
      .map(([year, yearItems]) => ({
        year,
        items: yearItems.sort(
          (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
        ),
      }));

    const yearNumbers = years.map((group) => Number(group.year));
    const yearSpan =
      yearNumbers.length === 0
        ? null
        : yearNumbers.length === 1
          ? `${yearNumbers[0]}`
          : `${Math.min(...yearNumbers)} - ${Math.max(...yearNumbers)}`;

    return {
      key: stage.key,
      label: stage.label,
      color: stage.color,
      tagline: stage.tagline,
      chapterIntro: stage.chapterIntro,
      items,
      years,
      proofCount: items.filter((item) => !!item.proof_url).length,
      yearSpan,
    };
  });
}
