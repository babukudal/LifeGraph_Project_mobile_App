import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";

import { FollowButton } from "@/components/FollowButton";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Header } from "@/components/ui/Header";
import { Loading } from "@/components/ui/Loading";
import { Screen } from "@/components/ui/Screen";
import { SearchBar } from "@/components/ui/SearchBar";
import { useAuth } from "@/context/auth";
import { fetchCreatorStatsBatch } from "@/lib/creatorStats";
import { getErrorMessage } from "@/lib/errorMessage";
import { QUERY_LIMITS } from "@/lib/queryLimits";
import {
  getCreatorSuggestionBadge,
  scoreCreatorForSuggestion,
  type CreatorSocialStats,
} from "@/lib/socialEngine";
import { supabase } from "@/lib/supabase";
import type { Profile } from "@/types";

type RankedCreator = Profile & { stats: CreatorSocialStats; score: number };

export default function ExploreScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const [creators, setCreators] = useState<RankedCreator[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [fetched, setFetched] = useState(0);
  const [error, setError] = useState("");

  function rank(list: RankedCreator[]) {
    return [...list].sort((a, b) => {
      if (b.stats.achievements !== a.stats.achievements)
        return b.stats.achievements - a.stats.achievements;
      if (b.stats.portfolioRecords !== a.stats.portfolioRecords)
        return b.stats.portfolioRecords - a.stats.portfolioRecords;
      return b.score - a.score;
    });
  }

  async function fetchPage(from: number): Promise<RankedCreator[]> {
    const to = from + QUERY_LIMITS.exploreProfiles - 1;
    const { data, error } = await supabase
      .from("profiles")
      .select("id, full_name, username, bio, avatar_url")
      .not("username", "is", null)
      .order("username", { ascending: true })
      .range(from, to);
    if (error) throw error;
    const profiles = ((data as Profile[]) || []).filter((p) => p.id !== user?.id);
    setHasMore(
      ((data as Profile[]) || []).length === QUERY_LIMITS.exploreProfiles
    );
    const stats = await fetchCreatorStatsBatch(profiles.map((p) => p.id));
    return profiles.map((p) => ({
      ...p,
      stats: stats[p.id],
      score: scoreCreatorForSuggestion(stats[p.id], false),
    }));
  }

  const load = useCallback(async () => {
    setError("");
    try {
      const ranked = await fetchPage(0);
      setCreators(rank(ranked));
      setFetched(QUERY_LIMITS.exploreProfiles);
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  async function loadMore() {
    setLoadingMore(true);
    try {
      const next = await fetchPage(fetched);
      setCreators((prev) => rank([...prev, ...next]));
      setFetched((f) => f + QUERY_LIMITS.exploreProfiles);
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setLoadingMore(false);
    }
  }

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return creators;
    return creators.filter((p) =>
      [p.full_name, p.username, p.bio]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(q)
    );
  }, [creators, query]);

  if (loading) return <Loading label="Finding creators..." />;

  return (
    <Screen
      refreshing={refreshing}
      onRefresh={() => {
        setRefreshing(true);
        load();
      }}
    >
      <Header
        eyebrow="Discover"
        title="Explore"
        subtitle="Find creators building their growth stories."
      />

      <SearchBar
        value={query}
        onChangeText={setQuery}
        placeholder="Search by name, username, or bio"
      />

      {error ? (
        <View className="mb-4 rounded-2xl border border-danger/20 bg-danger/10 px-4 py-3">
          <Text className="text-sm text-danger">{error}</Text>
        </View>
      ) : null}

      {filtered.length === 0 ? (
        <EmptyState
          icon="compass-outline"
          title="No creators found"
          message="Try a different search."
        />
      ) : (
        filtered.map((p) => (
          <Card key={p.id} className="mb-3 p-4">
            <View className="flex-row items-center gap-3">
              <Pressable onPress={() => p.username && router.push(`/u/${p.username}`)}>
                <Avatar name={p.full_name} uri={p.avatar_url} size={48} />
              </Pressable>
              <Pressable
                className="flex-1"
                onPress={() => p.username && router.push(`/u/${p.username}`)}
              >
                <Text className="text-base font-extrabold text-ink" numberOfLines={1}>
                  {p.full_name || "LifeGraph user"}
                </Text>
                {p.username ? (
                  <Text className="text-xs text-muted">@{p.username}</Text>
                ) : null}
                {p.bio ? (
                  <Text className="mt-0.5 text-xs text-muted" numberOfLines={1}>
                    {p.bio}
                  </Text>
                ) : null}
              </Pressable>
              <FollowButton targetUserId={p.id} />
            </View>

            <View className="mt-3 flex-row items-center gap-4 border-t border-white/5 pt-3">
              <Text className="text-xs text-muted">
                <Text className="font-extrabold text-ink">{p.stats.achievements}</Text> posts
              </Text>
              <Text className="text-xs text-muted">
                <Text className="font-extrabold text-ink">{p.stats.followers}</Text> followers
              </Text>
              <View className="ml-auto rounded-full bg-primary/10 px-2.5 py-1">
                <Text className="text-[11px] font-bold text-primary">
                  {getCreatorSuggestionBadge(p.stats)}
                </Text>
              </View>
            </View>
          </Card>
        ))
      )}

      {!query.trim() && hasMore && creators.length > 0 ? (
        <Button
          label="Load more creators"
          variant="secondary"
          loading={loadingMore}
          onPress={loadMore}
        />
      ) : null}
    </Screen>
  );
}
