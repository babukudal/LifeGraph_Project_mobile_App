import { Ionicons } from "@expo/vector-icons";
import { Text, View } from "react-native";

import { Button } from "@/components/ui/Button";

type Props = {
  icon?: keyof typeof Ionicons.glyphMap;
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
};

export function EmptyState({
  icon = "sparkles-outline",
  title,
  message,
  actionLabel,
  onAction,
}: Props) {
  return (
    <View className="items-center justify-center px-6 py-16">
      <View className="mb-4 h-16 w-16 items-center justify-center rounded-3xl bg-white/5">
        <Ionicons name={icon} size={30} color="#22d3ee" />
      </View>
      <Text className="text-center text-lg font-extrabold text-ink">{title}</Text>
      {message ? (
        <Text className="mt-2 max-w-xs text-center text-sm leading-5 text-muted">
          {message}
        </Text>
      ) : null}
      {actionLabel && onAction ? (
        <View className="mt-5 w-48">
          <Button label={actionLabel} onPress={onAction} />
        </View>
      ) : null}
    </View>
  );
}
