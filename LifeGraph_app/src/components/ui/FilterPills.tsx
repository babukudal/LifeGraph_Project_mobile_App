import { Pressable, ScrollView, Text } from "react-native";

export type FilterOption = { value: string; label: string };

type Props = {
  options: FilterOption[];
  value: string;
  onChange: (value: string) => void;
};

/** Horizontal scrollable pill rail for single-select filters. */
export function FilterPills({ options, value, onChange }: Props) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      className="mb-3 -mx-1"
      contentContainerStyle={{ paddingHorizontal: 4, gap: 8 }}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <Pressable
            key={opt.value}
            onPress={() => onChange(opt.value)}
            className={`rounded-full border px-3.5 py-1.5 ${
              active
                ? "border-primary bg-primary/15"
                : "border-white/10 bg-white/5"
            }`}
          >
            <Text
              className={`text-xs font-bold ${active ? "text-primary" : "text-muted"}`}
            >
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
