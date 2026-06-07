/** Shared data shapes mirroring the LifeGraph Supabase schema. */

export type Profile = {
  id: string;
  full_name: string | null;
  username: string | null;
  bio: string | null;
  avatar_url?: string | null;
};

export type Achievement = {
  id: string;
  title: string;
  type: string | null;
  description: string | null;
  date: string;
  life_stage: string | null;
  progress_area: string | null;
  memory_type: string | null;
  visibility: string | null;
  proof_url: string | null;
  proof_thumb_url?: string | null;
  proof_medium_url?: string | null;
  proof_visibility?: string | null;
  is_featured?: boolean | null;
  user_id: string;
  created_at?: string;
};

/** A feed row joins the author profile via `profiles:user_id`. */
export type FeedAchievement = Achievement & {
  profiles?: Profile | null;
};
