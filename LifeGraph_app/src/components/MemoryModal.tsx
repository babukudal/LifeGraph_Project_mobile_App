import { Ionicons } from "@expo/vector-icons";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";

import { ProofImage } from "@/components/ProofImage";
import { Badge } from "@/components/ui/Badge";
import { formatDate } from "@/lib/format";
import { getLifeStageColor, getLifeStageLabel } from "@/lib/lifeStages";
import { getMemoryTypeLabel } from "@/lib/memoryEngine";
import type { Achievement } from "@/types";

type Props = {
  record: Achievement | null;
  onClose: () => void;
};

export function MemoryModal({ record, onClose }: Props) {
  return (
    <Modal
      visible={!!record}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View className="flex-1 justify-center bg-black/80 px-5">
        {record ? (
          <View className="overflow-hidden rounded-3xl border border-white/10 bg-surface">
            <View className="relative">
              {record.proof_url ? (
                <ProofImage
                  path={record.proof_url}
                  preferUrl={record.proof_medium_url || record.proof_thumb_url || null}
                  height={260}
                />
              ) : (
                <View className="h-16" />
              )}
              <Pressable
                onPress={onClose}
                className="absolute right-3 top-3 h-9 w-9 items-center justify-center rounded-full bg-black/60"
              >
                <Ionicons name="close" size={20} color="#f8fafc" />
              </Pressable>
            </View>
            <ScrollView className="max-h-64 p-5">
              <View className="mb-2 flex-row flex-wrap gap-2">
                <Badge
                  label={getLifeStageLabel(record.life_stage)}
                  color={getLifeStageColor(record.life_stage)}
                />
                <Badge label={getMemoryTypeLabel(record.memory_type)} color="#a78bfa" />
              </View>
              <Text className="text-xl font-black text-ink">{record.title}</Text>
              <Text className="mt-1 text-xs text-muted">{formatDate(record.date)}</Text>
              {record.description ? (
                <Text className="mt-3 text-sm leading-5 text-ink/85">
                  {record.description}
                </Text>
              ) : null}
            </ScrollView>
          </View>
        ) : null}
      </View>
    </Modal>
  );
}
