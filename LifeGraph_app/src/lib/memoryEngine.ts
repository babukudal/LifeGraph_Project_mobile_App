export type MemoryTypeKey =
  | "achievement"
  | "memory"
  | "milestone"
  | "learning"
  | "experience"
  | "event"
  | "project";

export type MemoryTypeDefinition = {
  key: MemoryTypeKey;
  label: string;
  color: string;
  tagline: string;
  collectionIntro: string;
};

export const MEMORY_TYPES: MemoryTypeDefinition[] = [
  {
    key: "memory",
    label: "Memory",
    color: "#f472b6",
    tagline: "A feeling you never want to forget",
    collectionIntro:
      "The snapshots that live in your chest — people, places, and afternoons that still feel warm.",
  },
  {
    key: "milestone",
    label: "Milestone",
    color: "#22d3ee",
    tagline: "The day something shifted forever",
    collectionIntro:
      "Graduations, firsts, farewells — the turning points where your story bent toward who you are now.",
  },
  {
    key: "achievement",
    label: "Achievement",
    color: "#34d399",
    tagline: "Proof you did the hard thing",
    collectionIntro:
      "Awards, wins, and results you earned when nobody was watching you practice.",
  },
  {
    key: "project",
    label: "Project",
    color: "#fbbf24",
    tagline: "Something you built with your own hands",
    collectionIntro:
      "Creations you shipped, fixed, or finished — evidence that your ideas can leave the notebook.",
  },
  {
    key: "learning",
    label: "Learning",
    color: "#a78bfa",
    tagline: "Knowledge that changed what you believed was possible",
    collectionIntro:
      "Courses, certifications, and lessons that quietly rewired who you could become.",
  },
  {
    key: "experience",
    label: "Experience",
    color: "#fb7185",
    tagline: "Life you actually lived, not just planned",
    collectionIntro:
      "Internships, travel, and lived chapters that shaped how you see the world.",
  },
  {
    key: "event",
    label: "Event",
    color: "#4ade80",
    tagline: "A day that still makes you smile",
    collectionIntro:
      "Hackathons, competitions, gatherings — the days worth telling at a dinner table.",
  },
];

const typeByKey = Object.fromEntries(
  MEMORY_TYPES.map((type) => [type.key, type])
) as Record<MemoryTypeKey, MemoryTypeDefinition>;

export function normalizeMemoryType(value?: string | null): MemoryTypeKey {
  const raw = (value || "achievement").toLowerCase().trim();
  if (raw in typeByKey) return raw as MemoryTypeKey;
  return "achievement";
}

export function getMemoryTypeLabel(value?: string | null) {
  return typeByKey[normalizeMemoryType(value)].label;
}

export function getMemoryTypeColor(value?: string | null) {
  return typeByKey[normalizeMemoryType(value)].color;
}

export function getMemoryTypeDefinition(value?: string | null) {
  return typeByKey[normalizeMemoryType(value)];
}

export type MemoryRecordBase = {
  id: string;
  title: string;
  description?: string | null;
  date: string;
  proof_url?: string | null;
  life_stage?: string | null;
  memory_type?: string | null;
  is_featured?: boolean | null;
};

export type MemoryArchiveInsights<T extends MemoryRecordBase = MemoryRecordBase> = {
  totalMoments: number;
  proofBacked: number;
  activeCollections: number;
  latestMoment: T | null;
  featuredMoment: T | null;
};

export function analyzeMemoryArchive<T extends MemoryRecordBase>(
  records: T[]
): MemoryArchiveInsights<T> {
  const proofBacked = records.filter((item) => !!item.proof_url).length;
  const collections = new Set(
    records.map((item) => normalizeMemoryType(item.memory_type))
  );

  const sorted = [...records].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );

  const featuredMoment =
    sorted.find((item) => item.is_featured && item.proof_url) ||
    sorted.find((item) => item.is_featured) ||
    sorted.find((item) => item.proof_url) ||
    sorted[0] ||
    null;

  return {
    totalMoments: records.length,
    proofBacked,
    activeCollections: collections.size,
    latestMoment: sorted[0] || null,
    featuredMoment,
  };
}

export type MemoryCollection<T> = {
  key: MemoryTypeKey;
  label: string;
  color: string;
  tagline: string;
  collectionIntro: string;
  items: T[];
  proofCount: number;
};

export function groupRecordsIntoCollections<T extends MemoryRecordBase>(
  records: T[]
): MemoryCollection<T>[] {
  const buckets = new Map<MemoryTypeKey, T[]>();

  records.forEach((record) => {
    const key = normalizeMemoryType(record.memory_type);
    const existing = buckets.get(key) || [];
    existing.push(record);
    buckets.set(key, existing);
  });

  return MEMORY_TYPES.filter((type) => buckets.has(type.key)).map((type) => {
    const items = [...(buckets.get(type.key) || [])].sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );

    return {
      key: type.key,
      label: type.label,
      color: type.color,
      tagline: type.tagline,
      collectionIntro: type.collectionIntro,
      items,
      proofCount: items.filter((item) => !!item.proof_url).length,
    };
  });
}
