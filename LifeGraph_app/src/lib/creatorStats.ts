import { normalizeMemoryType } from "@/lib/memoryEngine";
import type { CreatorSocialStats } from "@/lib/socialEngine";
import { supabase } from "@/lib/supabase";

const emptyStats = (): CreatorSocialStats => ({
  achievements: 0,
  portfolioRecords: 0,
  followers: 0,
  proofBacked: 0,
  milestones: 0,
});

/** One round-trip for many creators (Explore / Circle) — ported from web. */
export async function fetchCreatorStatsBatch(
  userIds: string[]
): Promise<Record<string, CreatorSocialStats>> {
  const unique = [...new Set(userIds)].filter(Boolean);
  const map: Record<string, CreatorSocialStats> = {};
  unique.forEach((id) => {
    map[id] = emptyStats();
  });
  if (!unique.length) return map;

  const [publicRes, portfolioRes, followsRes] = await Promise.all([
    supabase
      .from("achievements")
      .select("user_id, memory_type, proof_url, proof_visibility")
      .in("user_id", unique)
      .eq("visibility", "public"),
    supabase
      .from("achievements")
      .select("user_id")
      .in("user_id", unique)
      .in("visibility", ["public", "unlisted"]),
    supabase.from("follows").select("following_id").in("following_id", unique),
  ]);

  for (const row of publicRes.data || []) {
    const stats = map[row.user_id];
    if (!stats) continue;
    stats.achievements += 1;
    if (row.proof_url && row.proof_visibility === "public") stats.proofBacked += 1;
    if (normalizeMemoryType(row.memory_type) === "milestone") stats.milestones += 1;
  }
  for (const row of portfolioRes.data || []) {
    const stats = map[row.user_id];
    if (stats) stats.portfolioRecords += 1;
  }
  for (const row of followsRes.data || []) {
    const stats = map[row.following_id];
    if (stats) stats.followers += 1;
  }

  return map;
}
