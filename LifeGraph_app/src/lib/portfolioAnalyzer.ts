import type { Achievement, Profile } from "@/types";
import { isCommunityVisible } from "@/lib/visibilityEngine";

export type PortfolioSuggestion = {
  id: string;
  label: string;
  done: boolean;
};

export type PortfolioAnalysis = {
  score: number;
  suggestions: PortfolioSuggestion[];
  proofRate: number;
  publicCount: number;
};

/** Score 0-100 from profile completeness, proof coverage, public reach, featured. */
export function analyzePortfolio(
  profile: Profile | null,
  achievements: Achievement[]
): PortfolioAnalysis {
  const total = achievements.length;
  const proofs = achievements.filter((a) => a.proof_url).length;
  const publicCount = achievements.filter((a) =>
    isCommunityVisible(a.visibility)
  ).length;
  const featured = achievements.filter((a) => a.is_featured).length;

  const hasName = !!profile?.full_name;
  const hasUsername = !!profile?.username;
  const hasBio = (profile?.bio?.trim().length || 0) > 24;
  const hasAvatar = !!profile?.avatar_url;

  const proofRate = total > 0 ? proofs / total : 0;

  let score = 0;
  // Profile (30)
  score += hasName ? 6 : 0;
  score += hasUsername ? 6 : 0;
  score += hasBio ? 10 : 0;
  score += hasAvatar ? 8 : 0;
  // Volume (20)
  score += Math.min(20, total * 2);
  // Proof coverage (25)
  score += Math.round(proofRate * 25);
  // Public reach (15)
  score += Math.min(15, publicCount * 3);
  // Featured (10)
  score += Math.min(10, featured * 5);

  score = Math.max(0, Math.min(100, Math.round(score)));

  const suggestions: PortfolioSuggestion[] = [
    { id: "name", label: "Add your full name", done: hasName },
    { id: "username", label: "Claim a username", done: hasUsername },
    { id: "bio", label: "Write a meaningful bio (25+ chars)", done: hasBio },
    { id: "avatar", label: "Add a profile photo", done: hasAvatar },
    { id: "volume", label: "Capture at least 10 moments", done: total >= 10 },
    {
      id: "proof",
      label: "Back at least half your moments with proof",
      done: proofRate >= 0.5 && total > 0,
    },
    { id: "public", label: "Make 3+ moments public", done: publicCount >= 3 },
    { id: "featured", label: "Feature your 2 strongest moments", done: featured >= 2 },
  ];

  return { score, suggestions, proofRate, publicCount };
}
