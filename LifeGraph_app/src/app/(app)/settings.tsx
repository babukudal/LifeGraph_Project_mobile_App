import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Alert, Pressable, Text, View } from "react-native";

import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Header } from "@/components/ui/Header";
import { Input } from "@/components/ui/Input";
import { Loading } from "@/components/ui/Loading";
import { Screen } from "@/components/ui/Screen";
import { useAuth } from "@/context/auth";
import { generatePortfolioSummary } from "@/lib/api";
import { hasApiBackend } from "@/lib/env";
import { getErrorMessage } from "@/lib/errorMessage";
import { pickImage, uploadAvatar } from "@/lib/storage";
import { supabase } from "@/lib/supabase";
import type { Achievement, Profile } from "@/types";

function NavRow({
  icon,
  label,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      className="flex-row items-center gap-3 border-b border-white/5 py-4"
    >
      <View className="h-9 w-9 items-center justify-center rounded-xl bg-white/5">
        <Ionicons name={icon} size={18} color="#22d3ee" />
      </View>
      <Text className="flex-1 text-[15px] font-semibold text-ink">{label}</Text>
      <Ionicons name="chevron-forward" size={18} color="#64748b" />
    </Pressable>
  );
}

export default function SettingsScreen() {
  const { user, signOut } = useAuth();
  const router = useRouter();

  const [profile, setProfile] = useState<Profile | null>(null);
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [bio, setBio] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(
    null
  );

  const load = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase
      .from("profiles")
      .select("id, full_name, username, bio, avatar_url")
      .eq("id", user.id)
      .single();
    if (data) {
      const p = data as Profile;
      setProfile(p);
      setFullName(p.full_name || "");
      setUsername(p.username || "");
      setBio(p.bio || "");
    }
    setLoading(false);
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  async function save() {
    if (!user) return;
    setSaving(true);
    setMessage(null);
    const { error } = await supabase
      .from("profiles")
      .update({ full_name: fullName, username: username.trim(), bio })
      .eq("id", user.id);
    if (error) {
      setMessage({ text: getErrorMessage(error), ok: false });
    } else {
      setMessage({ text: "Profile saved.", ok: true });
      setProfile((p) => (p ? { ...p, full_name: fullName, username, bio } : p));
    }
    setSaving(false);
  }

  async function onChangeAvatar() {
    if (!user) return;
    try {
      const picked = await pickImage();
      if (!picked) return;
      setUploading(true);
      const url = await uploadAvatar(picked, user.id);
      const { error } = await supabase
        .from("profiles")
        .update({ avatar_url: url })
        .eq("id", user.id);
      if (error) throw error;
      setProfile((p) => (p ? { ...p, avatar_url: url } : p));
      setMessage({ text: "Photo updated.", ok: true });
    } catch (e) {
      setMessage({ text: getErrorMessage(e), ok: false });
    } finally {
      setUploading(false);
    }
  }

  async function improveBio() {
    if (!user) return;
    setAiLoading(true);
    try {
      const { data } = await supabase
        .from("achievements")
        .select("title, description, type, date, life_stage, memory_type")
        .eq("user_id", user.id)
        .limit(40);
      const result = await generatePortfolioSummary({
        profile: { full_name: fullName, username, bio },
        achievements: (data as Achievement[]) || [],
      });
      if (result.summary) {
        setBio(result.summary);
        setMessage({ text: "Bio improved with AI.", ok: true });
      }
    } catch (e) {
      setMessage({ text: getErrorMessage(e, "AI request failed."), ok: false });
    } finally {
      setAiLoading(false);
    }
  }

  function confirmSignOut() {
    Alert.alert("Sign out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      { text: "Sign out", style: "destructive", onPress: () => signOut() },
    ]);
  }

  if (loading) return <Loading />;

  return (
    <Screen>
      <Header eyebrow="Identity" title="Profile" />

      <Card className="mb-6 items-center p-6">
        <Pressable onPress={onChangeAvatar} className="items-center">
          <Avatar name={fullName} uri={profile?.avatar_url} size={88} />
          <View className="-mt-6 ml-16 h-8 w-8 items-center justify-center rounded-full border-2 border-surface bg-primary">
            <Ionicons name="camera" size={15} color="#070a14" />
          </View>
        </Pressable>
        <Text className="mt-3 text-lg font-black text-ink">
          {fullName || "Your name"}
        </Text>
        {username ? (
          <Text className="text-sm text-muted">@{username}</Text>
        ) : null}
        {uploading ? (
          <Text className="mt-2 text-xs text-primary">Uploading...</Text>
        ) : null}
        {username ? (
          <Pressable
            onPress={() => router.push(`/u/${username}`)}
            className="mt-3 flex-row items-center gap-1.5 rounded-full bg-white/5 px-3 py-1.5"
          >
            <Ionicons name="globe-outline" size={13} color="#22d3ee" />
            <Text className="text-xs font-bold text-primary">
              View public profile
            </Text>
          </Pressable>
        ) : null}
      </Card>

      <View className="gap-5">
        <Input label="Full name" value={fullName} onChangeText={setFullName} />
        <Input
          label="Username"
          value={username}
          onChangeText={setUsername}
          autoCapitalize="none"
          hint="Your public profile lives at /u/username"
        />

        <View>
          <View className="mb-2 flex-row items-center justify-between">
            <Text className="text-xs font-extrabold uppercase tracking-widest text-muted">
              Bio
            </Text>
            {hasApiBackend() ? (
              <Pressable
                onPress={improveBio}
                disabled={aiLoading}
                className="flex-row items-center gap-1.5 rounded-xl border border-primary/20 bg-primary/10 px-3 py-1.5"
              >
                <Ionicons name="sparkles" size={13} color="#22d3ee" />
                <Text className="text-xs font-black text-primary">
                  {aiLoading ? "Writing..." : "Improve bio"}
                </Text>
              </Pressable>
            ) : null}
          </View>
          <Input value={bio} onChangeText={setBio} multiline />
        </View>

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

        <Button label="Save profile" onPress={save} loading={saving} />
      </View>

      <View className="mt-8">
        <Text className="mb-1 text-xs font-extrabold uppercase tracking-widest text-muted">
          More
        </Text>
        <NavRow
          icon="sparkles-outline"
          label="My life story"
          onPress={() => router.push("/(app)/story")}
        />
        <NavRow
          icon="images-outline"
          label="Memories gallery"
          onPress={() => router.push("/(app)/memories")}
        />
        <NavRow
          icon="analytics-outline"
          label="Portfolio analyzer"
          onPress={() => router.push("/(app)/analyzer")}
        />
        <NavRow
          icon="git-network-outline"
          label="Growth circle"
          onPress={() => router.push("/(app)/circle")}
        />
        <NavRow
          icon="heart-outline"
          label="Following"
          onPress={() => router.push("/(app)/following")}
        />
      </View>

      <View className="mt-8">
        <Button
          label="Sign out"
          variant="danger"
          icon={<Ionicons name="log-out-outline" size={18} color="#f87171" />}
          onPress={confirmSignOut}
        />
      </View>
      <View className="mt-6 items-center">
        <Text className="text-xs text-muted/60">LifeGraph · v1.0.0</Text>
      </View>
    </Screen>
  );
}
