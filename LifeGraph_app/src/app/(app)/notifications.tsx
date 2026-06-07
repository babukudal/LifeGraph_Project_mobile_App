import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, Text, View } from "react-native";

import { Avatar } from "@/components/ui/Avatar";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Loading } from "@/components/ui/Loading";
import { Screen } from "@/components/ui/Screen";
import { useAuth } from "@/context/auth";
import { isMissingCommentsTable } from "@/lib/commentEngine";
import { getErrorMessage } from "@/lib/errorMessage";
import { fetchFollowingIds } from "@/lib/follows";
import { formatRelative } from "@/lib/format";
import { QUERY_LIMITS } from "@/lib/queryLimits";
import { supabase } from "@/lib/supabase";
import type { Profile } from "@/types";

type NotificationKind = "celebration" | "reflection" | "follower" | "post";

type NotificationItem = {
  id: string;
  kind: NotificationKind;
  title: string;
  detail: string;
  when: string;
  username?: string | null;
  profile?: Profile | null;
};

const KIND_ICON: Record<NotificationKind, keyof typeof Ionicons.glyphMap> = {
  celebration: "sparkles",
  reflection: "chatbubble",
  follower: "person-add",
  post: "create",
};

function unwrap<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

export default function NotificationsScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!user) return;
    setError("");
    try {
      const notifications: NotificationItem[] = [];
      const limit = QUERY_LIMITS.notificationsPerSource;

      const { data: ownAchievements } = await supabase
        .from("achievements")
        .select("id")
        .eq("user_id", user.id);
      const achievementIds = (ownAchievements || []).map((a: any) => a.id);

      const [followerRes, celebrationRes, reflectionRes] = await Promise.all([
        supabase
          .from("follows")
          .select("follower_id, created_at, profiles:follower_id (full_name, username, avatar_url)")
          .eq("following_id", user.id)
          .order("created_at", { ascending: false })
          .limit(limit),
        achievementIds.length
          ? supabase
              .from("achievement_likes")
              .select("id, created_at, user_id, achievements:achievement_id (title), profiles:user_id (full_name, username, avatar_url)")
              .in("achievement_id", achievementIds)
              .order("created_at", { ascending: false })
              .limit(limit)
          : Promise.resolve({ data: [], error: null } as any),
        achievementIds.length
          ? supabase
              .from("achievement_comments")
              .select("id, created_at, user_id, achievements:achievement_id (title), profiles:user_id (full_name, username, avatar_url)")
              .in("achievement_id", achievementIds)
              .order("created_at", { ascending: false })
              .limit(limit)
          : Promise.resolve({ data: [], error: null } as any),
      ]);

      (followerRes.data || []).forEach((row: any) => {
        const p = unwrap<Profile>(row.profiles);
        notifications.push({
          id: `follower-${row.follower_id}-${row.created_at}`,
          kind: "follower",
          title: p?.full_name || p?.username || "Someone",
          detail: "joined your growth circle",
          when: row.created_at,
          username: p?.username,
          profile: p,
        });
      });

      (celebrationRes.data || []).forEach((row: any) => {
        if (row.user_id === user.id) return;
        const p = unwrap<Profile>(row.profiles);
        const ach = unwrap<{ title?: string }>(row.achievements);
        notifications.push({
          id: `like-${row.id}`,
          kind: "celebration",
          title: p?.full_name || p?.username || "Someone",
          detail: `celebrated "${ach?.title || "your moment"}"`,
          when: row.created_at,
          username: p?.username,
          profile: p,
        });
      });

      if (reflectionRes.error && !isMissingCommentsTable(reflectionRes.error)) {
        // ignore non-fatal reflection errors
      }
      (reflectionRes.data || []).forEach((row: any) => {
        if (row.user_id === user.id) return;
        const p = unwrap<Profile>(row.profiles);
        const ach = unwrap<{ title?: string }>(row.achievements);
        notifications.push({
          id: `comment-${row.id}`,
          kind: "reflection",
          title: p?.full_name || p?.username || "Someone",
          detail: `left a reflection on "${ach?.title || "your moment"}"`,
          when: row.created_at,
          username: p?.username,
          profile: p,
        });
      });

      const ids = await fetchFollowingIds(user.id);
      if (ids.length > 0) {
        const { data: postRows } = await supabase
          .from("achievements")
          .select("id, title, created_at, user_id, profiles:user_id (full_name, username, avatar_url)")
          .in("user_id", ids)
          .eq("visibility", "public")
          .order("created_at", { ascending: false })
          .limit(limit);
        (postRows || []).forEach((row: any) => {
          const p = unwrap<Profile>(row.profiles);
          notifications.push({
            id: `post-${row.id}`,
            kind: "post",
            title: p?.full_name || p?.username || "A creator you follow",
            detail: `shared "${row.title}"`,
            when: row.created_at,
            username: p?.username,
            profile: p,
          });
        });
      }

      notifications.sort(
        (a, b) => new Date(b.when).getTime() - new Date(a.when).getTime()
      );
      setItems(notifications.slice(0, 24));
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

  if (loading) return <Loading label="Loading notifications..." />;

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
        <Text className="text-2xl font-black text-ink">Growth Pulse</Text>
      </View>

      {error ? (
        <View className="mb-4 rounded-2xl border border-danger/20 bg-danger/10 px-4 py-3">
          <Text className="text-sm text-danger">{error}</Text>
        </View>
      ) : null}

      {items.length === 0 ? (
        <EmptyState
          icon="notifications-outline"
          title="All caught up"
          message="Celebrations, reflections, new followers, and posts from your network will show up here."
        />
      ) : (
        items.map((n) => (
          <Card
            key={n.id}
            className="mb-3 flex-row items-center gap-3 p-4"
            onPress={() => n.username && router.push(`/u/${n.username}`)}
          >
            <View className="relative">
              <Avatar name={n.title} uri={n.profile?.avatar_url} size={44} />
              <View className="absolute -bottom-1 -right-1 h-5 w-5 items-center justify-center rounded-full border-2 border-surface bg-primary">
                <Ionicons name={KIND_ICON[n.kind]} size={9} color="#070a14" />
              </View>
            </View>
            <View className="flex-1">
              <Text className="text-sm text-ink">
                <Text className="font-extrabold">{n.title}</Text> {n.detail}
              </Text>
              <Text className="mt-0.5 text-xs text-muted">
                {formatRelative(n.when)}
              </Text>
            </View>
          </Card>
        ))
      )}
    </Screen>
  );
}
