import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";

import { FollowButton } from "@/components/FollowButton";
import { Avatar } from "@/components/ui/Avatar";
import { Card } from "@/components/ui/Card";
import { fetchCreatorStatsBatch } from "@/lib/creatorStats";
import {
  getCreatorSuggestionBadge,
  scoreCreatorForSuggestion,
} from "@/lib/socialEngine";
import { supabase } from "@/lib/supabase";
import type { Profile } from "@/types";

type Props = {
  currentUserId: string;
  followingIds: string[];
};

type Ranked = Profile & { badge: string; score: number };

/** Top suggested creators to follow — mirrors web SuggestedCreatorsStrip. */
export function SuggestedCreatorsStrip({ currentUserId, followingIds }: Props) {
  const router = useRouter();
  const [creators, setCreators] = useState<Ranked[]>([]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data } = await supabase
        .from("profiles")
        .select("id, full_name, username, bio, avatar_url")
        .not("username", "is", null)
        .limit(24);
      const candidates = ((data as Profile[]) || []).filter(
        (p) => p.id !== currentUserId && !followingIds.includes(p.id)
      );
      if (candidates.length === 0) {
        if (!cancelled) setCreators([]);
        return;
      }
      const stats = await fetchCreatorStatsBatch(candidates.map((c) => c.id));
      const ranked = candidates
        .map((c) => {
          const s = stats[c.id];
          return {
            ...c,
            badge: getCreatorSuggestionBadge(s),
            score: scoreCreatorForSuggestion(s, false),
          };
        })
        .sort((a, b) => b.score - a.score)
        .slice(0, 4);
      if (!cancelled) setCreators(ranked);
    })();
    return () => {
      cancelled = true;
    };
  }, [currentUserId, followingIds]);

  if (creators.length === 0) return null;

  return (
    <View className="mb-5">
      <Text className="mb-2 text-sm font-black text-ink">Grow your circle</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 12, paddingRight: 8 }}
      >
        {creators.map((c) => (
          <Card key={c.id} className="w-60 p-4">
            <Pressable
              className="mb-2 flex-row items-center gap-2.5"
              onPress={() => c.username && router.push(`/u/${c.username}`)}
            >
              <Avatar name={c.full_name} uri={c.avatar_url} size={38} />
              <View className="flex-1">
                <Text className="text-sm font-bold text-ink" numberOfLines={1}>
                  {c.full_name || "LifeGraph creator"}
                </Text>
                {c.username ? (
                  <Text className="text-xs text-muted">@{c.username}</Text>
                ) : null}
              </View>
            </Pressable>
            <Text className="mb-3 text-[11px] font-bold uppercase tracking-wider text-primary">
              {c.badge}
            </Text>
            <FollowButton targetUserId={c.id} />
          </Card>
        ))}
      </ScrollView>
    </View>
  );
}
