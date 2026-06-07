import { useEffect, useState } from "react";

import { Button } from "@/components/ui/Button";
import { useAuth } from "@/context/auth";
import { followUser, unfollowUser } from "@/lib/follows";
import { supabase } from "@/lib/supabase";

type Props = {
  targetUserId: string;
  initialFollowing?: boolean;
  compact?: boolean;
};

export function FollowButton({ targetUserId, initialFollowing }: Props) {
  const { user } = useAuth();
  const [following, setFollowing] = useState(!!initialFollowing);
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(initialFollowing !== undefined);

  useEffect(() => {
    if (initialFollowing !== undefined || !user || user.id === targetUserId) {
      return;
    }
    let cancelled = false;
    supabase
      .from("follows")
      .select("following_id")
      .eq("follower_id", user.id)
      .eq("following_id", targetUserId)
      .maybeSingle()
      .then(({ data }) => {
        if (!cancelled) {
          setFollowing(!!data);
          setReady(true);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [user, targetUserId, initialFollowing]);

  if (!user || user.id === targetUserId) return null;

  async function toggle() {
    if (!user || busy) return;
    setBusy(true);
    const next = !following;
    setFollowing(next);
    try {
      if (next) await followUser(user.id, targetUserId);
      else await unfollowUser(user.id, targetUserId);
    } catch {
      setFollowing(!next);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button
      label={following ? "Following" : "Follow"}
      variant={following ? "secondary" : "primary"}
      fullWidth={false}
      loading={busy || !ready}
      onPress={toggle}
    />
  );
}
