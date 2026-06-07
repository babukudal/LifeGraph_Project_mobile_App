import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";

import { MemoryModal } from "@/components/MemoryModal";
import { ProofImage } from "@/components/ProofImage";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { FilterPills, type FilterOption } from "@/components/ui/FilterPills";
import { Loading } from "@/components/ui/Loading";
import { Screen } from "@/components/ui/Screen";
import { SearchBar } from "@/components/ui/SearchBar";
import { StatTile } from "@/components/ui/StatTile";
import { useAuth } from "@/context/auth";
import { getErrorMessage } from "@/lib/errorMessage";
import { formatDate } from "@/lib/format";
import { getLifeStageLabel, normalizeLifeStage } from "@/lib/lifeStages";
import {
  analyzeMemoryArchive,
  getMemoryTypeLabel,
  groupRecordsIntoCollections,
  normalizeMemoryType,
} from "@/lib/memoryEngine";
import { QUERY_LIMITS } from "@/lib/queryLimits";
import { supabase } from "@/lib/supabase";
import type { Achievement } from "@/types";

type ViewMode = "cinematic" | "archive";

export default function MemoriesScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const [items, setItems] = useState<Achievement[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [view, setView] = useState<ViewMode>("cinematic");
  const [search, setSearch] = useState("");
  const [stage, setStage] = useState("all");
  const [memory, setMemory] = useState("all");
  const [visibleCount, setVisibleCount] = useState<number>(
    QUERY_LIMITS.memoryGalleryVisible
  );
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [selected, setSelected] = useState<Achievement | null>(null);

  async function fetchPage(from: number) {
    if (!user) return [] as Achievement[];
    const to = from + QUERY_LIMITS.memories - 1;
    const { data, error } = await supabase
      .from("achievements")
      .select(
        "id, title, description, date, proof_url, proof_thumb_url, proof_medium_url, life_stage, memory_type, is_featured, visibility, proof_visibility, progress_area, type, user_id"
      )
      .eq("user_id", user.id)
      .not("proof_url", "is", null)
      .order("date", { ascending: false })
      .range(from, to);
    if (error) throw error;
    const batch = ((data as Achievement[]) || []).filter((a) => a.proof_url);
    setHasMore(((data as Achievement[]) || []).length === QUERY_LIMITS.memories);
    return batch;
  }

  const load = useCallback(async () => {
    if (!user) return;
    setError("");
    try {
      const batch = await fetchPage(0);
      setItems(batch);
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  async function loadMoreFromDb() {
    setLoadingMore(true);
    try {
      const batch = await fetchPage(items.length);
      setItems((prev) => [...prev, ...batch]);
      setVisibleCount((c) => c + QUERY_LIMITS.memoryGalleryVisible);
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
    return items.filter((item) => {
      if (stage !== "all" && normalizeLifeStage(item.life_stage) !== stage)
        return false;
      if (memory !== "all" && normalizeMemoryType(item.memory_type) !== memory)
        return false;
      if (!q) return true;
      return [item.title, item.description, item.type]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [items, search, stage, memory]);

  const insights = useMemo(() => analyzeMemoryArchive(filtered), [filtered]);
  const collections = useMemo(
    () => groupRecordsIntoCollections(filtered),
    [filtered]
  );

  const stageOptions = useMemo<FilterOption[]>(() => {
    const keys = [...new Set(items.map((i) => normalizeLifeStage(i.life_stage)))];
    return [
      { value: "all", label: "All Stages" },
      ...keys.map((k) => ({ value: k, label: getLifeStageLabel(k) })),
    ];
  }, [items]);

  const memoryOptions = useMemo<FilterOption[]>(() => {
    const keys = [...new Set(items.map((i) => normalizeMemoryType(i.memory_type)))];
    return [
      { value: "all", label: "All Types" },
      ...keys.map((k) => ({ value: k, label: getMemoryTypeLabel(k) })),
    ];
  }, [items]);

  const isFiltering =
    search.trim() !== "" || stage !== "all" || memory !== "all";

  if (loading) return <Loading label="Opening your gallery..." />;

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
            Visual archive
          </Text>
          <Text className="text-2xl font-black text-ink">Memories</Text>
        </View>
      </View>

      {error ? (
        <View className="mb-4 rounded-2xl border border-danger/20 bg-danger/10 px-4 py-3">
          <Text className="text-sm text-danger">{error}</Text>
        </View>
      ) : null}

      {items.length === 0 ? (
        <EmptyState
          icon="images-outline"
          title="No proof images yet"
          message="Attach photos to your moments and they'll appear in your gallery."
          actionLabel="Add a moment"
          onAction={() => router.push("/(app)/achievements/new")}
        />
      ) : (
        <>
          <View className="mb-4 flex-row gap-3">
            <StatTile value={insights.totalMoments} label="Moments" />
            <StatTile value={insights.proofBacked} label="Proofs" color="#34d399" />
            <StatTile
              value={insights.activeCollections}
              label="Collections"
              color="#a78bfa"
            />
          </View>

          <View className="mb-4 flex-row rounded-2xl border border-white/10 bg-white/5 p-1">
            {(["cinematic", "archive"] as ViewMode[]).map((mode) => (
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
                  {mode === "cinematic" ? "Cinematic" : "Archive Grid"}
                </Text>
              </Pressable>
            ))}
          </View>

          <SearchBar value={search} onChangeText={setSearch} placeholder="Search memories" />
          <FilterPills options={stageOptions} value={stage} onChange={setStage} />
          <FilterPills options={memoryOptions} value={memory} onChange={setMemory} />

          {filtered.length === 0 ? (
            <EmptyState
              icon="search-outline"
              title="No memories match"
              message="Try clearing your search or filters."
            />
          ) : view === "cinematic" ? (
            <>
              {insights.featuredMoment ? (
                <Pressable
                  onPress={() => setSelected(insights.featuredMoment)}
                  className="mb-6 overflow-hidden rounded-3xl border border-white/10 bg-card"
                >
                  <ProofImage
                    path={insights.featuredMoment.proof_url}
                    preferUrl={
                      insights.featuredMoment.proof_medium_url ||
                      insights.featuredMoment.proof_thumb_url ||
                      null
                    }
                    height={200}
                  />
                  <View className="p-4">
                    <Text className="text-[11px] font-extrabold uppercase tracking-[0.25em] text-primary">
                      Featured memory
                    </Text>
                    <Text className="mt-1 text-lg font-black text-ink">
                      {insights.featuredMoment.title}
                    </Text>
                    <Text className="text-xs text-muted">
                      {formatDate(insights.featuredMoment.date)}
                    </Text>
                  </View>
                </Pressable>
              ) : null}

              {collections.map((collection) => (
                <View key={collection.key} className="mb-7">
                  <View className="mb-1 flex-row items-center gap-2.5">
                    <View
                      className="h-3 w-3 rounded-full"
                      style={{ backgroundColor: collection.color }}
                    />
                    <Text className="text-lg font-black text-ink">
                      {collection.label}
                    </Text>
                    <Text className="text-xs text-muted">· {collection.items.length}</Text>
                  </View>
                  <Text className="mb-3 text-xs leading-5 text-muted">
                    {collection.tagline}
                  </Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ gap: 12, paddingRight: 8 }}
                  >
                    {collection.items.map((item) => (
                      <Pressable
                        key={item.id}
                        onPress={() => setSelected(item)}
                        className="w-52 overflow-hidden rounded-2xl border border-white/10 bg-card"
                      >
                        <ProofImage
                          path={item.proof_url}
                          preferUrl={item.proof_medium_url || item.proof_thumb_url || null}
                          height={130}
                        />
                        <View className="p-3">
                          <Text className="text-sm font-bold text-ink" numberOfLines={1}>
                            {item.title}
                          </Text>
                          <Text className="text-[11px] text-muted">
                            {formatDate(item.date)}
                          </Text>
                        </View>
                      </Pressable>
                    ))}
                  </ScrollView>
                </View>
              ))}
              {!isFiltering && hasMore ? (
                <Button
                  label="Load more memories"
                  variant="secondary"
                  loading={loadingMore}
                  onPress={loadMoreFromDb}
                />
              ) : null}
            </>
          ) : (
            <>
              <View className="flex-row flex-wrap justify-between">
                {filtered.slice(0, visibleCount).map((item) => (
                  <Pressable
                    key={item.id}
                    className="mb-3 w-[48%]"
                    onPress={() => setSelected(item)}
                  >
                    <ProofImage
                      path={item.proof_url}
                      preferUrl={item.proof_thumb_url || item.proof_medium_url || null}
                      height={130}
                    />
                    <Text className="mt-1.5 text-xs font-bold text-ink" numberOfLines={1}>
                      {item.title}
                    </Text>
                    <Text className="text-[11px] text-muted">{formatDate(item.date)}</Text>
                  </Pressable>
                ))}
              </View>
              {visibleCount < filtered.length ? (
                <Button
                  label="Load more memories"
                  variant="secondary"
                  onPress={() =>
                    setVisibleCount((c) => c + QUERY_LIMITS.memoryGalleryVisible)
                  }
                />
              ) : !isFiltering && hasMore ? (
                <Button
                  label="Load more memories"
                  variant="secondary"
                  loading={loadingMore}
                  onPress={loadMoreFromDb}
                />
              ) : null}
            </>
          )}
        </>
      )}

      <MemoryModal record={selected} onClose={() => setSelected(null)} />
    </Screen>
  );
}
