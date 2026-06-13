import type { User } from "@supabase/supabase-js";

import { supabase } from "@/lib/supabase";

function buildDefaultUsername(user: User) {
  const fromName = user.user_metadata?.full_name
    ?.toString()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "");

  const fromEmail = user.email
    ?.split("@")[0]
    ?.toLowerCase()
    .replace(/[^a-z0-9-]/g, "");

  const base = fromName || fromEmail || "user";
  return `${base}-${Math.floor(Math.random() * 10000)}`;
}

/** Achievements FK requires a profiles row — create one if signup missed it. */
export async function ensureUserProfile(user: User) {
  const { data: existing, error: selectError } = await supabase
    .from("profiles")
    .select("id")
    .eq("id", user.id)
    .maybeSingle();

  if (selectError) throw selectError;
  if (existing) return;

  const { error: insertError } = await supabase.from("profiles").insert({
    id: user.id,
    full_name:
      user.user_metadata?.full_name?.toString() ||
      user.email?.split("@")[0] ||
      "LifeGraph User",
    username:
      user.user_metadata?.username?.toString() || buildDefaultUsername(user),
    bio: "Building my growth journey",
  });

  if (insertError) {
    const { data: createdByTrigger } = await supabase
      .from("profiles")
      .select("id")
      .eq("id", user.id)
      .maybeSingle();

    if (createdByTrigger) return;
    throw insertError;
  }
}
