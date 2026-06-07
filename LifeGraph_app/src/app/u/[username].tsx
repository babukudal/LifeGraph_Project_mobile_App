import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";

import { AchievementCard } from "@/components/AchievementCard";
import { FollowButton } from "@/components/FollowButton";
import { MemoryModal } from "@/components/MemoryModal";
import { ProofImage } from "@/components/ProofImage";
import { ShareButton } from "@/components/social/ShareButton";
import { Avatar } from "@/components/ui/Avatar";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { FilterPills, type FilterOption } from "@/components/ui/FilterPills";
import { Loading } from "@/components/ui/Loading";
import { Picker } from "@/components/ui/Picker";
import { Screen } from "@/components/ui/Screen";
import { SearchBar } from "@/components/ui/SearchBar";
import { StatTile } from "@/components/ui/StatTile";
import { getErrorMessage } from "@/lib/errorMessage";
import { formatDate } from "@/lib/format";
import { getMemoryTypeLabel, normalizeMemoryType } from "@/lib/memoryEngine";
import { QUERY_LIMITS } from "@/lib/queryLimits";
import { supabase } from "@/lib/supabase";
import { isPortfolioVisible } from "@/lib/visibilityEngine";
import type { Achievement, Profile } from "@/types";

type SortMode = "newest" | "oldest" | "title";

const SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "title", label: "Title A–Z" },
];

export default function PublicProfileScreen() {
  const { username } = useLocalSearchParams<{ username: string }>();
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [items, setItems] = useState<Achievement[]>([]);
  const [followers, setFollowers] = useState(0);
  const [following, setFollowing] = useState(0);
  const [celebrations, setCelebrations] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<SortMode>("newest");
  const [typeFilter, setTypeFilter] = useState("all");
  const [selected, setSelected] = useState<Achievement | null>(null);

  const load = useCallback(async () => {
    setError("");
    try {
      const { data: profileData, error: profileError } = await supabase
        .from("profiles")
        .select("id, full_name, username, bio, avatar_url")
        .eq("username", username)
        .maybeSingle();
      if (profileError) throw profileError;
      if (!profileData) {
        setError("Profile not found.");
        return;
      }
      const p = profileData as Profile;
      setProfile(p);

      const [achRes, followerRes, followingRes] = await Promise.all([
        supabase
          .from("achievements")
          .select(
            "id, title, type, description, date, proof_url, proof_thumb_url, proof_medium_url, visibility, proof_visibility, is_featured, life_stage, progress_area, memory_type, user_id"
          )
          .eq("user_id", p.id)
          .in("visibility", ["public", "unlisted"])
          .order("date", { ascending: false })
          .limit(QUERY_LIMITS.publicProfileRecords),
        supabase
          .from("follows")
          .select("follower_id", { count: "exact", head: true })
          .eq("following_id", p.id),
        supabase
          .from("follows")
          .select("following_id", { count: "exact", head: true })
          .eq("follower_id", p.id),
      ]);

      if (achRes.error) throw achRes.error;
      const records = (achRes.data as Achievement[]) || [];
      setItems(records);
      setFollowers(followerRes.count || 0);
      setFollowing(followingRes.count || 0);

      const recordIds = records.map((r) => r.id);
      if (recordIds.length > 0) {
        const { count } = await supabase
          .from("achievement_likes")
          .select("id", { count: "exact", head: true })
          .in("achievement_id", recordIds);
        setCelebrations(count || 0);
      } else {
        setCelebrations(0);
      }
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [username]);

  useEffect(() => {
    load();
  }, [load]);

  const visible = useMemo(
    () => items.filter((a) => isPortfolioVisible(a.visibility)),
    [items]
  );
  const featured = visible.filter((a) => a.is_featured);
  const proofCount = visible.filter((a) => a.proof_url).length;
  const publicProofs = useMemo(
    () =>
      visible.filter((a) => a.proof_url && a.proof_visibility === "public"),
    [visible]
  );

  const typeOptions = useMemo<FilterOption[]>(() => {
    const keys = [...new Set(visible.map((i) => normalizeMemoryType(i.memory_type)))];
    return [
      { value: "all", label: "All Types" },
      ...keys.map((k) => ({ value: k, label: getMemoryTypeLabel(k) })),
    ];
  }, [visible]);

  const timeline = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = visible.filter((item) => {
      if (typeFilter !== "all" && normalizeMemoryType(item.memory_type) !== typeFilter)
        return false;
      if (!q) return true;
      return [item.title, item.description, item.type]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
    list = [...list].sort((a, b) => {
      if (sort === "title") return a.title.localeCompare(b.title);
      const da = new Date(a.date).getTime();
      const db = new Date(b.date).getTime();
      return sort === "oldest" ? da - db : db - da;
    });
    return list;
  }, [visible, search, typeFilter, sort]);

  if (loading) return <Loading />;

  if (!profile) {
    return (
      <Screen>
        <Pressable
          onPress={() => router.back()}
          className="mb-6 mt-2 h-10 w-10 items-center justify-center rounded-2xl bg-white/5"
        >
          <Ionicons name="chevron-back" size={20} color="#f8fafc" />
        </Pressable>
        <EmptyState
          icon="person-outline"
          title="Profile not found"
          message={error || "This creator could not be found."}
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <Pressable
        onPress={() => router.back()}
        className="mb-5 mt-2 h-10 w-10 items-center justify-center rounded-2xl bg-white/5"
      >
        <Ionicons name="chevron-back" size={20} color="#f8fafc" />
      </Pressable>

      <Card className="mb-6 items-center p-6">
        <Avatar name={profile.full_name} uri={profile.avatar_url} size={88} />
        <Text className="mt-3 text-2xl font-black text-ink">
          {profile.full_name || "LifeGraph user"}
        </Text>
        {profile.username ? (
          <Text className="text-sm text-muted">@{profile.username}</Text>
        ) : null}
        {profile.bio ? (
          <Text className="mt-3 text-center text-sm leading-5 text-ink/80">
            {profile.bio}
          </Text>
        ) : null}
        <View className="mt-4 flex-row items-center gap-3">
          <FollowButton targetUserId={profile.id} />
          <ShareButton
            path={`/u/${profile.username ?? ""}`}
            message={`Check out ${profile.full_name || profile.username}'s growth portfolio on LifeGraph`}
          />
        </View>
      </Card>

      <View className="mb-4 flex-row gap-3">
        <StatTile value={visible.length} label="Public moments" />
        <StatTile value={proofCount} label="Proof-backed" color="#34d399" />
        <StatTile value={followers} label="Followers" color="#a78bfa" />
        <StatTile value={following} label="Following" color="#fbbf24" />
      </View>

      {celebrations > 0 ? (
        <Card className="mb-6 flex-row items-center gap-3">
          <View className="h-10 w-10 items-center justify-center rounded-2xl bg-[#fbbf24]/15">
            <Ionicons name="sparkles" size={18} color="#fbbf24" />
          </View>
          <Text className="flex-1 text-sm text-ink">
            <Text className="font-extrabold">{celebrations}</Text> celebration
            {celebrations === 1 ? "" : "s"} received across their journey
          </Text>
        </Card>
      ) : null}

      {error ? (
        <View className="mb-4 rounded-2xl border border-danger/20 bg-danger/10 px-4 py-3">
          <Text className="text-sm text-danger">{error}</Text>
        </View>
      ) : null}

      {visible.length === 0 ? (
        <EmptyState
          icon="lock-closed-outline"
          title="Nothing public yet"
          message="This creator hasn't shared any public moments."
        />
      ) : (
        <>
          {featured.length > 0 ? (
            <View className="mb-6">
              <Text className="mb-3 text-xl font-black text-ink">Featured</Text>
              {featured.map((item) => (
                <AchievementCard key={item.id} item={item} />
              ))}
            </View>
          ) : null}

          {publicProofs.length > 0 ? (
            <View className="mb-6">
              <Text className="mb-3 text-xl font-black text-ink">Proof gallery</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 12, paddingRight: 8 }}
              >
                {publicProofs.map((item) => (
                  <Pressable
                    key={item.id}
                    onPress={() => setSelected(item)}
                    className="w-40 overflow-hidden rounded-2xl border border-white/10 bg-card"
                  >
                    <ProofImage
                      path={item.proof_url}
                      preferUrl={item.proof_thumb_url || item.proof_medium_url || null}
                      height={120}
                    />
                    <Text
                      className="px-3 py-2 text-xs font-bold text-ink"
                      numberOfLines={1}
                    >
                      {item.title}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          ) : null}

          <Text className="mb-3 text-xl font-black text-ink">Growth journey</Text>
          <SearchBar
            value={search}
            onChangeText={setSearch}
            placeholder="Search this portfolio"
          />
          <View className="mb-3">
            <Picker
              value={sort}
              onChange={(v) => setSort(v as SortMode)}
              options={SORT_OPTIONS}
            />
          </View>
          <FilterPills options={typeOptions} value={typeFilter} onChange={setTypeFilter} />

          {timeline.length === 0 ? (
            <EmptyState
              icon="search-outline"
              title="No matching moments"
              message="Try clearing the search or filter."
            />
          ) : (
            timeline.map((item) => (
              <AchievementCard
                key={item.id}
                item={item}
                onPress={() => setSelected(item)}
              />
            ))
          )}
        </>
      )}

      <MemoryModal record={selected} onClose={() => setSelected(null)} />
    </Screen>
  );
}
