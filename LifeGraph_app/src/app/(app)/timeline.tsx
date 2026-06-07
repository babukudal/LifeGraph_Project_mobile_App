import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";

import { AchievementCard } from "@/components/AchievementCard";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { FilterPills, type FilterOption } from "@/components/ui/FilterPills";
import { Header } from "@/components/ui/Header";
import { Loading } from "@/components/ui/Loading";
import { Screen } from "@/components/ui/Screen";
import { StatTile } from "@/components/ui/StatTile";
import { useAuth } from "@/context/auth";
import { getErrorMessage } from "@/lib/errorMessage";
import {
  getLifeStageLabel,
  groupRecordsIntoChapters,
  normalizeLifeStage,
  sortLifeStageKeys,
} from "@/lib/lifeStages";
import { getMemoryTypeLabel, normalizeMemoryType } from "@/lib/memoryEngine";
import {
  getProgressAreaLabel,
  normalizeProgressArea,
} from "@/lib/progressAreas";
import { QUERY_LIMITS } from "@/lib/queryLimits";
import { supabase } from "@/lib/supabase";
import type { Achievement } from "@/types";

type ViewMode = "chapters" | "years";

export default function TimelineScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const params = useLocalSearchParams<{ stage?: string }>();
  const [items, setItems] = useState<Achievement[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState("");
  const [view, setView] = useState<ViewMode>("chapters");
  const [stage, setStage] = useState("all");
  const [area, setArea] = useState("all");
  const [memory, setMemory] = useState("all");

  useEffect(() => {
    if (params.stage) {
      setStage(normalizeLifeStage(params.stage));
      setView("chapters");
    }
  }, [params.stage]);

  const load = useCallback(
    async (reset: boolean) => {
      if (!user) return;
      setError("");
      const from = reset ? 0 : items.length;
      const to = from + QUERY_LIMITS.timeline - 1;
      try {
        const { data, error } = await supabase
          .from("achievements")
          .select(
            "id, title, type, description, date, proof_url, proof_thumb_url, proof_medium_url, visibility, proof_visibility, is_featured, created_at, life_stage, progress_area, memory_type, user_id"
          )
          .eq("user_id", user.id)
          .order("date", { ascending: false })
          .range(from, to);
        if (error) throw error;
        const batch = (data as Achievement[]) || [];
        setHasMore(batch.length === QUERY_LIMITS.timeline);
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

  const filtered = useMemo(
    () =>
      items.filter((item) => {
        if (stage !== "all" && normalizeLifeStage(item.life_stage) !== stage)
          return false;
        if (area !== "all" && normalizeProgressArea(item.progress_area) !== area)
          return false;
        if (memory !== "all" && normalizeMemoryType(item.memory_type) !== memory)
          return false;
        return true;
      }),
    [items, stage, area, memory]
  );

  const chapters = useMemo(
    () => groupRecordsIntoChapters(filtered),
    [filtered]
  );

  const yearGroups = useMemo(() => {
    const map = new Map<string, Achievement[]>();
    filtered.forEach((item) => {
      const year = new Date(item.date).getFullYear().toString();
      const list = map.get(year) || [];
      list.push(item);
      map.set(year, list);
    });
    return [...map.entries()]
      .sort(([a], [b]) => Number(b) - Number(a))
      .map(([year, records]) => {
        const stageKeys = sortLifeStageKeys([
          ...new Set(records.map((r) => normalizeLifeStage(r.life_stage))),
        ]);
        return {
          year,
          stages: stageKeys.map((key) => ({
            key,
            label: getLifeStageLabel(key),
            records: records.filter(
              (r) => normalizeLifeStage(r.life_stage) === key
            ),
          })),
        };
      });
  }, [filtered]);

  const stageOptions = useMemo<FilterOption[]>(() => {
    const keys = sortLifeStageKeys([
      ...new Set(items.map((i) => normalizeLifeStage(i.life_stage))),
    ]);
    return [
      { value: "all", label: "All Chapters" },
      ...keys.map((k) => ({ value: k, label: getLifeStageLabel(k) })),
    ];
  }, [items]);

  const areaOptions = useMemo<FilterOption[]>(() => {
    const keys = [...new Set(items.map((i) => normalizeProgressArea(i.progress_area)))];
    return [
      { value: "all", label: "All Themes" },
      ...keys.map((k) => ({ value: k, label: getProgressAreaLabel(k) })),
    ];
  }, [items]);

  const memoryOptions = useMemo<FilterOption[]>(() => {
    const keys = [...new Set(items.map((i) => normalizeMemoryType(i.memory_type)))];
    return [
      { value: "all", label: "All Types" },
      ...keys.map((k) => ({ value: k, label: getMemoryTypeLabel(k) })),
    ];
  }, [items]);

  const isFiltering = stage !== "all" || area !== "all" || memory !== "all";
  const proofCount = filtered.filter((i) => i.proof_url).length;

  if (loading) return <Loading label="Building your timeline..." />;

  return (
    <Screen
      refreshing={refreshing}
      onRefresh={() => {
        setRefreshing(true);
        load(true);
      }}
    >
      <Header
        eyebrow="Origin to today"
        title="Timeline"
        subtitle="Your story, told chapter by chapter."
      />

      {error ? (
        <View className="mb-4 rounded-2xl border border-danger/20 bg-danger/10 px-4 py-3">
          <Text className="text-sm text-danger">{error}</Text>
        </View>
      ) : null}

      {items.length === 0 ? (
        <EmptyState
          icon="git-branch-outline"
          title="Your timeline is empty"
          message="Add moments to see your life unfold in chapters."
          actionLabel="Add a moment"
          onAction={() => router.push("/(app)/achievements/new")}
        />
      ) : (
        <>
          <View className="mb-4 flex-row gap-3">
            <StatTile value={filtered.length} label="Records" />
            <StatTile value={proofCount} label="Proofs" color="#34d399" />
            <StatTile value={chapters.length} label="Chapters" color="#a78bfa" />
          </View>

          <View className="mb-4 flex-row rounded-2xl border border-white/10 bg-white/5 p-1">
            {(["chapters", "years"] as ViewMode[]).map((mode) => (
              <Pressable
                key={mode}
                onPress={() => setView(mode)}
                className={`flex-1 items-center rounded-xl py-2 ${
                  view === mode ? "bg-primary" : ""
                }`}
              >
                <Text
                  className={`text-xs font-bold ${
                    view === mode ? "text-bg" : "text-muted"
                  }`}
                >
                  {mode === "chapters" ? "Journey Chapters" : "By Year"}
                </Text>
              </Pressable>
            ))}
          </View>

          <FilterPills options={stageOptions} value={stage} onChange={setStage} />
          <FilterPills options={areaOptions} value={area} onChange={setArea} />
          <FilterPills options={memoryOptions} value={memory} onChange={setMemory} />
          {isFiltering ? (
            <Pressable
              onPress={() => {
                setStage("all");
                setArea("all");
                setMemory("all");
              }}
              className="mb-3"
            >
              <Text className="text-xs font-bold text-primary">Clear filters</Text>
            </Pressable>
          ) : null}

          {filtered.length === 0 ? (
            <EmptyState
              icon="funnel-outline"
              title="No records match"
              message="Try adjusting or clearing your filters."
            />
          ) : view === "chapters" ? (
            chapters.map((chapter) => (
              <View key={chapter.key} className="mb-8">
                <View className="mb-3 flex-row items-center gap-2.5">
                  <View
                    className="h-3 w-3 rounded-full"
                    style={{ backgroundColor: chapter.color }}
                  />
                  <Text className="text-xl font-black text-ink">{chapter.label}</Text>
                  {chapter.yearSpan ? (
                    <Text className="text-xs text-muted">· {chapter.yearSpan}</Text>
                  ) : null}
                </View>
                <Text className="mb-4 text-sm leading-5 text-muted">
                  {chapter.chapterIntro}
                </Text>
                {chapter.years.map((yearGroup) => (
                  <View key={yearGroup.year} className="mb-2">
                    <Text className="mb-2 text-sm font-extrabold text-primary">
                      {yearGroup.year}
                    </Text>
                    {yearGroup.items.map((item) => (
                      <AchievementCard
                        key={item.id}
                        item={item}
                        showVisibility
                        showProgress
                        onPress={() =>
                          router.push(`/(app)/achievements/${item.id}`)
                        }
                      />
                    ))}
                  </View>
                ))}
              </View>
            ))
          ) : (
            yearGroups.map((group) => (
              <View key={group.year} className="mb-8">
                <Text className="mb-3 text-2xl font-black text-ink">{group.year}</Text>
                {group.stages.map((s) => (
                  <View key={s.key} className="mb-3">
                    <Text className="mb-2 text-sm font-extrabold text-primary">
                      {s.label}
                    </Text>
                    {s.records.map((item) => (
                      <AchievementCard
                        key={item.id}
                        item={item}
                        showVisibility
                        showProgress
                        onPress={() =>
                          router.push(`/(app)/achievements/${item.id}`)
                        }
                      />
                    ))}
                  </View>
                ))}
              </View>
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
        </>
      )}
    </Screen>
  );
}
