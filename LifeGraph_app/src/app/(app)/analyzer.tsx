import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";

import { Card } from "@/components/ui/Card";
import { Loading } from "@/components/ui/Loading";
import { Screen } from "@/components/ui/Screen";
import { useAuth } from "@/context/auth";
import { getErrorMessage } from "@/lib/errorMessage";
import { analyzePortfolio } from "@/lib/portfolioAnalyzer";
import { supabase } from "@/lib/supabase";
import type { Achievement, Profile } from "@/types";

function scoreColor(score: number) {
  if (score >= 75) return "#34d399";
  if (score >= 45) return "#fbbf24";
  return "#f87171";
}

export default function AnalyzerScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!user) return;
    setError("");
    try {
      const [achRes, profRes] = await Promise.all([
        supabase
          .from("achievements")
          .select("id, proof_url, visibility, is_featured, user_id, title, date, life_stage, memory_type, progress_area, description, type, proof_visibility")
          .eq("user_id", user.id)
          .limit(200),
        supabase
          .from("profiles")
          .select("id, full_name, username, bio, avatar_url")
          .eq("id", user.id)
          .single(),
      ]);
      if (achRes.error) throw achRes.error;
      setAchievements((achRes.data as Achievement[]) || []);
      setProfile((profRes.data as Profile) || null);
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

  const analysis = useMemo(
    () => analyzePortfolio(profile, achievements),
    [profile, achievements]
  );

  if (loading) return <Loading label="Analyzing your portfolio..." />;

  const color = scoreColor(analysis.score);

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
            Portfolio health
          </Text>
          <Text className="text-2xl font-black text-ink">Analyzer</Text>
        </View>
      </View>

      {error ? (
        <View className="mb-4 rounded-2xl border border-danger/20 bg-danger/10 px-4 py-3">
          <Text className="text-sm text-danger">{error}</Text>
        </View>
      ) : null}

      <Card className="mb-6 items-center p-8">
        <View
          className="h-32 w-32 items-center justify-center rounded-full border-8"
          style={{ borderColor: color }}
        >
          <Text className="text-4xl font-black" style={{ color }}>
            {analysis.score}
          </Text>
          <Text className="text-xs font-bold text-muted">/ 100</Text>
        </View>
        <Text className="mt-4 text-center text-sm leading-5 text-muted">
          {analysis.score >= 75
            ? "Strong portfolio — you're presenting a compelling, proof-backed story."
            : analysis.score >= 45
              ? "Good start — a few improvements will make your portfolio shine."
              : "Your portfolio is just getting started. Follow the steps below."}
        </Text>
      </Card>

      <Text className="mb-3 text-lg font-black text-ink">How to improve</Text>
      {analysis.suggestions.map((s) => (
        <View
          key={s.id}
          className="mb-2.5 flex-row items-center gap-3 rounded-2xl border border-white/10 bg-surface px-4 py-3.5"
        >
          <Ionicons
            name={s.done ? "checkmark-circle" : "ellipse-outline"}
            size={22}
            color={s.done ? "#34d399" : "#64748b"}
          />
          <Text
            className={`flex-1 text-sm font-semibold ${
              s.done ? "text-muted line-through" : "text-ink"
            }`}
          >
            {s.label}
          </Text>
        </View>
      ))}
    </Screen>
  );
}
