import { Ionicons } from "@expo/vector-icons";
import { Pressable, TextInput, View } from "react-native";

type Props = {
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
};

export function SearchBar({ value, onChangeText, placeholder }: Props) {
  return (
    <View className="mb-3 flex-row items-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-3.5">
      <Ionicons name="search" size={16} color="#64748b" />
      <TextInput
        className="flex-1 py-3 text-[15px] text-ink"
        placeholder={placeholder ?? "Search"}
        placeholderTextColor="#475569"
        value={value}
        onChangeText={onChangeText}
        autoCorrect={false}
      />
      {value ? (
        <Pressable onPress={() => onChangeText("")} hitSlop={8}>
          <Ionicons name="close-circle" size={16} color="#64748b" />
        </Pressable>
      ) : null}
    </View>
  );
}
