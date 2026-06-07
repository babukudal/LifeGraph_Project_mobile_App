import { Ionicons } from "@expo/vector-icons";
import { Pressable, Share, Text } from "react-native";

import { API_BASE_URL } from "@/lib/env";

type Props = {
  /** Path on the web app to share, e.g. /u/username */
  path: string;
  message?: string;
  label?: string;
};

/** Shares a LifeGraph link via the native share sheet (mirrors web ShareButton). */
export function ShareButton({ path, message, label }: Props) {
  const base = API_BASE_URL || "https://lifegraph.app";
  const url = `${base}${path}`;

  async function onShare() {
    try {
      await Share.share({
        message: message ? `${message}\n${url}` : url,
        url,
      });
    } catch {
      // user dismissed the share sheet
    }
  }

  return (
    <Pressable onPress={onShare} className="flex-row items-center gap-1.5" hitSlop={8}>
      <Ionicons name="share-outline" size={17} color="#94a3b8" />
      <Text className="text-xs font-bold text-muted">{label ?? "Share"}</Text>
    </Pressable>
  );
}
