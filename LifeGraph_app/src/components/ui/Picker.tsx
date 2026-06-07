import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";

export type PickerOption = { value: string; label: string };

type Props = {
  label?: string;
  value: string;
  options: PickerOption[];
  onChange: (value: string) => void;
  placeholder?: string;
};

export function Picker({
  label,
  value,
  options,
  onChange,
  placeholder = "Select",
}: Props) {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value);

  return (
    <View className="w-full">
      {label ? (
        <Text className="mb-2 text-xs font-extrabold uppercase tracking-widest text-muted">
          {label}
        </Text>
      ) : null}
      <Pressable
        onPress={() => setOpen(true)}
        className="flex-row items-center justify-between rounded-2xl border border-white/10 bg-black/30 px-4 py-3.5"
      >
        <Text className={selected ? "text-[15px] text-ink" : "text-[15px] text-muted"}>
          {selected?.label ?? placeholder}
        </Text>
        <Ionicons name="chevron-down" size={18} color="#94a3b8" />
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable
          className="flex-1 justify-end bg-black/60"
          onPress={() => setOpen(false)}
        >
          <Pressable className="max-h-[70%] rounded-t-3xl border-t border-white/10 bg-surface px-3 pb-8 pt-3">
            <View className="mb-2 items-center">
              <View className="h-1 w-10 rounded-full bg-white/20" />
            </View>
            {label ? (
              <Text className="px-3 pb-2 text-sm font-bold text-muted">{label}</Text>
            ) : null}
            <ScrollView>
              {options.map((opt) => {
                const active = opt.value === value;
                return (
                  <Pressable
                    key={opt.value}
                    onPress={() => {
                      onChange(opt.value);
                      setOpen(false);
                    }}
                    className="flex-row items-center justify-between rounded-2xl px-3 py-3.5"
                  >
                    <Text
                      className={
                        active
                          ? "text-[15px] font-bold text-primary"
                          : "text-[15px] text-ink"
                      }
                    >
                      {opt.label}
                    </Text>
                    {active ? (
                      <Ionicons name="checkmark" size={18} color="#22d3ee" />
                    ) : null}
                  </Pressable>
                );
              })}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}
