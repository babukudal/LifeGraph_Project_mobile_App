import { Ionicons } from "@expo/vector-icons";
import { Text, View } from "react-native";

import { ProofImage } from "@/components/ProofImage";
import { FeedInteractionBar } from "@/components/social/FeedInteractionBar";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { formatDate } from "@/lib/format";
import { getLifeStageColor, getLifeStageLabel } from "@/lib/lifeStages";
import { getMemoryTypeLabel } from "@/lib/memoryEngine";
import { getVisibilityLabel } from "@/lib/visibilityEngine";
import type { FeedAchievement } from "@/types";

type Props = {
  item: FeedAchievement;
  onPress?: () => void;
  showAuthor?: boolean;
  showVisibility?: boolean;
  interactions?: boolean;
  showProgress?: boolean;
};

function extractProgress(description?: string | null): number | null {
  if (!description) return null;
  const match = description.match(/(\d{1,3})\s*%/);
  if (!match) return null;
  const value = Number(match[1]);
  if (Number.isNaN(value)) return null;
  return Math.min(100, Math.max(0, value));
}

export function AchievementCard({
  item,
  onPress,
  showAuthor = false,
  showVisibility = false,
  interactions = false,
  showProgress = false,
}: Props) {
  const stageColor = getLifeStageColor(item.life_stage);
  const progress = showProgress ? extractProgress(item.description) : null;
  const hasProof = !!(item.proof_url || item.proof_medium_url);
  const proofViewable =
    hasProof && (showAuthor ? item.proof_visibility === "public" : true);

  return (
    <Card onPress={onPress} className="mb-4 p-0 overflow-hidden">
      {proofViewable ? (
        <ProofImage
          path={item.proof_url}
          preferUrl={item.proof_medium_url || item.proof_thumb_url || null}
          height={170}
        />
      ) : null}

      <View className="p-5">
        {showAuthor && item.profiles ? (
          <View className="mb-3 flex-row items-center gap-2.5">
            <Avatar
              name={item.profiles.full_name}
              uri={item.profiles.avatar_url}
              size={34}
            />
            <View className="flex-1">
              <Text className="text-sm font-bold text-ink" numberOfLines={1}>
                {item.profiles.full_name || "LifeGraph user"}
              </Text>
              {item.profiles.username ? (
                <Text className="text-xs text-muted">@{item.profiles.username}</Text>
              ) : null}
            </View>
          </View>
        ) : null}

        <View className="mb-2 flex-row flex-wrap items-center gap-2">
          <Badge label={getLifeStageLabel(item.life_stage)} color={stageColor} />
          <Badge label={getMemoryTypeLabel(item.memory_type)} color="#a78bfa" />
          {item.is_featured ? <Badge label="Featured" color="#fbbf24" /> : null}
          {showVisibility ? (
            <Badge label={getVisibilityLabel(item.visibility)} color="#94a3b8" />
          ) : null}
        </View>

        <Text className="text-lg font-extrabold leading-6 text-ink">
          {item.title}
        </Text>

        {item.description ? (
          <Text className="mt-1.5 text-sm leading-5 text-muted" numberOfLines={3}>
            {item.description}
          </Text>
        ) : null}

        <View className="mt-3 flex-row items-center gap-1.5">
          <Ionicons name="calendar-outline" size={13} color="#64748b" />
          <Text className="text-xs text-muted">{formatDate(item.date)}</Text>
          {hasProof ? (
            <View className="ml-2 flex-row items-center gap-1">
              <Ionicons name="shield-checkmark" size={13} color="#34d399" />
              <Text className="text-xs text-success">Proof-backed</Text>
            </View>
          ) : null}
        </View>

        {progress !== null ? (
          <View className="mt-3">
            <View className="mb-1 flex-row items-center justify-between">
              <Text className="text-[11px] font-bold uppercase tracking-wider text-muted">
                Journey progress
              </Text>
              <Text className="text-[11px] font-bold text-primary">{progress}%</Text>
            </View>
            <View className="h-2 overflow-hidden rounded-full bg-white/10">
              <View
                className="h-2 rounded-full bg-primary"
                style={{ width: `${progress}%` }}
              />
            </View>
          </View>
        ) : null}

        {interactions ? (
          <FeedInteractionBar
            achievementId={item.id}
            authorUserId={item.user_id}
            authorUsername={item.profiles?.username}
          />
        ) : null}
      </View>
    </Card>
  );
}
