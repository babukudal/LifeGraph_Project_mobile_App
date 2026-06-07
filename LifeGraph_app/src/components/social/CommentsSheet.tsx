import { Ionicons } from "@expo/vector-icons";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";

import { useAuth } from "@/context/auth";
import {
  formatReflectionTime,
  getReflectionLabel,
  getReflectionPlaceholder,
  isMissingCommentsTable,
  mapCommentRows,
  validateCommentBody,
  type CommentItem,
  type CommentRow,
} from "@/lib/commentEngine";
import { supabase } from "@/lib/supabase";

type Props = { achievementId: string };

/** Reflections (comments) backed by `achievement_comments`. */
export function CommentsSheet({ achievementId }: Props) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [count, setCount] = useState(0);
  const [items, setItems] = useState<CommentItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [body, setBody] = useState("");
  const [error, setError] = useState("");
  const [placeholder] = useState(getReflectionPlaceholder());

  useEffect(() => {
    let cancelled = false;
    supabase
      .from("achievement_comments")
      .select("id", { count: "exact", head: true })
      .eq("achievement_id", achievementId)
      .then(({ count }) => {
        if (!cancelled) setCount(count || 0);
      });
    return () => {
      cancelled = true;
    };
  }, [achievementId]);

  const loadComments = useCallback(async () => {
    setLoading(true);
    setError("");
    const { data, error: fetchError } = await supabase
      .from("achievement_comments")
      .select("id, body, created_at, user_id, achievement_id, profiles:user_id (full_name, username)")
      .eq("achievement_id", achievementId)
      .order("created_at", { ascending: true })
      .limit(30);
    if (fetchError) {
      if (!isMissingCommentsTable(fetchError)) setError("Could not load reflections.");
    } else {
      const mapped = mapCommentRows((data as unknown as CommentRow[]) || []);
      setItems(mapped);
      setCount(mapped.length);
    }
    setLoading(false);
  }, [achievementId]);

  function openSheet() {
    setOpen(true);
    loadComments();
  }

  async function submit() {
    if (!user) return;
    const validation = validateCommentBody(body);
    if (!validation.ok) {
      setError(validation.error);
      return;
    }
    setError("");
    const { data, error: insertError } = await supabase
      .from("achievement_comments")
      .insert([
        { achievement_id: achievementId, user_id: user.id, body: validation.value },
      ])
      .select("id, body, created_at, user_id, achievement_id, profiles:user_id (full_name, username)")
      .single();
    if (insertError) {
      setError("Could not share reflection.");
      return;
    }
    const [mapped] = mapCommentRows([data as unknown as CommentRow]);
    setItems((prev) => [...prev, mapped]);
    setCount((c) => c + 1);
    setBody("");
  }

  async function remove(id: string) {
    if (!user) return;
    const prev = items;
    setItems((list) => list.filter((c) => c.id !== id));
    setCount((c) => Math.max(0, c - 1));
    const { error: deleteError } = await supabase
      .from("achievement_comments")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);
    if (deleteError) {
      setItems(prev);
      setCount(prev.length);
    }
  }

  return (
    <>
      <Pressable onPress={openSheet} className="flex-row items-center gap-1.5" hitSlop={8}>
        <Ionicons name="chatbubble-outline" size={17} color="#94a3b8" />
        <Text className="text-xs font-bold text-muted">{getReflectionLabel(count)}</Text>
      </Pressable>

      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <View className="flex-1 justify-end bg-black/60">
          <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined}>
            <View className="max-h-[80%] rounded-t-3xl border-t border-white/10 bg-surface pb-8 pt-3">
              <View className="mb-2 items-center">
                <View className="h-1 w-10 rounded-full bg-white/20" />
              </View>
              <View className="flex-row items-center justify-between px-5 pb-3">
                <Text className="text-lg font-black text-ink">Reflections</Text>
                <Pressable onPress={() => setOpen(false)} hitSlop={8}>
                  <Ionicons name="close" size={22} color="#94a3b8" />
                </Pressable>
              </View>

              <ScrollView className="px-5" style={{ maxHeight: 360 }}>
                {loading ? (
                  <ActivityIndicator color="#22d3ee" className="my-8" />
                ) : items.length === 0 ? (
                  <Text className="my-8 text-center text-sm text-muted">
                    No reflections yet. Be the first to encourage this moment.
                  </Text>
                ) : (
                  items.map((c) => (
                    <View key={c.id} className="mb-4 flex-row gap-3">
                      <View className="h-9 w-9 items-center justify-center rounded-full bg-primary/20">
                        <Text className="text-xs font-extrabold uppercase text-primary">
                          {c.authorName.slice(0, 2)}
                        </Text>
                      </View>
                      <View className="flex-1">
                        <View className="flex-row items-center justify-between">
                          <Text className="text-sm font-bold text-ink">{c.authorName}</Text>
                          <Text className="text-[11px] text-muted">
                            {formatReflectionTime(c.timestamp)}
                          </Text>
                        </View>
                        <Text className="mt-0.5 text-sm leading-5 text-ink/85">{c.body}</Text>
                        {user?.id === c.userId ? (
                          <Pressable onPress={() => remove(c.id)} hitSlop={6}>
                            <Text className="mt-1 text-[11px] font-bold text-danger">Delete</Text>
                          </Pressable>
                        ) : null}
                      </View>
                    </View>
                  ))
                )}
              </ScrollView>

              {error ? (
                <Text className="px-5 pb-2 text-xs font-semibold text-danger">{error}</Text>
              ) : null}

              <View className="flex-row items-end gap-2 px-5 pt-2">
                <TextInput
                  className="flex-1 rounded-2xl border border-white/10 bg-black/30 px-4 py-3 text-[15px] text-ink"
                  placeholder={placeholder}
                  placeholderTextColor="#475569"
                  value={body}
                  onChangeText={setBody}
                  multiline
                />
                <Pressable
                  onPress={submit}
                  className="h-11 w-11 items-center justify-center rounded-2xl bg-primary"
                >
                  <Ionicons name="send" size={18} color="#070a14" />
                </Pressable>
              </View>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </>
  );
}
