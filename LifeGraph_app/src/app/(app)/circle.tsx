import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, Text, View } from "react-native";

import { Avatar } from "@/components/ui/Avatar";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Loading } from "@/components/ui/Loading";
import { Screen } from "@/components/ui/Screen";
import { StatTile } from "@/components/ui/StatTile";
import { useAuth } from "@/context/auth";
import { getErrorMessage } from "@/lib/errorMessage";
import { QUERY_LIMITS } from "@/lib/queryLimits";
import { supabase } from "@/lib/supabase";
import type { Profile } from "@/types";

export default function CircleScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const [creators, setCreators] = useState<Profile[]>([]);
  const [followers, setFollowers] = useState(0);
  const [mutuals, setMutuals] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!user) return;
    setError("");
    try {
      const [followingRes, followerRes] = await Promise.all([
        supabase.from("follows").select("following_id").eq("follower_id", user.id),
        supabase.from("follows").select("follower_id").eq("following_id", user.id),
      ]);

      const followingIds = (followingRes.data || []).map((r) => r.following_id);
      const followerIds = (followerRes.data || []).map((r) => r.follower_id);
      setFollowers(followerIds.length);
      setMutuals(followingIds.filter((id) => followerIds.includes(id)).length);

      if (followingIds.length > 0) {
        const { data, error } = await supabase
          .from("profiles")
          .select("id, full_name, username, bio, avatar_url")
          .in("id", followingIds)
          .limit(QUERY_LIMITS.circleCreators);
        if (error) throw error;
        setCreators((data as Profile[]) || []);
      } else {
        setCreators([]);
      }
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  if (loading) return <Loading label="Mapping your circle..." />;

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
          <Text className="text-2xl font-black text-ink">Growth circle</Text>
        </View>
      </View>

      {error ? (
        <View className="mb-4 rounded-2xl border border-danger/20 bg-danger/10 px-4 py-3">
          <Text className="text-sm text-danger">{error}</Text>
        </View>
      ) : null}

      <View className="mb-6 flex-row gap-3">
        <StatTile value={creators.length} label="Following" />
        <StatTile value={followers} label="Followers" color="#a78bfa" />
        <StatTile value={mutuals} label="Mutuals" color="#34d399" />
      </View>

      {creators.length === 0 ? (
        <EmptyState
          icon="git-network-outline"
          title="Your circle is empty"
          message="Follow creators to grow your network."
          actionLabel="Explore creators"
          onAction={() => router.push("/(app)/explore")}
        />
      ) : (
        <View className="flex-row flex-wrap justify-between">
          {creators.map((c) => (
            <Card
              key={c.id}
              className="mb-3 w-[48%] items-center p-4"
              onPress={() => c.username && router.push(`/u/${c.username}`)}
            >
              <Avatar name={c.full_name} uri={c.avatar_url} size={56} />
              <Text
                className="mt-2 text-center text-sm font-bold text-ink"
                numberOfLines={1}
              >
                {c.full_name || "Creator"}
              </Text>
              {c.username ? (
                <Text className="text-xs text-muted" numberOfLines={1}>
                  @{c.username}
                </Text>
              ) : null}
            </Card>
          ))}
        </View>
      )}
    </Screen>
  );
}
