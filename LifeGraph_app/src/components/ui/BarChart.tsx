import { Text, View } from "react-native";

export type BarDatum = { label: string; value: number; color?: string };

/** Minimal dependency-free bar chart for the dashboard growth widgets. */
export function BarChart({ data, height = 120 }: { data: BarDatum[]; height?: number }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <View className="flex-row items-end justify-between gap-2" style={{ height }}>
      {data.map((d) => (
        <View key={d.label} className="flex-1 items-center justify-end">
          <Text className="mb-1 text-[11px] font-bold text-ink">{d.value}</Text>
          <View
            className="w-full rounded-t-lg"
            style={{
              height: Math.max(4, (d.value / max) * (height - 36)),
              backgroundColor: d.color || "#22d3ee",
            }}
          />
          <Text className="mt-1.5 text-[10px] text-muted" numberOfLines={1}>
            {d.label}
          </Text>
        </View>
      ))}
    </View>
  );
}
