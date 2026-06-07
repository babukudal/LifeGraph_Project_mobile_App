import { Redirect } from "expo-router";

import { Loading } from "@/components/ui/Loading";
import { useAuth } from "@/context/auth";

export default function Index() {
  const { user, loading } = useAuth();

  if (loading) return <Loading label="Loading LifeGraph..." />;
  if (!user) return <Redirect href="/(auth)/login" />;
  return <Redirect href="/(app)/dashboard" />;
}
