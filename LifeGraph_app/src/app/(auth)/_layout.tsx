import { Redirect, Stack } from "expo-router";

import { Loading } from "@/components/ui/Loading";
import { useAuth } from "@/context/auth";

export default function AuthLayout() {
  const { user, loading } = useAuth();

  if (loading) return <Loading />;
  if (user) return <Redirect href="/(app)/dashboard" />;

  return <Stack screenOptions={{ headerShown: false }} />;
}
