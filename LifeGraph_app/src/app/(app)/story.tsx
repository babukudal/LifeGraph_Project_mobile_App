import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Loading } from "@/components/ui/Loading";
import { Screen } from "@/components/ui/Screen";
import { useAuth } from "@/context/auth";
import { generateLifeStory } from "@/lib/api";
import { hasApiBackend } from "@/lib/env";
import { getErrorMessage } from "@/lib/errorMessage";
import { supabase } from "@/lib/supabase";
import type { Achievement, Profile } from "@/types";

const MIN_RECORDS = 3;

export default function StoryScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [story, setStory] = useState("");
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!user) return;
    const [achRes, profRes] = await Promise.all([
      supabase
        .from("achievements")
        .select("id, title, description, type, date, life_stage, memory_type, proof_url, user_id, visibility, proof_visibility, progress_area, is_featured, proof_thumb_url, proof_medium_url")
        .eq("user_id", user.id)
        .order("date", { ascending: true })
        .limit(80),
      supabase
        .from("profiles")
        .select("id, full_name, username, bio, avatar_url")
        .eq("id", user.id)
        .single(),
    ]);
    setAchievements((achRes.data as Achievement[]) || []);
    setProfile((profRes.data as Profile) || null);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  async function generate() {
    setGenerating(true);
    setError("");
    try {
      const result = await generateLifeStory({
        profile,
        achievements,
      });
      setStory(result.story || "");
    } catch (e) {
      setError(getErrorMessage(e, "Could not generate your story."));
    } finally {
      setGenerating(false);
    }
  }

  if (loading) return <Loading />;

  const locked = achievements.length < MIN_RECORDS;

  return (
    <Screen>
      <View className="mb-5 mt-2 flex-row items-center gap-3">
        <Pressable
          onPress={() => router.back()}
          className="h-10 w-10 items-center justify-center rounded-2xl bg-white/5"
        >
          <Ionicons name="chevron-back" size={20} color="#f8fafc" />
        </Pressable>
        <View>
          <Text className="text-xs font-extrabold uppercase tracking-[0.25em] text-accent">
            AI narrative
          </Text>
          <Text className="text-2xl font-black text-ink">My life story</Text>
        </View>
      </View>

      {!hasApiBackend() ? (
        <EmptyState
          icon="cloud-offline-outline"
          title="AI backend not configured"
          message="Set EXPO_PUBLIC_API_BASE_URL to your deployed LifeGraph web app to generate your story."
        />
      ) : locked ? (
        <EmptyState
          icon="lock-closed-outline"
          title="Unlock your story"
          message={`Add at least ${MIN_RECORDS} moments and LifeGraph's AI will weave them into a cinematic narrative.`}
          actionLabel="Add a moment"
          onAction={() => router.push("/(app)/achievements/new")}
        />
      ) : (
        <>
          <Card className="mb-5 p-5">
            <Text className="text-sm leading-5 text-muted">
              LifeGraph reads your {achievements.length} preserved moments and
              tells them back as one continuous story — from where you started to
              who you're becoming.
            </Text>
            <View className="mt-4">
              <Button
                label={generating ? "Writing your story..." : story ? "Regenerate story" : "Generate my story"}
                icon={<Ionicons name="sparkles" size={18} color="#070a14" />}
                onPress={generate}
                loading={generating}
              />
            </View>
          </Card>

          {error ? (
            <View className="mb-4 rounded-2xl border border-danger/20 bg-danger/10 px-4 py-3">
              <Text className="text-sm text-danger">{error}</Text>
            </View>
          ) : null}

          {story ? (
            <Card className="p-6">
              <Text className="text-base leading-8 text-ink/90">{story}</Text>
            </Card>
          ) : null}
        </>
      )}
    </Screen>
  );
}
