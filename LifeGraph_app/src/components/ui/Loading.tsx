import { ActivityIndicator, Text, View } from "react-native";

export function Loading({ label }: { label?: string }) {
  return (
    <View className="flex-1 items-center justify-center bg-bg">
      <ActivityIndicator color="#22d3ee" size="large" />
      {label ? <Text className="mt-3 text-sm text-muted">{label}</Text> : null}
    </View>
  );
}
