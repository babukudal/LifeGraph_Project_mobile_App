import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";

import { AchievementCard } from "@/components/AchievementCard";
import { FollowButton } from "@/components/FollowButton";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { FilterPills, type FilterOption } from "@/components/ui/FilterPills";
import { Header } from "@/components/ui/Header";
import { Loading } from "@/components/ui/Loading";
import { ProofImage } from "@/components/ProofImage";
import { Screen } from "@/components/ui/Screen";
import { SearchBar } from "@/components/ui/SearchBar";
import { StatTile } from "@/components/ui/StatTile";
import { getErrorMessage } from "@/lib/errorMessage";
import {
  analyzeCommunityFeed,
  getMemoryFilterLabel,
  getStageFilterLabel,
} from "@/lib/feedEngine";
import { FEED_ACHIEVEMENT_SELECT } from "@/lib/feedSelect";
import { getMemoryTypeLabel, normalizeMemoryType } from "@/lib/memoryEngine";
import { getLifeStageLabel, normalizeLifeStage } from "@/lib/lifeStages";
import { QUERY_LIMITS } from "@/lib/queryLimits";
import { supabase } from "@/lib/supabase";
import type { FeedAchievement, Profile } from "@/types";

export default function FeedScreen() {
  const router = useRouter();
  const [items, setItems] = useState<FeedAchievement[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [stage, setStage] = useState("all");
  const [memory, setMemory] = useState("all");

  const load = useCallback(async (reset: boolean) => {
    setError("");
    const from = reset ? 0 : items.length;
    const to = from + QUERY_LIMITS.publicFeed - 1;
    try {
      const { data, error } = await supabase
        .from("achievements")
        .select(FEED_ACHIEVEMENT_SELECT)
        .eq("visibility", "public")
        .order("date", { ascending: false })
        .range(from, to);
      if (error) throw error;
      const batch = (data as unknown as FeedAchievement[]) || [];
      setHasMore(batch.length === QUERY_LIMITS.publicFeed);
      setItems((prev) => (reset ? batch : [...prev, ...batch]));
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setLoading(false);
      setRefreshing(false);
      setLoadingMore(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items.length]);

  useFocusEffect(
    useCallback(() => {
      load(true);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])
  );

  const insights = useMemo(() => analyzeCommunityFeed(items), [items]);

  const stageOptions = useMemo<FilterOption[]>(() => {
    const keys = [...new Set(items.map((i) => normalizeLifeStage(i.life_stage)))];
    return [
      { value: "all", label: "All Stages" },
      ...keys.map((k) => ({ value: k, label: getStageFilterLabel(k) })),
    ];
  }, [items]);

  const memoryOptions = useMemo<FilterOption[]>(() => {
    const keys = [...new Set(items.map((i) => normalizeMemoryType(i.memory_type)))];
    return [
      { value: "all", label: "All Moments" },
      ...keys.map((k) => ({ value: k, label: getMemoryFilterLabel(k) })),
    ];
  }, [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (stage !== "all" && normalizeLifeStage(item.life_stage) !== stage)
        return false;
      if (memory !== "all" && normalizeMemoryType(item.memory_type) !== memory)
        return false;
      if (!q) return true;
      const haystack = [
        item.title,
        item.description,
        item.type,
        getLifeStageLabel(item.life_stage),
        getMemoryTypeLabel(item.memory_type),
        item.profiles?.full_name,
        item.profiles?.username,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [items, search, stage, memory]);

  const isFiltering = search.trim() !== "" || stage !== "all" || memory !== "all";

  const suggestedCreators = useMemo(() => {
    const seen = new Set<string>();
    const creators: Profile[] = [];
    for (const item of items) {
      if (item.profiles?.username && !seen.has(item.user_id)) {
        seen.add(item.user_id);
        creators.push({ ...item.profiles, id: item.user_id });
      }
      if (creators.length >= 5) break;
    }
    return creators;
  }, [items]);

  if (loading) return <Loading label="Loading the community..." />;

  return (
    <Screen
      refreshing={refreshing}
      onRefresh={() => {
        setRefreshing(true);
        load(true);
      }}
    >
      <Header
        eyebrow="Community"
        title="Feed"
        subtitle="Proof-backed moments from creators across LifeGraph."
      />

      {error ? (
        <View className="mb-4 rounded-2xl border border-danger/20 bg-danger/10 px-4 py-3">
          <Text className="text-sm text-danger">{error}</Text>
        </View>
      ) : null}

      {items.length > 0 ? (
        <View className="mb-4 flex-row gap-3">
          <StatTile value={insights.totalMoments} label="Moments" />
          <StatTile value={insights.proofBacked} label="Proofs" color="#34d399" />
          <StatTile value={insights.creatorCount} label="Creators" color="#a78bfa" />
          <StatTile value={insights.milestoneCount} label="Milestones" color="#fbbf24" />
        </View>
      ) : null}

      {insights.highlightMoments.length > 0 ? (
        <View className="mb-5">
          <Text className="mb-2 text-sm font-black text-ink">Trending proofs</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 12, paddingRight: 8 }}
          >
            {insights.highlightMoments.map((item) => (
              <Pressable
                key={item.id}
                onPress={() =>
                  item.profiles?.username &&
                  router.push(`/u/${item.profiles.username}`)
                }
                className="w-44 overflow-hidden rounded-2xl border border-white/10 bg-card"
              >
                <ProofImage
                  path={item.proof_url}
                  preferUrl={item.proof_medium_url || item.proof_thumb_url || null}
                  height={96}
                />
                <View className="p-3">
                  <Text className="text-xs font-bold text-ink" numberOfLines={2}>
                    {item.title}
                  </Text>
                </View>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      ) : null}

      {suggestedCreators.length > 0 ? (
        <View className="mb-5">
          <Text className="mb-2 text-sm font-black text-ink">Suggested creators</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 12, paddingRight: 8 }}
          >
            {suggestedCreators.map((creator) => (
              <Card key={creator.id} className="w-56 p-4">
                <View className="mb-3 flex-row items-center gap-2.5">
                  <Avatar name={creator.full_name} uri={creator.avatar_url} size={36} />
                  <View className="flex-1">
                    <Text className="text-sm font-bold text-ink" numberOfLines={1}>
                      {creator.full_name || "LifeGraph creator"}
                    </Text>
                    {creator.username ? (
                      <Text className="text-xs text-muted">@{creator.username}</Text>
                    ) : null}
                  </View>
                </View>
                <FollowButton targetUserId={creator.id} />
              </Card>
            ))}
          </ScrollView>
        </View>
      ) : null}

      <SearchBar
        value={search}
        onChangeText={setSearch}
        placeholder="Search moments and creators"
      />
      <FilterPills options={stageOptions} value={stage} onChange={setStage} />
      <FilterPills options={memoryOptions} value={memory} onChange={setMemory} />

      {filtered.length === 0 ? (
        <EmptyState
          icon="people-outline"
          title={isFiltering ? "No matching moments" : "The feed is quiet"}
          message={
            isFiltering
              ? "Try clearing your search or filters."
              : "Public moments from the community will appear here."
          }
        />
      ) : (
        filtered.map((item) => (
          <AchievementCard
            key={item.id}
            item={item}
            showAuthor
            interactions
            onPress={() => {
              if (item.profiles?.username) {
                router.push(`/u/${item.profiles.username}`);
              }
            }}
          />
        ))
      )}

      {!isFiltering && hasMore && filtered.length > 0 ? (
        <Button
          label="Load more"
          variant="secondary"
          loading={loadingMore}
          onPress={() => {
            setLoadingMore(true);
            load(false);
          }}
        />
      ) : null}
    </Screen>
  );
}
