import { ReactNode } from "react";
import { RefreshControl, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type Props = {
  children: ReactNode;
  scroll?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  padded?: boolean;
  contentClassName?: string;
};

export function Screen({
  children,
  scroll = true,
  refreshing,
  onRefresh,
  padded = true,
  contentClassName = "",
}: Props) {
  const insets = useSafeAreaInsets();
  const padClass = padded ? "px-5" : "";

  if (!scroll) {
    return (
      <View
        className={`flex-1 bg-bg ${padClass} ${contentClassName}`}
        style={{ paddingTop: insets.top }}
      >
        {children}
      </View>
    );
  }

  return (
    <ScrollView
      className="flex-1 bg-bg"
      contentContainerStyle={{
        paddingTop: insets.top + 8,
        paddingBottom: insets.bottom + 96,
      }}
      keyboardShouldPersistTaps="handled"
      refreshControl={
        onRefresh ? (
          <RefreshControl
            refreshing={!!refreshing}
            onRefresh={onRefresh}
            tintColor="#22d3ee"
          />
        ) : undefined
      }
    >
      <View className={`${padClass} ${contentClassName}`}>{children}</View>
    </ScrollView>
  );
}
