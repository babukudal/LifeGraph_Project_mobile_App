import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";

import { AchievementCard } from "@/components/AchievementCard";
import { SuggestedCreatorsStrip } from "@/components/social/SuggestedCreatorsStrip";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Loading } from "@/components/ui/Loading";
import { Screen } from "@/components/ui/Screen";
import { SearchBar } from "@/components/ui/SearchBar";
import { StatTile } from "@/components/ui/StatTile";
import { useAuth } from "@/context/auth";
import { getErrorMessage } from "@/lib/errorMessage";
import { groupFeedByTime } from "@/lib/feedEngine";
import { FEED_ACHIEVEMENT_SELECT } from "@/lib/feedSelect";
import { fetchFollowingIds } from "@/lib/follows";
import { QUERY_LIMITS } from "@/lib/queryLimits";
import { supabase } from "@/lib/supabase";
import type { FeedAchievement } from "@/types";

export default function FollowingScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const [items, setItems] = useState<FeedAchievement[]>([]);
  const [followingIds, setFollowingIds] = useState<string[]>([]);
  const [followerCount, setFollowerCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  async function fetchFeedPage(ids: string[], from: number) {
    const to = from + QUERY_LIMITS.followingFeed - 1;
    const { data, error } = await supabase
      .from("achievements")
      .select(FEED_ACHIEVEMENT_SELECT)
      .in("user_id", ids)
      .eq("visibility", "public")
      .order("date", { ascending: false })
      .range(from, to);
    if (error) throw error;
    return (data as unknown as FeedAchievement[]) || [];
  }

  const load = useCallback(async () => {
    if (!user) return;
    setError("");
    try {
      const [ids, followerRes] = await Promise.all([
        fetchFollowingIds(user.id),
        supabase
          .from("follows")
          .select("id", { count: "exact", head: true })
          .eq("following_id", user.id),
      ]);
      setFollowingIds(ids);
      setFollowerCount(followerRes.count || 0);
      if (ids.length === 0) {
        setItems([]);
        setHasMore(false);
        return;
      }
      const batch = await fetchFeedPage(ids, 0);
      setHasMore(batch.length === QUERY_LIMITS.followingFeed);
      setItems(batch);
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user]);

  async function loadMore() {
    if (followingIds.length === 0) return;
    setLoadingMore(true);
    try {
      const batch = await fetchFeedPage(followingIds, items.length);
      setHasMore(batch.length === QUERY_LIMITS.followingFeed);
      setItems((prev) => [...prev, ...batch]);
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
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) =>
      [item.title, item.description, item.type, item.profiles?.full_name, item.profiles?.username]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(q)
    );
  }, [items, search]);

  const groups = useMemo(() => groupFeedByTime(filtered), [filtered]);
  const proofs = useMemo(
    () => items.filter((i) => i.proof_url && i.proof_visibility === "public").length,
    [items]
  );

  if (loading) return <Loading label="Loading your follows..." />;

  return (
    <Screen
      refreshing={refreshing}
      onRefresh={() => {
        setRefreshing(true);
        load();
      }}
    >
      <View className="mb-5 mt-2 flex-row items-center gap-3">
        <Pressable
          onPress={() => router.back()}
          className="h-10 w-10 items-center justify-center rounded-2xl bg-white/5"
        >
          <Ionicons name="chevron-back" size={20} color="#f8fafc" />
        </Pressable>
        <View>
          <Text className="text-xs font-extrabold uppercase tracking-[0.25em] text-primary">
            Your network
          </Text>
          <Text className="text-2xl font-black text-ink">Following</Text>
        </View>
      </View>

      {error ? (
        <View className="mb-4 rounded-2xl border border-danger/20 bg-danger/10 px-4 py-3">
          <Text className="text-sm text-danger">{error}</Text>
        </View>
      ) : null}

      <View className="mb-4 flex-row gap-3">
        <StatTile value={followingIds.length} label="Following" />
        <StatTile value={followerCount} label="Followers" color="#a78bfa" />
        <StatTile value={items.length} label="Moments" color="#34d399" />
        <StatTile value={proofs} label="Proofs" color="#fbbf24" />
      </View>

      {user && followingIds.length < 5 ? (
        <SuggestedCreatorsStrip currentUserId={user.id} followingIds={followingIds} />
      ) : null}

      {followingIds.length === 0 ? (
        <EmptyState
          icon="heart-outline"
          title="You're not following anyone yet"
          message="Discover creators and follow them to see their public moments here."
          actionLabel="Explore creators"
          onAction={() => router.push("/(app)/explore")}
        />
      ) : items.length === 0 ? (
        <EmptyState
          icon="time-outline"
          title="No public moments yet"
          message="The creators you follow haven't shared public moments yet."
        />
      ) : (
        <>
          <SearchBar value={search} onChangeText={setSearch} placeholder="Search your feed" />
          {groups.length === 0 ? (
            <EmptyState
              icon="search-outline"
              title="No matching moments"
              message="Try a different search."
            />
          ) : (
            groups.map((group) => (
              <View key={group.label}>
                <Text className="mb-2 mt-2 text-xs font-extrabold uppercase tracking-[0.25em] text-muted">
                  {group.label}
                </Text>
                {group.items.map((item) => (
                  <AchievementCard
                    key={item.id}
                    item={item}
                    showAuthor
                    interactions
                    onPress={() =>
                      item.profiles?.username &&
                      router.push(`/u/${item.profiles.username}`)
                    }
                  />
                ))}
              </View>
            ))
          )}
          {!search.trim() && hasMore && items.length > 0 ? (
            <Button
              label="Load more"
              variant="secondary"
              loading={loadingMore}
              onPress={loadMore}
            />
          ) : null}
        </>
      )}
    </Screen>
  );
}
