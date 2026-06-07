import { Text, TextInput, View, type TextInputProps } from "react-native";

import { cn } from "@/lib/cn";

type Props = TextInputProps & {
  label?: string;
  hint?: string;
  containerClassName?: string;
};

export function Input({
  label,
  hint,
  containerClassName = "",
  multiline,
  ...props
}: Props) {
  return (
    <View className={cn("w-full", containerClassName)}>
      {label ? (
        <Text className="mb-2 text-xs font-extrabold uppercase tracking-widest text-muted">
          {label}
        </Text>
      ) : null}
      <TextInput
        placeholderTextColor="#475569"
        multiline={multiline}
        className={cn(
          "rounded-2xl border border-white/10 bg-black/30 px-4 py-3.5 text-[15px] font-medium text-ink",
          multiline && "min-h-28"
        )}
        style={multiline ? { textAlignVertical: "top" } : undefined}
        {...props}
      />
      {hint ? <Text className="mt-2 text-xs text-muted/70">{hint}</Text> : null}
    </View>
  );
}
