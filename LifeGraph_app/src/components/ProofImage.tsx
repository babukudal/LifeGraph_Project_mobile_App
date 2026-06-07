import { Image } from "expo-image";
import { useEffect, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";

import { getSignedProofUrl } from "@/lib/proofUrls";

type Props = {
  path?: string | null;
  /** Prefer a pre-resolved thumb/medium URL when present (already absolute). */
  preferUrl?: string | null;
  height?: number;
  rounded?: string;
};

/** Renders a proof image, resolving a signed URL on demand. */
export function ProofImage({
  path,
  preferUrl,
  height = 180,
  rounded = "rounded-2xl",
}: Props) {
  const [url, setUrl] = useState<string | null>(preferUrl ?? null);
  const [loading, setLoading] = useState(!preferUrl);
  const isPdf = (path ?? "").toLowerCase().endsWith(".pdf");

  useEffect(() => {
    let cancelled = false;
    if (preferUrl) {
      setUrl(preferUrl);
      setLoading(false);
      return;
    }
    if (!path || isPdf) {
      setLoading(false);
      return;
    }
    setLoading(true);
    getSignedProofUrl(path).then((resolved) => {
      if (!cancelled) {
        setUrl(resolved);
        setLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [path, preferUrl, isPdf]);

  if (isPdf) {
    return (
      <View
        className={`items-center justify-center bg-white/5 ${rounded}`}
        style={{ height }}
      >
        <Text className="text-sm font-bold text-muted">PDF proof attached</Text>
      </View>
    );
  }

  if (loading) {
    return (
      <View
        className={`items-center justify-center bg-white/5 ${rounded}`}
        style={{ height }}
      >
        <ActivityIndicator color="#22d3ee" />
      </View>
    );
  }

  if (!url) {
    return (
      <View
        className={`items-center justify-center bg-white/5 ${rounded}`}
        style={{ height }}
      >
        <Text className="text-xs text-muted">Proof unavailable</Text>
      </View>
    );
  }

  return (
    <Image
      source={{ uri: url }}
      style={{ width: "100%", height, borderRadius: 16 }}
      contentFit="cover"
      transition={150}
    />
  );
}
