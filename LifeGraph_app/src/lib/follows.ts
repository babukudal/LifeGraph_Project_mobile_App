import { supabase } from "@/lib/supabase";

/** IDs of everyone `followerId` follows. */
export async function fetchFollowingIds(followerId: string): Promise<string[]> {
  const { data, error } = await supabase
    .from("follows")
    .select("following_id")
    .eq("follower_id", followerId);

  if (error) {
    console.log(error.message);
    return [];
  }
  return (data || []).map((row) => row.following_id).filter(Boolean);
}

export async function followUser(followerId: string, followingId: string) {
  const { error } = await supabase
    .from("follows")
    .insert({ follower_id: followerId, following_id: followingId });
  if (error) throw error;
}

export async function unfollowUser(followerId: string, followingId: string) {
  const { error } = await supabase
    .from("follows")
    .delete()
    .eq("follower_id", followerId)
    .eq("following_id", followingId);
  if (error) throw error;
}
