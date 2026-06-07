import { Ionicons } from "@expo/vector-icons";
import { Redirect, Tabs } from "expo-router";
import type { ColorValue } from "react-native";

import { Loading } from "@/components/ui/Loading";
import { useAuth } from "@/context/auth";

function icon(name: keyof typeof Ionicons.glyphMap) {
  return ({ color, size }: { color: ColorValue; size: number }) => (
    <Ionicons name={name} color={color} size={size} />
  );
}

export default function AppLayout() {
  const { user, loading } = useAuth();

  if (loading) return <Loading />;
  if (!user) return <Redirect href="/(auth)/login" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: "#22d3ee",
        tabBarInactiveTintColor: "#64748b",
        tabBarStyle: {
          backgroundColor: "#0d1220",
          borderTopColor: "rgba(255,255,255,0.06)",
          height: 84,
          paddingTop: 8,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: "700" },
      }}
    >
      <Tabs.Screen
        name="dashboard"
        options={{ title: "Home", tabBarIcon: icon("home") }}
      />
      <Tabs.Screen
        name="timeline"
        options={{ title: "Timeline", tabBarIcon: icon("git-branch") }}
      />
      <Tabs.Screen
        name="feed"
        options={{ title: "Feed", tabBarIcon: icon("people") }}
      />
      <Tabs.Screen
        name="explore"
        options={{ title: "Explore", tabBarIcon: icon("compass") }}
      />
      <Tabs.Screen
        name="settings"
        options={{ title: "Profile", tabBarIcon: icon("person-circle") }}
      />

      {/* Secondary screens — reachable via navigation, hidden from the tab bar. */}
      <Tabs.Screen name="achievements/index" options={{ href: null }} />
      <Tabs.Screen name="achievements/new" options={{ href: null }} />
      <Tabs.Screen name="achievements/[id]" options={{ href: null }} />
      <Tabs.Screen name="following" options={{ href: null }} />
      <Tabs.Screen name="circle" options={{ href: null }} />
      <Tabs.Screen name="notifications" options={{ href: null }} />
      <Tabs.Screen name="memories" options={{ href: null }} />
      <Tabs.Screen name="story" options={{ href: null }} />
      <Tabs.Screen name="analyzer" options={{ href: null }} />
    </Tabs>
  );
}
