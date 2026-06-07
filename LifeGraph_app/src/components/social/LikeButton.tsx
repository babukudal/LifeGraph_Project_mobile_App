import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { Pressable, Text } from "react-native";

import { useAuth } from "@/context/auth";
import { supabase } from "@/lib/supabase";

type Props = { achievementId: string };

/** Celebrate / like toggle backed by the `achievement_likes` table. */
export function LikeButton({ achievementId }: Props) {
  const { user } = useAuth();
  const [count, setCount] = useState(0);
  const [liked, setLiked] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { count: likeCount } = await supabase
        .from("achievement_likes")
        .select("id", { count: "exact", head: true })
        .eq("achievement_id", achievementId);
      if (!cancelled) setCount(likeCount || 0);

      if (user) {
        const { data } = await supabase
          .from("achievement_likes")
          .select("id")
          .eq("achievement_id", achievementId)
          .eq("user_id", user.id)
          .maybeSingle();
        if (!cancelled) setLiked(!!data);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [achievementId, user]);

  async function toggle() {
    if (!user || busy) return;
    setBusy(true);
    const next = !liked;
    setLiked(next);
    setCount((c) => Math.max(0, c + (next ? 1 : -1)));
    try {
      if (next) {
        await supabase
          .from("achievement_likes")
          .insert([{ achievement_id: achievementId, user_id: user.id }]);
      } else {
        await supabase
          .from("achievement_likes")
          .delete()
          .eq("achievement_id", achievementId)
          .eq("user_id", user.id);
      }
    } catch {
      setLiked(!next);
      setCount((c) => Math.max(0, c + (next ? -1 : 1)));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Pressable
      onPress={toggle}
      className="flex-row items-center gap-1.5"
      hitSlop={8}
    >
      <Ionicons
        name={liked ? "sparkles" : "sparkles-outline"}
        size={18}
        color={liked ? "#fbbf24" : "#94a3b8"}
      />
      <Text
        className={`text-xs font-bold ${liked ? "text-[#fbbf24]" : "text-muted"}`}
      >
        {count > 0 ? count : "Celebrate"}
      </Text>
    </Pressable>
  );
}
