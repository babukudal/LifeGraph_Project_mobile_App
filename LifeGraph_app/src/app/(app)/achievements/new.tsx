import { Ionicons } from "@expo/vector-icons";
import DateTimePicker from "@react-native-community/datetimepicker";
import { Image } from "expo-image";
import { Stack, useRouter } from "expo-router";
import { useState } from "react";
import { Platform, Pressable, Switch, Text, View } from "react-native";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Picker } from "@/components/ui/Picker";
import { Screen } from "@/components/ui/Screen";
import { useAuth } from "@/context/auth";
import { improveAchievement, autofillFromProof } from "@/lib/api";
import { hasApiBackend } from "@/lib/env";
import { imageToAutofillPayload } from "@/lib/imageBase64";
import { ensureUserProfile } from "@/lib/ensureUserProfile";
import { getErrorMessage } from "@/lib/errorMessage";
import { formatDate, toISODate } from "@/lib/format";
import { LIFE_STAGES } from "@/lib/lifeStages";
import { MEMORY_TYPES } from "@/lib/memoryEngine";
import { PROGRESS_AREA_OPTIONS } from "@/lib/progressAreas";
import { pickImage, uploadProof, type PickedImage } from "@/lib/storage";
import { supabase } from "@/lib/supabase";
import { RECORD_VISIBILITY } from "@/lib/visibilityEngine";

const TYPE_OPTIONS = [
  { value: "certificate", label: "Certificate" },
  { value: "award", label: "Award" },
  { value: "project", label: "Project" },
  { value: "skill", label: "Skill" },
  { value: "event", label: "Event" },
  { value: "memory", label: "Memory" },
  { value: "milestone", label: "Milestone" },
];

export default function NewAchievementScreen() {
  const { user } = useAuth();
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [type, setType] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(toISODate(new Date()));
  const [showDate, setShowDate] = useState(false);

  const [lifeStage, setLifeStage] = useState("career");
  const [progressArea, setProgressArea] = useState("general");
  const [memoryType, setMemoryType] = useState("achievement");

  const [visibility, setVisibility] = useState<string>(RECORD_VISIBILITY.PRIVATE);
  const [proofVisibility, setProofVisibility] = useState("private");
  const [isFeatured, setIsFeatured] = useState(false);

  const [image, setImage] = useState<PickedImage | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [autofillLoading, setAutofillLoading] = useState(false);
  const [autofillApplied, setAutofillApplied] = useState(false);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState("");
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(
    null
  );

  async function onPickImage() {
    try {
      const picked = await pickImage();
      if (picked) {
        setImage(picked);
        setAutofillApplied(false);
      }
    } catch (e) {
      setMessage({ text: getErrorMessage(e), ok: false });
    }
  }

  async function onAutofillFromPhoto() {
    if (!image || autofillLoading) return;
    if (!hasApiBackend()) {
      setMessage({
        text: "Set EXPO_PUBLIC_API_BASE_URL to use auto-fill.",
        ok: false,
      });
      return;
    }

    setAutofillLoading(true);
    setMessage(null);
    try {
      const payload = await imageToAutofillPayload(image);
      const result = await autofillFromProof(payload);
      setTitle(result.title || title);
      setType(result.type || type);
      setDescription(result.description || description);
      if (result.date) setDate(result.date);
      if (result.lifeStage) setLifeStage(result.lifeStage);
      if (result.progressArea) setProgressArea(result.progressArea);
      if (result.memoryType) setMemoryType(result.memoryType);
      setAutofillApplied(true);
      setMessage({
        text:
          result.confidence === "high"
            ? "Fields auto-filled from your photo. Review before saving."
            : "Auto-fill applied — please review before saving.",
        ok: true,
      });
    } catch (e) {
      setMessage({ text: getErrorMessage(e, "Auto-fill failed."), ok: false });
    } finally {
      setAutofillLoading(false);
    }
  }

  async function onImprove() {
    if (!title && !description) {
      setMessage({ text: "Add a title or description first.", ok: false });
      return;
    }
    setAiLoading(true);
    try {
      const result = await improveAchievement({
        title,
        description,
        type,
        lifeStage,
        progressArea,
        memoryType,
      });
      setTitle(result.title || title);
      setDescription(result.description || description);
      setMessage({ text: "Improved with AI.", ok: true });
    } catch (e) {
      setMessage({ text: getErrorMessage(e, "AI request failed."), ok: false });
    } finally {
      setAiLoading(false);
    }
  }

  async function onSubmit() {
    if (saving) return;
    if (!title || !type || !date) {
      setMessage({ text: "Title, type, and date are required.", ok: false });
      return;
    }
    if (!user) return;

    if (autofillApplied && !image) {
      setMessage({
        text: "This moment was auto-filled from a photo — re-attach the proof image before saving.",
        ok: false,
      });
      return;
    }

    setSaving(true);
    setMessage(null);
    try {
      setStatus("Preparing your profile...");
      await ensureUserProfile(user);

      let proofUrl = "";
      let proofThumbUrl: string | null = null;
      let proofMediumUrl: string | null = null;

      if (image) {
        setStatus("Uploading evidence...");
        const uploaded = await uploadProof(image, user.id);
        proofUrl = uploaded.path;
        proofThumbUrl = uploaded.proof_thumb_url ?? null;
        proofMediumUrl = uploaded.proof_medium_url ?? null;
      }

      setStatus("Saving moment...");
      const { error } = await supabase.from("achievements").insert([
        {
          title,
          type,
          description,
          date,
          life_stage: lifeStage,
          progress_area: progressArea,
          memory_type: memoryType,
          visibility,
          proof_url: proofUrl,
          proof_thumb_url: proofThumbUrl,
          proof_medium_url: proofMediumUrl,
          proof_visibility: proofUrl ? proofVisibility : "private",
          is_featured: isFeatured,
          user_id: user.id,
        },
      ]);
      if (error) throw error;

      router.replace("/(app)/achievements");
    } catch (e) {
      setMessage({ text: getErrorMessage(e), ok: false });
    } finally {
      setSaving(false);
      setStatus("");
    }
  }

  return (
    <Screen>
      <Stack.Screen options={{ headerShown: false }} />
      <View className="mb-6 mt-2 flex-row items-center gap-3">
        <Pressable
          onPress={() => router.back()}
          className="h-10 w-10 items-center justify-center rounded-2xl bg-white/5"
        >
          <Ionicons name="chevron-back" size={20} color="#f8fafc" />
        </Pressable>
        <View className="flex-1">
          <Text className="text-xs font-extrabold uppercase tracking-[0.25em] text-primary">
            Your life story
          </Text>
          <Text className="text-2xl font-black text-ink">Capture a moment</Text>
        </View>
      </View>

      <View className="gap-5">
        <Input
          label="Title"
          placeholder="e.g. Finished 10th grade"
          value={title}
          onChangeText={setTitle}
        />

        <View className="flex-row gap-4">
          <View className="flex-1">
            <Picker
              label="Type"
              value={type}
              options={TYPE_OPTIONS}
              onChange={setType}
              placeholder="Select type"
            />
          </View>
          <View className="flex-1">
            <Text className="mb-2 text-xs font-extrabold uppercase tracking-widest text-muted">
              Date
            </Text>
            <Pressable
              onPress={() => setShowDate(true)}
              className="rounded-2xl border border-white/10 bg-black/30 px-4 py-3.5"
            >
              <Text className="text-[15px] text-ink">{formatDate(date)}</Text>
            </Pressable>
          </View>
        </View>

        {showDate ? (
          <DateTimePicker
            value={new Date(date)}
            mode="date"
            display={Platform.OS === "ios" ? "spinner" : "default"}
            themeVariant="dark"
            onChange={(_, selected) => {
              setShowDate(Platform.OS === "ios");
              if (selected) setDate(toISODate(selected));
            }}
          />
        ) : null}

        <Picker
          label="Life chapter"
          value={lifeStage}
          options={LIFE_STAGES.map((s) => ({ value: s.key, label: s.label }))}
          onChange={setLifeStage}
        />
        <Picker
          label="Growth theme"
          value={progressArea}
          options={PROGRESS_AREA_OPTIONS.map((a) => ({
            value: a.key,
            label: a.label,
          }))}
          onChange={setProgressArea}
        />
        <Picker
          label="Memory type"
          value={memoryType}
          options={MEMORY_TYPES.map((m) => ({ value: m.key, label: m.label }))}
          onChange={setMemoryType}
        />

        <Card className="p-4">
          <View className="mb-3 flex-row items-center justify-between">
            <Text className="text-xs font-extrabold uppercase tracking-widest text-muted">
              Your story
            </Text>
            {hasApiBackend() ? (
              <Pressable
                onPress={onImprove}
                disabled={aiLoading}
                className="flex-row items-center gap-1.5 rounded-xl border border-primary/20 bg-primary/10 px-3 py-1.5"
              >
                <Ionicons name="sparkles" size={13} color="#22d3ee" />
                <Text className="text-xs font-black text-primary">
                  {aiLoading ? "Improving..." : "Improve with AI"}
                </Text>
              </Pressable>
            ) : null}
          </View>
          <Input
            placeholder="How it felt, who was there, why it still matters..."
            value={description}
            onChangeText={setDescription}
            multiline
          />
        </Card>

        <Picker
          label="Record visibility"
          value={visibility}
          onChange={setVisibility}
          options={[
            { value: RECORD_VISIBILITY.PRIVATE, label: "Private — only you" },
            { value: RECORD_VISIBILITY.UNLISTED, label: "Link only — portfolio" },
            { value: RECORD_VISIBILITY.PUBLIC, label: "Public — community" },
          ]}
        />

        <Card className="p-4">
          <Text className="mb-3 text-xs font-extrabold uppercase tracking-widest text-muted">
            Evidence
          </Text>
          {image ? (
            <View className="mb-3">
              <Image
                source={{ uri: image.uri }}
                style={{ width: "100%", height: 180, borderRadius: 16 }}
                contentFit="cover"
              />
              <Pressable
                onPress={() => {
                  setImage(null);
                  setAutofillApplied(false);
                }}
                className="mt-2 flex-row items-center gap-1.5 self-start"
              >
                <Ionicons name="trash-outline" size={14} color="#f87171" />
                <Text className="text-xs font-bold text-danger">Remove</Text>
              </Pressable>
            </View>
          ) : null}
          <Button
            label={image ? "Change image" : "Attach proof image"}
            variant="secondary"
            icon={<Ionicons name="image-outline" size={18} color="#f8fafc" />}
            onPress={onPickImage}
          />
          {image && hasApiBackend() ? (
            <View className="mt-3">
              <Button
                label={
                  autofillLoading ? "Reading your certificate…" : "Auto-fill from photo"
                }
                variant="secondary"
                loading={autofillLoading}
                icon={<Ionicons name="sparkles" size={18} color="#22d3ee" />}
                onPress={onAutofillFromPhoto}
              />
            </View>
          ) : null}
          {image ? (
            <View className="mt-4">
              <Picker
                label="Evidence visibility"
                value={proofVisibility}
                onChange={setProofVisibility}
                options={[
                  { value: "private", label: "Private" },
                  { value: "public", label: "Public" },
                ]}
              />
            </View>
          ) : null}
        </Card>

        <Card className="flex-row items-center justify-between p-4">
          <View className="flex-1 pr-3">
            <Text className="text-sm font-extrabold text-ink">
              Feature this record
            </Text>
            <Text className="mt-1 text-xs leading-4 text-muted">
              Featured records appear at the top of your public portfolio.
            </Text>
          </View>
          <Switch
            value={isFeatured}
            onValueChange={setIsFeatured}
            trackColor={{ true: "#22d3ee", false: "#334155" }}
            thumbColor="#f8fafc"
          />
        </Card>

        {message ? (
          <View
            className={`rounded-2xl border px-4 py-3 ${
              message.ok
                ? "border-success/20 bg-success/10"
                : "border-danger/20 bg-danger/10"
            }`}
          >
            <Text
              className={`text-sm font-semibold ${
                message.ok ? "text-success" : "text-danger"
              }`}
            >
              {message.text}
            </Text>
          </View>
        ) : null}

        <Button
          label={saving ? status || "Saving..." : "Save to my life story"}
          onPress={onSubmit}
          loading={saving}
        />
      </View>
    </Screen>
  );
}
