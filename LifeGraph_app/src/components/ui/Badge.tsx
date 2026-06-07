import { Text, View } from "react-native";

type Props = {
  label: string;
  color?: string;
};

/** A small pill. `color` (hex) tints text + a translucent background. */
export function Badge({ label, color = "#22d3ee" }: Props) {
  return (
    <View
      className="self-start rounded-full px-2.5 py-1"
      style={{ backgroundColor: `${color}22` }}
    >
      <Text className="text-[11px] font-bold" style={{ color }}>
        {label}
      </Text>
    </View>
  );
}
