export type CreatorProfileBase = {
  id: string;
  full_name?: string | null;
  username?: string | null;
  bio?: string | null;
  avatar_url?: string | null;
};

export type CreatorSocialStats = {
  achievements: number;
  portfolioRecords: number;
  followers: number;
  proofBacked: number;
  milestones: number;
};

export type SocialNetworkInsights = {
  followingCount: number;
  followerCount: number;
  feedMoments: number;
  activeCreators: number;
  proofBackedInFeed: number;
};

export type SocialMotivation = {
  headline: string;
  body: string;
  ctaLabel: string;
  ctaHref: string;
  tone: "warm" | "celebrate" | "nudge";
};

export function getCreatorDisplayName(creator: CreatorProfileBase) {
  return creator.full_name || creator.username || "LifeGraph creator";
}

export function analyzeSocialNetwork(
  followingCount: number,
  followerCount: number,
  feedRecords: {
    user_id: string;
    proof_url?: string | null;
    proof_visibility?: string | null;
  }[]
): SocialNetworkInsights {
  const proofBackedInFeed = feedRecords.filter(
    (item) => item.proof_url && item.proof_visibility === "public"
  ).length;

  return {
    followingCount,
    followerCount,
    feedMoments: feedRecords.length,
    activeCreators: new Set(feedRecords.map((item) => item.user_id)).size,
    proofBackedInFeed,
  };
}

export function getSocialMotivation(
  insights: SocialNetworkInsights
): SocialMotivation {
  if (insights.followingCount === 0) {
    return {
      headline: "Your growth circle starts with one follow",
      body: "Follow creators whose journeys inspire you. Their milestones, proofs, and memories will appear here — a feed built on real progress, not noise.",
      ctaLabel: "Discover creators",
      ctaHref: "/explore",
      tone: "warm",
    };
  }
  if (insights.followingCount < 3) {
    return {
      headline: "Keep building your inspiration network",
      body: "A small circle of meaningful creators beats a crowded timeline. Follow a few more journeys you genuinely want to celebrate.",
      ctaLabel: "Explore more creators",
      ctaHref: "/explore",
      tone: "nudge",
    };
  }
  if (insights.feedMoments === 0) {
    return {
      headline: "Your creators are between chapters",
      body: "No new public moments yet — but your following feed will light up when they share their next milestone or memory.",
      ctaLabel: "Browse community feed",
      ctaHref: "/feed",
      tone: "warm",
    };
  }
  if (insights.proofBackedInFeed >= 3) {
    return {
      headline: "Proof-backed growth is flowing in",
      body: "Celebrate the creators you follow — their verified moments are what make LifeGraph feel like a real growth documentary.",
      ctaLabel: "Open community feed",
      ctaHref: "/feed",
      tone: "celebrate",
    };
  }
  return {
    headline: "You're tuned into real growth stories",
    body: `${insights.activeCreators} creator${insights.activeCreators === 1 ? "" : "s"} sharing ${insights.feedMoments} moment${insights.feedMoments === 1 ? "" : "s"} with you. Celebrate what resonates.`,
    ctaLabel: "Find more creators",
    ctaHref: "/explore",
    tone: "celebrate",
  };
}

export function scoreCreatorForSuggestion(
  stats: CreatorSocialStats,
  alreadyFollowing: boolean
) {
  if (alreadyFollowing) return -1;
  return (
    stats.proofBacked * 4 +
    stats.milestones * 3 +
    stats.achievements * 1 +
    Math.min(stats.followers, 20) * 0.5
  );
}

export function getCreatorSuggestionBadge(stats: CreatorSocialStats) {
  if (stats.proofBacked >= 3) return "Proof-backed journey";
  if (stats.milestones >= 2) return "Milestone maker";
  if (stats.achievements >= 5) return "Active in community";
  if (stats.achievements > 0) return "Public moments";
  if (stats.portfolioRecords > 0) return "Portfolio (link only)";
  if (stats.followers >= 5) return "Community favorite";
  return "Discover profile";
}

export function getCelebrateLabel(celebrated: boolean, count: number) {
  if (celebrated) {
    return count === 1
      ? "You celebrated this"
      : `You and ${count - 1} others celebrated`;
  }
  return count === 0 ? "Be the first to celebrate" : `${count} celebrating`;
}
