import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";

import { AchievementCard } from "@/components/AchievementCard";
import { BarChart, type BarDatum } from "@/components/ui/BarChart";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Header } from "@/components/ui/Header";
import { Loading } from "@/components/ui/Loading";
import { Screen } from "@/components/ui/Screen";
import { StatTile } from "@/components/ui/StatTile";
import { useAuth } from "@/context/auth";
import { getErrorMessage } from "@/lib/errorMessage";
import { FEED_ACHIEVEMENT_SELECT } from "@/lib/feedSelect";
import { fetchFollowingIds } from "@/lib/follows";
import { formatRelative, getYear } from "@/lib/format";
import { groupRecordsIntoChapters } from "@/lib/lifeStages";
import { getMemoryTypeColor, getMemoryTypeLabel } from "@/lib/memoryEngine";
import { QUERY_LIMITS } from "@/lib/queryLimits";
import { supabase } from "@/lib/supabase";
import { isCommunityVisible } from "@/lib/visibilityEngine";
import type { Achievement, FeedAchievement, Profile } from "@/types";

type ReadinessItem = { label: string; done: boolean };

type ActivityEntry = {
  id: string;
  kind: "record" | "celebration" | "following";
  text: string;
  when: string;
};

function unwrapFirst<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

export default function DashboardScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [followingCount, setFollowingCount] = useState(0);
  const [followingPreview, setFollowingPreview] = useState<FeedAchievement[]>([]);
  const [celebrations, setCelebrations] = useState<ActivityEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!user) return;
    setError("");
    try {
      const [achievementRes, profileRes, followIds] = await Promise.all([
        supabase
          .from("achievements")
          .select(
            "id, title, type, description, date, proof_url, proof_thumb_url, proof_medium_url, visibility, proof_visibility, is_featured, created_at, life_stage, progress_area, memory_type, user_id"
          )
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(QUERY_LIMITS.achievementsList),
        supabase
          .from("profiles")
          .select("id, full_name, username, bio, avatar_url")
          .eq("id", user.id)
          .single(),
        fetchFollowingIds(user.id),
      ]);

      if (achievementRes.error) throw achievementRes.error;
      const ownRecords = (achievementRes.data as Achievement[]) || [];
      setAchievements(ownRecords);
      setProfile((profileRes.data as Profile) || null);
      setFollowingCount(followIds.length);

      const ownIds = ownRecords.map((r) => r.id);
      if (ownIds.length > 0) {
        const { data: likeRows } = await supabase
          .from("achievement_likes")
          .select("id, created_at, user_id, achievements:achievement_id (title), profiles:user_id (full_name, username)")
          .in("achievement_id", ownIds)
          .order("created_at", { ascending: false })
          .limit(QUERY_LIMITS.activityCelebrations);
        const entries: ActivityEntry[] = (likeRows || [])
          .filter((row: any) => row.user_id !== user.id)
          .map((row: any) => {
            const liker = unwrapFirst<{ full_name?: string; username?: string }>(row.profiles);
            const ach = unwrapFirst<{ title?: string }>(row.achievements);
            return {
              id: `like-${row.id}`,
              kind: "celebration" as const,
              text: `${liker?.full_name || liker?.username || "Someone"} celebrated "${ach?.title || "your moment"}"`,
              when: row.created_at,
            };
          });
        setCelebrations(entries);
      } else {
        setCelebrations([]);
      }

      if (followIds.length > 0) {
        const { data: previewData } = await supabase
          .from("achievements")
          .select(FEED_ACHIEVEMENT_SELECT)
          .in("user_id", followIds)
          .eq("visibility", "public")
          .order("date", { ascending: false })
          .limit(QUERY_LIMITS.followingPreview);
        setFollowingPreview((previewData as unknown as FeedAchievement[]) || []);
      } else {
        setFollowingPreview([]);
      }
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  const stats = useMemo(() => {
    const proofs = achievements.filter((a) => a.proof_url).length;
    const publicCount = achievements.filter((a) =>
      isCommunityVisible(a.visibility)
    ).length;
    return {
      total: achievements.length,
      proofs,
      publicCount,
      following: followingCount,
    };
  }, [achievements, followingCount]);

  const chapters = useMemo(
    () => groupRecordsIntoChapters(achievements),
    [achievements]
  );

  const byYear = useMemo<BarDatum[]>(() => {
    const map = new Map<string, number>();
    achievements.forEach((a) => {
      const y = getYear(a.date);
      if (y) map.set(y, (map.get(y) || 0) + 1);
    });
    return [...map.entries()]
      .sort(([a], [b]) => Number(a) - Number(b))
      .slice(-6)
      .map(([label, value]) => ({ label, value }));
  }, [achievements]);

  const byType = useMemo<BarDatum[]>(() => {
    const map = new Map<string, number>();
    achievements.forEach((a) => {
      const key = a.memory_type || "achievement";
      map.set(key, (map.get(key) || 0) + 1);
    });
    return [...map.entries()]
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5)
      .map(([key, value]) => ({
        label: getMemoryTypeLabel(key),
        value,
        color: getMemoryTypeColor(key),
      }));
  }, [achievements]);

  const recent = achievements.slice(0, 3);

  const storyUnlocked = useMemo(() => {
    const proofs = achievements.filter((a) => a.proof_url).length;
    return achievements.length >= 3 || (achievements.length >= 2 && proofs >= 1);
  }, [achievements]);

  const readiness = useMemo<ReadinessItem[]>(() => {
    const proofs = achievements.filter((a) => a.proof_url).length;
    return [
      { label: "Add at least 3 moments", done: achievements.length >= 3 },
      { label: "Make a moment public", done: stats.publicCount >= 1 },
      { label: "Attach proof to a moment", done: proofs >= 1 },
      { label: "Feature a standout record", done: achievements.some((a) => a.is_featured) },
      { label: "Claim your @username", done: !!profile?.username },
      { label: "Write a short bio", done: !!profile?.bio },
    ];
  }, [achievements, stats.publicCount, profile]);

  const readinessDone = readiness.filter((r) => r.done).length;

  const activity = useMemo<ActivityEntry[]>(() => {
    const records: ActivityEntry[] = achievements
      .slice(0, QUERY_LIMITS.activityRecords)
      .map((a) => ({
        id: `rec-${a.id}`,
        kind: "record" as const,
        text: `You preserved "${a.title}"`,
        when: a.created_at || a.date,
      }));
    const followingPosts: ActivityEntry[] = followingPreview
      .slice(0, QUERY_LIMITS.activityFollowingPosts)
      .map((a) => ({
        id: `fol-${a.id}`,
        kind: "following" as const,
        text: `${a.profiles?.full_name || a.profiles?.username || "A creator you follow"} shared "${a.title}"`,
        when: a.date,
      }));
    return [...records, ...celebrations, ...followingPosts]
      .sort((a, b) => new Date(b.when).getTime() - new Date(a.when).getTime())
      .slice(0, 12);
  }, [achievements, celebrations, followingPreview]);

  if (loading) return <Loading label="Loading your journey..." />;

  const firstName = (profile?.full_name || "there").split(" ")[0];

  return (
    <Screen refreshing={refreshing} onRefresh={() => {
      setRefreshing(true);
      load();
    }}>
      <Header
        eyebrow="Your journey"
        title={`Hi, ${firstName}`}
        subtitle="Every moment you preserve becomes part of your story."
        right={
          <Pressable
            onPress={() => router.push("/(app)/notifications")}
            className="h-11 w-11 items-center justify-center rounded-2xl bg-white/5"
          >
            <Ionicons name="notifications-outline" size={20} color="#f8fafc" />
          </Pressable>
        }
      />

      {error ? (
        <View className="mb-4 rounded-2xl border border-danger/20 bg-danger/10 px-4 py-3">
          <Text className="text-sm text-danger">{error}</Text>
        </View>
      ) : null}

      <View className="mb-3 flex-row gap-3">
        <StatTile value={stats.total} label="Moments" />
        <StatTile value={stats.proofs} label="Proof-backed" color="#34d399" />
      </View>
      <View className="mb-6 flex-row gap-3">
        <StatTile value={stats.publicCount} label="Public" color="#a78bfa" />
        <StatTile value={stats.following} label="Following" color="#fbbf24" />
      </View>

      <View className="mb-6">
        <Button
          label="Add a moment"
          icon={<Ionicons name="add" size={18} color="#070a14" />}
          onPress={() => router.push("/(app)/achievements/new")}
        />
      </View>

      {achievements.length === 0 ? (
        <EmptyState
          icon="add-circle-outline"
          title="Start your life story"
          message="Capture your first achievement, memory, or milestone — with proof that it really happened."
          actionLabel="Add your first moment"
          onAction={() => router.push("/(app)/achievements/new")}
        />
      ) : (
        <>
          <Card
            className="mb-6 border-primary/30 bg-primary/5"
            onPress={() => router.push("/(app)/story")}
          >
            <View className="flex-row items-center gap-3">
              <View className="h-11 w-11 items-center justify-center rounded-2xl bg-primary/20">
                <Ionicons name="sparkles" size={20} color="#22d3ee" />
              </View>
              <View className="flex-1">
                <Text className="text-base font-extrabold text-ink">
                  {storyUnlocked ? "Your AI life story is ready" : "Unlock your AI life story"}
                </Text>
                <Text className="mt-0.5 text-xs text-muted">
                  {storyUnlocked
                    ? "Let AI narrate your journey as a documentary."
                    : "Add a few more moments to unlock your narrated story."}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#94a3b8" />
            </View>
          </Card>

          {byYear.length > 1 ? (
            <Card className="mb-4">
              <Text className="mb-1 text-base font-extrabold text-ink">
                Growth by year
              </Text>
              <Text className="mb-4 text-xs text-muted">
                Moments you've preserved over time
              </Text>
              <BarChart data={byYear} />
            </Card>
          ) : null}

          {byType.length > 0 ? (
            <Card className="mb-6">
              <Text className="mb-1 text-base font-extrabold text-ink">
                What you capture most
              </Text>
              <Text className="mb-4 text-xs text-muted">By memory type</Text>
              <BarChart data={byType} />
            </Card>
          ) : null}

          <View className="mb-4 flex-row items-center justify-between">
            <Text className="text-xl font-black text-ink">Recent moments</Text>
            <Pressable onPress={() => router.push("/(app)/achievements")}>
              <Text className="text-sm font-bold text-primary">View all</Text>
            </Pressable>
          </View>
          {recent.map((item) => (
            <AchievementCard
              key={item.id}
              item={item}
              showVisibility
              onPress={() => router.push(`/(app)/achievements/${item.id}`)}
            />
          ))}

          <View className="mb-4 mt-4 flex-row items-center justify-between">
            <Text className="text-xl font-black text-ink">Growth circle pulse</Text>
            <Pressable onPress={() => router.push("/(app)/following")}>
              <Text className="text-sm font-bold text-primary">Open feed</Text>
            </Pressable>
          </View>
          {followingPreview.length === 0 ? (
            <Card
              className="mb-6"
              onPress={() => router.push("/(app)/explore")}
            >
              <Text className="text-sm font-bold text-ink">
                {followingCount === 0
                  ? "Follow creators to see their moments here"
                  : "No new moments from your circle yet"}
              </Text>
              <Text className="mt-1 text-xs text-muted">
                {followingCount === 0
                  ? "Discover creators whose journeys inspire you."
                  : "Their next milestone will appear here."}
              </Text>
            </Card>
          ) : (
            <View className="mb-6">
              {followingPreview.map((item) => (
                <AchievementCard
                  key={item.id}
                  item={item}
                  showAuthor
                  onPress={() =>
                    item.profiles?.username &&
                    router.push(`/u/${item.profiles.username}`)
                  }
                />
              ))}
            </View>
          )}

          <Card className="mb-6">
            <View className="mb-3 flex-row items-center justify-between">
              <Text className="text-base font-extrabold text-ink">
                Public readiness
              </Text>
              <Text className="text-xs font-bold text-primary">
                {readinessDone}/{readiness.length}
              </Text>
            </View>
            {readiness.map((r) => (
              <View key={r.label} className="mb-2 flex-row items-center gap-2.5">
                <Ionicons
                  name={r.done ? "checkmark-circle" : "ellipse-outline"}
                  size={18}
                  color={r.done ? "#34d399" : "#64748b"}
                />
                <Text
                  className={`text-sm ${r.done ? "text-muted line-through" : "text-ink"}`}
                >
                  {r.label}
                </Text>
              </View>
            ))}
            <Pressable
              onPress={() => router.push("/(app)/settings")}
              className="mt-2"
            >
              <Text className="text-sm font-bold text-primary">
                Polish your profile
              </Text>
            </Pressable>
          </Card>

          {activity.length > 0 ? (
            <View className="mb-6">
              <Text className="mb-3 text-xl font-black text-ink">
                Recent activity
              </Text>
              <Card>
                {activity.map((entry, idx) => (
                  <View
                    key={entry.id}
                    className={`flex-row items-center gap-3 ${idx > 0 ? "mt-3 border-t border-white/5 pt-3" : ""}`}
                  >
                    <View className="h-8 w-8 items-center justify-center rounded-full bg-white/5">
                      <Ionicons
                        name={
                          entry.kind === "celebration"
                            ? "sparkles"
                            : entry.kind === "following"
                              ? "people"
                              : "bookmark"
                        }
                        size={14}
                        color={
                          entry.kind === "celebration"
                            ? "#fbbf24"
                            : entry.kind === "following"
                              ? "#a78bfa"
                              : "#22d3ee"
                        }
                      />
                    </View>
                    <View className="flex-1">
                      <Text className="text-sm text-ink" numberOfLines={2}>
                        {entry.text}
                      </Text>
                      <Text className="text-[11px] text-muted">
                        {formatRelative(entry.when)}
                      </Text>
                    </View>
                  </View>
                ))}
              </Card>
            </View>
          ) : null}

          {chapters.length > 0 ? (
            <View className="mt-2">
              <Text className="mb-3 text-xl font-black text-ink">
                Your life chapters
              </Text>
              {chapters.map((chapter) => (
                <Card key={chapter.key} className="mb-3 p-4">
                  <View className="flex-row items-center justify-between">
                    <View className="flex-1 pr-3">
                      <View className="flex-row items-center gap-2">
                        <View
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: chapter.color }}
                        />
                        <Text className="text-base font-extrabold text-ink">
                          {chapter.label}
                        </Text>
                      </View>
                      <Text className="mt-1 text-xs text-muted" numberOfLines={1}>
                        {chapter.tagline}
                      </Text>
                    </View>
                    <View className="items-end">
                      <Text className="text-lg font-black text-ink">
                        {chapter.items.length}
                      </Text>
                      {chapter.yearSpan ? (
                        <Text className="text-[11px] text-muted">
                          {chapter.yearSpan}
                        </Text>
                      ) : null}
                    </View>
                  </View>
                </Card>
              ))}
            </View>
          ) : null}
        </>
      )}
    </Screen>
  );
}
