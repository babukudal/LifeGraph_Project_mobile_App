import { ActivityIndicator, Pressable, Text, View } from "react-native";

import { cn } from "@/lib/cn";

type Variant = "primary" | "secondary" | "ghost" | "danger";

type Props = {
  label: string;
  onPress?: () => void;
  variant?: Variant;
  disabled?: boolean;
  loading?: boolean;
  icon?: React.ReactNode;
  fullWidth?: boolean;
  className?: string;
};

const base =
  "flex-row items-center justify-center gap-2 rounded-2xl px-5 py-3.5";

const variants: Record<Variant, { container: string; text: string }> = {
  primary: { container: "bg-primary", text: "text-bg font-extrabold" },
  secondary: {
    container: "bg-white/10 border border-white/10",
    text: "text-ink font-bold",
  },
  ghost: { container: "bg-transparent", text: "text-muted font-semibold" },
  danger: {
    container: "bg-danger/15 border border-danger/30",
    text: "text-danger font-bold",
  },
};

export function Button({
  label,
  onPress,
  variant = "primary",
  disabled,
  loading,
  icon,
  fullWidth = true,
  className = "",
}: Props) {
  const v = variants[variant];
  const isDisabled = disabled || loading;
  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      className={cn(
        base,
        v.container,
        fullWidth && "w-full",
        isDisabled && "opacity-60",
        className
      )}
      style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}
    >
      {loading ? (
        <ActivityIndicator color={variant === "primary" ? "#070a14" : "#22d3ee"} />
      ) : (
        <View className="flex-row items-center gap-2">
          {icon}
          <Text className={cn("text-[15px]", v.text)}>{label}</Text>
        </View>
      )}
    </Pressable>
  );
}
