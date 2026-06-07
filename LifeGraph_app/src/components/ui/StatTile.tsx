import { Text, View } from "react-native";

import { Card } from "@/components/ui/Card";

type Props = {
  value: string | number;
  label: string;
  color?: string;
};

export function StatTile({ value, label, color = "#22d3ee" }: Props) {
  return (
    <Card className="flex-1 p-4">
      <Text className="text-2xl font-black" style={{ color }}>
        {value}
      </Text>
      <Text className="mt-1 text-[11px] font-bold uppercase tracking-wider text-muted">
        {label}
      </Text>
    </Card>
  );
}
