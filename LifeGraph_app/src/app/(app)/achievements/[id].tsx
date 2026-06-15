import { Ionicons } from "@expo/vector-icons";
import DateTimePicker from "@react-native-community/datetimepicker";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Alert, Platform, Pressable, Text, View } from "react-native";

import { ProofImage } from "@/components/ProofImage";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Loading } from "@/components/ui/Loading";
import { Picker } from "@/components/ui/Picker";
import { Screen } from "@/components/ui/Screen";
import { useAuth } from "@/context/auth";
import { getErrorMessage } from "@/lib/errorMessage";
import { formatDate, toISODate } from "@/lib/format";
import { getLifeStageColor, getLifeStageLabel } from "@/lib/lifeStages";
import { getMemoryTypeLabel } from "@/lib/memoryEngine";
import { getProgressAreaLabel } from "@/lib/progressAreas";
import { deleteProof, pickImage, uploadProof, type PickedImage } from "@/lib/storage";
import { supabase } from "@/lib/supabase";
import { RECORD_VISIBILITY, getVisibilityDescription } from "@/lib/visibilityEngine";
import type { Achievement } from "@/types";

const TYPE_OPTIONS = [
  { value: "certificate", label: "Certificate" },
  { value: "award", label: "Award" },
  { value: "project", label: "Project" },
  { value: "skill", label: "Skill" },
  { value: "event", label: "Event" },
  { value: "memory", label: "Memory" },
  { value: "milestone", label: "Milestone" },
];

export default function AchievementDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const router = useRouter();
  const [item, setItem] = useState<Achievement | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({
    title: "",
    type: "",
    description: "",
    date: toISODate(new Date()),
  });
  const [showDate, setShowDate] = useState(false);
  const [editProofImage, setEditProofImage] = useState<PickedImage | null>(null);

  const load = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from("achievements")
        .select(
          "id, title, type, description, date, proof_url, proof_thumb_url, proof_medium_url, visibility, proof_visibility, is_featured, created_at, life_stage, progress_area, memory_type, user_id"
        )
        .eq("id", id)
        .single();
      if (error) throw error;
      setItem(data as Achievement);
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  async function update(patch: Partial<Achievement>) {
    if (!item) return;
    setSaving(true);
    const prev = item;
    setItem({ ...item, ...patch });
    const { error } = await supabase
      .from("achievements")
      .update(patch)
      .eq("id", item.id);
    if (error) {
      setItem(prev);
      setError(getErrorMessage(error));
    }
    setSaving(false);
  }

  function startEdit() {
    if (!item) return;
    setDraft({
      title: item.title || "",
      type: item.type || "",
      description: item.description || "",
      date: item.date || toISODate(new Date()),
    });
    setEditing(true);
    setEditProofImage(null);
  }

  async function onPickEditProof() {
    try {
      const picked = await pickImage();
      if (picked) setEditProofImage(picked);
    } catch (e) {
      setError(getErrorMessage(e));
    }
  }

  async function saveEdit() {
    if (!draft.title.trim()) {
      setError("Title is required.");
      return;
    }
    if (!user || !item) return;

    setSaving(true);
    setError("");

    try {
      const patch: Partial<Achievement> = {
        title: draft.title.trim(),
        type: draft.type || null,
        description: draft.description.trim() || null,
        date: draft.date,
      };

      if (editProofImage) {
        const uploaded = await uploadProof(editProofImage, user.id);
        patch.proof_url = uploaded.path;
        patch.proof_thumb_url = uploaded.proof_thumb_url ?? null;
        patch.proof_medium_url = uploaded.proof_medium_url ?? null;
        patch.proof_visibility = item.proof_visibility || "private";
      }

      await update(patch);
      setEditProofImage(null);
      setEditing(false);
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  function confirmDelete() {
    Alert.alert("Delete moment", "This permanently removes this record.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          if (!item) return;
          setSaving(true);
          try {
            if (item.proof_url) {
              try {
                await deleteProof(item.proof_url);
              } catch {
                // best-effort proof cleanup
              }
            }
            const { error } = await supabase
              .from("achievements")
              .delete()
              .eq("id", item.id);
            if (error) throw error;
            router.replace("/(app)/achievements");
          } catch (e) {
            setError(getErrorMessage(e));
            setSaving(false);
          }
        },
      },
    ]);
  }

  if (loading) return <Loading />;
  if (!item) {
    return (
      <Screen>
        <Text className="mt-20 text-center text-muted">
          {error || "Moment not found."}
        </Text>
      </Screen>
    );
  }

  const isOwner = user?.id === item.user_id;
  const hasProof = !!(item.proof_url || item.proof_medium_url);

  return (
    <Screen>
      <View className="mb-5 mt-2 flex-row items-center justify-between">
        <Pressable
          onPress={() => router.back()}
          className="h-10 w-10 items-center justify-center rounded-2xl bg-white/5"
        >
          <Ionicons name="chevron-back" size={20} color="#f8fafc" />
        </Pressable>
        {isOwner ? (
          <View className="flex-row gap-2">
            <Pressable
              onPress={() => (editing ? setEditing(false) : startEdit())}
              className="h-10 w-10 items-center justify-center rounded-2xl bg-white/5"
            >
              <Ionicons
                name={editing ? "close" : "create-outline"}
                size={18}
                color="#f8fafc"
              />
            </Pressable>
            <Pressable
              onPress={confirmDelete}
              className="h-10 w-10 items-center justify-center rounded-2xl bg-danger/10"
            >
              <Ionicons name="trash-outline" size={18} color="#f87171" />
            </Pressable>
          </View>
        ) : null}
      </View>

      {hasProof ? (
        <View className="mb-5">
          <ProofImage
            path={item.proof_url}
            preferUrl={item.proof_medium_url || null}
            height={240}
          />
        </View>
      ) : null}

      <View className="mb-3 flex-row flex-wrap gap-2">
        <Badge
          label={getLifeStageLabel(item.life_stage)}
          color={getLifeStageColor(item.life_stage)}
        />
        <Badge label={getMemoryTypeLabel(item.memory_type)} color="#a78bfa" />
        {item.is_featured ? <Badge label="Featured" color="#fbbf24" /> : null}
      </View>

      {editing ? (
        <View className="gap-4">
          <Input
            label="Title"
            value={draft.title}
            onChangeText={(t) => setDraft((d) => ({ ...d, title: t }))}
            placeholder="What did you accomplish?"
          />
          <Picker
            label="Type"
            value={draft.type}
            onChange={(v) => setDraft((d) => ({ ...d, type: v }))}
            options={TYPE_OPTIONS}
            placeholder="Select a type"
          />
          <View>
            <Text className="mb-2 text-xs font-extrabold uppercase tracking-widest text-muted">
              Date
            </Text>
            <Pressable
              onPress={() => setShowDate(true)}
              className="flex-row items-center justify-between rounded-2xl border border-white/10 bg-black/30 px-4 py-3.5"
            >
              <Text className="text-[15px] text-ink">{formatDate(draft.date)}</Text>
              <Ionicons name="calendar-outline" size={18} color="#94a3b8" />
            </Pressable>
            {showDate ? (
              <DateTimePicker
                value={new Date(draft.date)}
                mode="date"
                display={Platform.OS === "ios" ? "spinner" : "default"}
                onChange={(_, selected) => {
                  setShowDate(Platform.OS === "ios");
                  if (selected)
                    setDraft((d) => ({ ...d, date: toISODate(selected) }));
                }}
              />
            ) : null}
          </View>
          <Input
            label="Description"
            value={draft.description}
            onChangeText={(t) => setDraft((d) => ({ ...d, description: t }))}
            placeholder="Tell the story behind this moment"
            multiline
          />
          {!hasProof || editProofImage ? (
            <Card className="p-4">
              <Text className="mb-2 text-xs font-extrabold uppercase tracking-widest text-muted">
                {hasProof ? "Replace proof" : "Attach proof"}
              </Text>
              {editProofImage ? (
                <Text className="mb-3 text-sm text-primary">
                  Selected: {editProofImage.fileName}
                </Text>
              ) : (
                <Text className="mb-3 text-sm text-muted">
                  Add a certificate or photo so this moment is proof-backed.
                </Text>
              )}
              <Button
                label={editProofImage ? "Change image" : "Choose proof image"}
                variant="secondary"
                onPress={onPickEditProof}
              />
            </Card>
          ) : null}
          <Button label="Save changes" loading={saving} onPress={saveEdit} />
        </View>
      ) : (
        <>
          <Text className="text-3xl font-black leading-9 text-ink">{item.title}</Text>
          <View className="mt-2 flex-row items-center gap-1.5">
            <Ionicons name="calendar-outline" size={14} color="#64748b" />
            <Text className="text-sm text-muted">{formatDate(item.date)}</Text>
            <Text className="text-sm text-muted">
              {" "}· {getProgressAreaLabel(item.progress_area)}
            </Text>
          </View>

          {item.description ? (
            <Text className="mt-4 text-base leading-7 text-ink/90">
              {item.description}
            </Text>
          ) : null}
        </>
      )}

      {error ? (
        <View className="mt-4 rounded-2xl border border-danger/20 bg-danger/10 px-4 py-3">
          <Text className="text-sm text-danger">{error}</Text>
        </View>
      ) : null}

      {isOwner && !editing ? (
        <View className="mt-8 gap-4">
          <Text className="text-base font-extrabold text-ink">Manage</Text>
          <Picker
            label="Record visibility"
            value={item.visibility || RECORD_VISIBILITY.PRIVATE}
            onChange={(v) => update({ visibility: v })}
            options={[
              { value: RECORD_VISIBILITY.PRIVATE, label: "Private — only you" },
              { value: RECORD_VISIBILITY.UNLISTED, label: "Link only — portfolio" },
              { value: RECORD_VISIBILITY.PUBLIC, label: "Public — community" },
            ]}
          />
          <Text className="-mt-2 text-xs text-muted">
            {getVisibilityDescription(item.visibility)}
          </Text>

          <Card className="flex-row items-center justify-between p-4">
            <Text className="font-bold text-ink">
              {item.is_featured ? "Featured record" : "Feature this record"}
            </Text>
            <Button
              label={item.is_featured ? "Unfeature" : "Feature"}
              variant="secondary"
              fullWidth={false}
              onPress={() => update({ is_featured: !item.is_featured })}
            />
          </Card>
          {saving ? (
            <Text className="text-center text-xs text-muted">Saving...</Text>
          ) : null}
        </View>
      ) : null}
    </Screen>
  );
}
