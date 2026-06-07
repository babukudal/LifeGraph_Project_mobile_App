import { getLifeStageLabel } from "@/lib/lifeStages";
import { getMemoryTypeLabel, normalizeMemoryType } from "@/lib/memoryEngine";

export type FeedRecordBase = {
  id: string;
  title: string;
  type?: string | null;
  description?: string | null;
  date: string;
  proof_url?: string | null;
  proof_visibility?: string | null;
  life_stage?: string | null;
  memory_type?: string | null;
  user_id: string;
  profiles?: { full_name?: string | null; username?: string | null } | null;
};

const EMOTIONAL_ACTIONS: Record<string, string> = {
  memory: "preserved a memory",
  milestone: "reached a milestone",
  achievement: "shared an achievement",
  project: "shipped a project",
  learning: "documented a learning moment",
  experience: "lived an experience worth keeping",
  event: "marked an event in their journey",
};

export function getCreatorName(record: FeedRecordBase) {
  return (
    record.profiles?.full_name ||
    record.profiles?.username ||
    "A LifeGraph creator"
  );
}

export function getEmotionalFeedAction(record: FeedRecordBase) {
  const name = getCreatorName(record);
  const memoryType = normalizeMemoryType(record.memory_type);
  const action =
    EMOTIONAL_ACTIONS[memoryType] || "added a moment to their life story";
  const stage = getLifeStageLabel(record.life_stage);
  return `${name} ${action} during ${stage}`;
}

export type CommunityFeedInsights<T extends FeedRecordBase = FeedRecordBase> = {
  totalMoments: number;
  proofBacked: number;
  creatorCount: number;
  milestoneCount: number;
  highlightMoments: T[];
};

export function analyzeCommunityFeed<T extends FeedRecordBase>(
  records: T[]
): CommunityFeedInsights<T> {
  return {
    totalMoments: records.length,
    proofBacked: records.filter(
      (item) => item.proof_url && item.proof_visibility === "public"
    ).length,
    creatorCount: new Set(
      records.map((item) => item.profiles?.username || item.user_id)
    ).size,
    milestoneCount: records.filter(
      (item) => normalizeMemoryType(item.memory_type) === "milestone"
    ).length,
    highlightMoments: records
      .filter((item) => item.proof_url && item.proof_visibility === "public")
      .slice(0, 4),
  };
}

export type FeedTimeGroup<T> = { label: string; items: T[] };

export function groupFeedByTime<T extends FeedRecordBase>(
  records: T[]
): FeedTimeGroup<T>[] {
  const now = Date.now();
  const day = 24 * 60 * 60 * 1000;
  const buckets: FeedTimeGroup<T>[] = [
    { label: "Today", items: [] },
    { label: "This week", items: [] },
    { label: "Earlier journeys", items: [] },
  ];
  records.forEach((record) => {
    const diff = now - new Date(record.date).getTime();
    if (diff <= day) buckets[0].items.push(record);
    else if (diff <= day * 7) buckets[1].items.push(record);
    else buckets[2].items.push(record);
  });
  return buckets.filter((bucket) => bucket.items.length > 0);
}

export function getStageFilterLabel(stage: string) {
  if (stage === "all") return "All Stages";
  return getLifeStageLabel(stage);
}

export function getMemoryFilterLabel(memory: string) {
  if (memory === "all") return "All Moments";
  return getMemoryTypeLabel(memory);
}
