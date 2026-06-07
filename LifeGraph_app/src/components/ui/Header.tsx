import { Text, View } from "react-native";

type Props = {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
};

export function Header({ eyebrow, title, subtitle, right }: Props) {
  return (
    <View className="mb-6 mt-2 flex-row items-start justify-between">
      <View className="flex-1 pr-3">
        {eyebrow ? (
          <Text className="mb-1 text-xs font-extrabold uppercase tracking-[0.25em] text-primary">
            {eyebrow}
          </Text>
        ) : null}
        <Text className="text-3xl font-black text-ink">{title}</Text>
        {subtitle ? (
          <Text className="mt-1.5 text-sm leading-5 text-muted">{subtitle}</Text>
        ) : null}
      </View>
      {right}
    </View>
  );
}
