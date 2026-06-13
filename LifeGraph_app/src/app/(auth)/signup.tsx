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
import { getAuthCallbackUrl } from "@/lib/env";
import { formatSupabaseError } from "@/lib/errorMessage";
import { supabase } from "@/lib/supabase";

function Field({
  label,
  icon,
  ...props
}: {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
} & React.ComponentProps<typeof TextInput>) {
  return (
    <View>
      <Text className="mb-2 text-xs font-extrabold uppercase tracking-widest text-muted">
        {label}
      </Text>
      <View className="flex-row items-center gap-3 rounded-2xl border border-white/10 bg-black/30 px-4">
        <Ionicons name={icon} size={18} color="#64748b" />
        <TextInput
          className="flex-1 py-3.5 text-[15px] font-medium text-ink"
          placeholderTextColor="#475569"
          {...props}
        />
      </View>
    </View>
  );
}

export default function SignupScreen() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);
  const [pendingVerification, setPendingVerification] = useState(false);
  const [loading, setLoading] = useState(false);

  async function signUp() {
    setMessage("");
    setSuccess(false);
    setPendingVerification(false);
    if (!fullName || !email || !password) {
      setMessage("Please fill all fields.");
      return;
    }

    if (password.length < 8) {
      setMessage("Password must be at least 8 characters.");
      return;
    }

    setLoading(true);

    const emailRedirectTo = getAuthCallbackUrl("/dashboard");

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: { full_name: fullName },
        ...(emailRedirectTo ? { emailRedirectTo } : {}),
      },
    });

    if (error) {
      setMessage(formatSupabaseError(error.message));
      setLoading(false);
      return;
    }

    if (data.session && data.user) {
      try {
        await ensureUserProfile(data.user);
      } catch (profileError) {
        console.log("Profile setup failed:", profileError);
      }
      setSuccess(true);
      setPendingVerification(false);
      setMessage("Account created. Redirecting to your dashboard...");
      setLoading(false);
      setTimeout(() => router.replace("/(app)/dashboard"), 1200);
      return;
    }

    setSuccess(true);
    setPendingVerification(true);
    setMessage(
      "Account created. Check your email and tap the confirmation link before signing in."
    );
    setLoading(false);
  }

  return (
    <Screen>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View className="mb-8 mt-14">
          <View className="mb-4 h-14 w-14 items-center justify-center rounded-2xl bg-accent/15">
            <Ionicons name="person-add" size={26} color="#a78bfa" />
          </View>
          <Text className="text-xs font-extrabold uppercase tracking-[0.3em] text-accent">
            Join LifeGraph
          </Text>
          <Text className="mt-2 text-4xl font-black text-ink">
            Create your identity
          </Text>
          <Text className="mt-2 text-sm leading-5 text-muted">
            Build your public growth portfolio and verified achievement journey.
          </Text>
        </View>

        <View className="gap-5">
          <Field
            label="Full name"
            icon="person-outline"
            placeholder="Enter your full name"
            value={fullName}
            onChangeText={setFullName}
          />
          <Field
            label="Email"
            icon="mail-outline"
            placeholder="Enter your email"
            autoCapitalize="none"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
          />
          <Field
            label="Password"
            icon="lock-closed-outline"
            placeholder="At least 8 characters"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />

          <Button
            label={loading ? "Creating account..." : "Create LifeGraph account"}
            onPress={signUp}
            loading={loading}
          />

          {message ? (
            <View
              className={`rounded-2xl border px-4 py-3 ${
                success
                  ? "border-success/20 bg-success/10"
                  : "border-danger/20 bg-danger/10"
              }`}
            >
              <Text
                className={`text-sm font-semibold ${
                  success ? "text-success" : "text-danger"
                }`}
              >
                {message}
              </Text>
            </View>
          ) : null}

          {pendingVerification ? (
            <View className="flex-row justify-center pt-1">
              <Link href="/(auth)/login" className="text-sm font-black text-primary">
                Go to login →
              </Link>
            </View>
          ) : null}

          <View className="flex-row justify-center pt-2">
            <Text className="text-sm text-muted">Already have an account? </Text>
            <Link href="/(auth)/login" className="text-sm font-black text-primary">
              Login
            </Link>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}
