import { View } from "react-native";

import { FollowButton } from "@/components/FollowButton";
import { CommentsSheet } from "@/components/social/CommentsSheet";
import { LikeButton } from "@/components/social/LikeButton";
import { ShareButton } from "@/components/social/ShareButton";

type Props = {
  achievementId: string;
  authorUserId: string;
  authorUsername?: string | null;
  showFollow?: boolean;
};

/** Like + Reflections + Share + Follow row, mirroring the web FeedInteractionBar. */
export function FeedInteractionBar({
  achievementId,
  authorUserId,
  authorUsername,
  showFollow = true,
}: Props) {
  const sharePath = authorUsername ? `/u/${authorUsername}` : "/";
  return (
    <View className="mt-3 border-t border-white/5 pt-3">
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-5">
          <LikeButton achievementId={achievementId} />
          <CommentsSheet achievementId={achievementId} />
          <ShareButton path={sharePath} />
        </View>
        {showFollow ? <FollowButton targetUserId={authorUserId} /> : null}
      </View>
    </View>
  );
}
