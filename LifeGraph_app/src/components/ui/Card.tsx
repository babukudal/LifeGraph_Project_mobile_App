import { ReactNode } from "react";
import { Pressable, View } from "react-native";

import { cn } from "@/lib/cn";

type Props = {
  children: ReactNode;
  onPress?: () => void;
  className?: string;
};

export function Card({ children, onPress, className = "" }: Props) {
  const classes = cn(
    "rounded-3xl border border-white/10 bg-surface p-5",
    className
  );
  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        className={classes}
        style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}
      >
        {children}
      </Pressable>
    );
  }
  return <View className={classes}>{children}</View>;
}
