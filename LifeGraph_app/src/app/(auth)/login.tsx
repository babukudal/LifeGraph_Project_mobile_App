import { Ionicons } from "@expo/vector-icons";
import { Link, useRouter } from "expo-router";
import { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Text,
  TextInput,
  View,
} from "react-native";

import { Button } from "@/components/ui/Button";
import { Screen } from "@/components/ui/Screen";
import { ensureUserProfile } from "@/lib/ensureUserProfile";
import { formatSupabaseError } from "@/lib/errorMessage";
import { supabase } from "@/lib/supabase";

export default function LoginScreen() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function signIn() {
    setMessage("");
    if (!email || !password) {
      setMessage("Please enter email and password.");
      return;
    }
    setLoading(true);
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) {
      setMessage(formatSupabaseError(error.message));
      setLoading(false);
      return;
    }
    if (data.user) {
      try {
        await ensureUserProfile(data.user);
      } catch (e) {
        console.log("Profile setup failed:", e);
      }
    }
    router.replace("/(app)/dashboard");
  }

  return (
    <Screen>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View className="mb-10 mt-16">
          <View className="mb-4 h-14 w-14 items-center justify-center rounded-2xl bg-primary/15">
            <Ionicons name="pulse" size={28} color="#22d3ee" />
          </View>
          <Text className="text-xs font-extrabold uppercase tracking-[0.3em] text-primary">
            Welcome back
          </Text>
          <Text className="mt-2 text-4xl font-black text-ink">
            Login to LifeGraph
          </Text>
          <Text className="mt-2 text-sm leading-5 text-muted">
            Access your achievements, memories, growth timeline, and creator
            network.
          </Text>
        </View>

        <View className="gap-5">
          <View>
            <Text className="mb-2 text-xs font-extrabold uppercase tracking-widest text-muted">
              Email
            </Text>
            <View className="flex-row items-center gap-3 rounded-2xl border border-white/10 bg-black/30 px-4">
              <Ionicons name="mail-outline" size={18} color="#64748b" />
              <TextInput
                className="flex-1 py-3.5 text-[15px] font-medium text-ink"
                placeholder="Enter your email"
                placeholderTextColor="#475569"
                autoCapitalize="none"
                keyboardType="email-address"
                value={email}
                onChangeText={setEmail}
              />
            </View>
          </View>

          <View>
            <Text className="mb-2 text-xs font-extrabold uppercase tracking-widest text-muted">
              Password
            </Text>
            <View className="flex-row items-center gap-3 rounded-2xl border border-white/10 bg-black/30 px-4">
              <Ionicons name="lock-closed-outline" size={18} color="#64748b" />
              <TextInput
                className="flex-1 py-3.5 text-[15px] font-medium text-ink"
                placeholder="Enter your password"
                placeholderTextColor="#475569"
                secureTextEntry
                value={password}
                onChangeText={setPassword}
              />
            </View>
          </View>

          <Button
            label={loading ? "Logging in..." : "Login to LifeGraph"}
            onPress={signIn}
            loading={loading}
          />

          {message ? (
            <View className="rounded-2xl border border-danger/20 bg-danger/10 px-4 py-3">
              <Text className="text-sm font-semibold text-danger">{message}</Text>
            </View>
          ) : null}

          <View className="flex-row justify-center pt-2">
            <Text className="text-sm text-muted">New to LifeGraph? </Text>
            <Link href="/(auth)/signup" className="text-sm font-black text-primary">
              Create account
            </Link>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}
