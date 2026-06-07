import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, Text, View } from "react-native";

import { AchievementCard } from "@/components/AchievementCard";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Header } from "@/components/ui/Header";
import { Loading } from "@/components/ui/Loading";
import { Screen } from "@/components/ui/Screen";
import { useAuth } from "@/context/auth";
import { getErrorMessage } from "@/lib/errorMessage";
import { QUERY_LIMITS } from "@/lib/queryLimits";
import { supabase } from "@/lib/supabase";
import type { Achievement } from "@/types";

export default function AchievementsScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const [items, setItems] = useState<Achievement[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(
    async (reset: boolean) => {
      if (!user) return;
      setError("");
      const from = reset ? 0 : items.length;
      const to = from + QUERY_LIMITS.achievementsPage - 1;
      try {
        const { data, error } = await supabase
          .from("achievements")
          .select(
            "id, title, type, description, date, proof_url, proof_thumb_url, proof_medium_url, visibility, proof_visibility, is_featured, created_at, life_stage, progress_area, memory_type, user_id"
          )
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .range(from, to);
        if (error) throw error;
        const batch = (data as Achievement[]) || [];
        setHasMore(batch.length === QUERY_LIMITS.achievementsPage);
        setItems((prev) => (reset ? batch : [...prev, ...batch]));
      } catch (e) {
        setError(getErrorMessage(e));
      } finally {
        setLoading(false);
        setRefreshing(false);
        setLoadingMore(false);
      }
    },
    [user, items.length]
  );

  useFocusEffect(
    useCallback(() => {
      load(true);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [user])
  );

  if (loading) return <Loading label="Loading your moments..." />;

  return (
    <Screen
      refreshing={refreshing}
      onRefresh={() => {
        setRefreshing(true);
        load(true);
      }}
    >
      <Header
        eyebrow="Your records"
        title="Moments"
        subtitle={`${items.length} captured`}
        right={
          <Pressable
            onPress={() => router.push("/(app)/achievements/new")}
            className="h-11 w-11 items-center justify-center rounded-2xl bg-primary"
          >
            <Ionicons name="add" size={22} color="#070a14" />
          </Pressable>
        }
      />

      {error ? (
        <View className="mb-4 rounded-2xl border border-danger/20 bg-danger/10 px-4 py-3">
          <Text className="text-sm text-danger">{error}</Text>
        </View>
      ) : null}

      {items.length === 0 ? (
        <EmptyState
          icon="add-circle-outline"
          title="No moments yet"
          message="Capture your first achievement, memory, or milestone."
          actionLabel="Add a moment"
          onAction={() => router.push("/(app)/achievements/new")}
        />
      ) : (
        <>
          {items.map((item) => (
            <AchievementCard
              key={item.id}
              item={item}
              showVisibility
              onPress={() => router.push(`/(app)/achievements/${item.id}`)}
            />
          ))}
          {hasMore ? (
            <View className="mb-2">
              <Button
                label="Load more moments"
                variant="secondary"
                loading={loadingMore}
                onPress={() => {
                  setLoadingMore(true);
                  load(false);
                }}
              />
            </View>
          ) : null}
          <View className="mt-2">
            <Button
              label="Add another moment"
              variant="secondary"
              icon={<Ionicons name="add" size={18} color="#f8fafc" />}
              onPress={() => router.push("/(app)/achievements/new")}
            />
          </View>
        </>
      )}
    </Screen>
  );
}
