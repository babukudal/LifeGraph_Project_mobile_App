export type CommentRow = {
  id: string;
  body: string;
  created_at?: string | null;
  user_id: string;
  achievement_id: string;
  profiles?:
    | { full_name?: string | null; username?: string | null }
    | { full_name?: string | null; username?: string | null }[]
    | null;
};

export type CommentItem = {
  id: string;
  body: string;
  timestamp: string;
  userId: string;
  authorName: string;
  authorUsername?: string | null;
};

const MAX_LENGTH = 500;

function unwrapProfile<T>(value?: T | T[] | null): T | null {
  if (!value) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

export function getAuthorName(
  profile?: { full_name?: string | null; username?: string | null } | null
) {
  return profile?.full_name || profile?.username || "LifeGraph member";
}

export function mapCommentRows(rows: CommentRow[]): CommentItem[] {
  return rows.map((row) => {
    const profile = unwrapProfile(row.profiles);
    return {
      id: row.id,
      body: row.body.trim(),
      timestamp: row.created_at || new Date().toISOString(),
      userId: row.user_id,
      authorName: getAuthorName(profile),
      authorUsername: profile?.username,
    };
  });
}

export function validateCommentBody(value: string) {
  const trimmed = value.trim();
  if (!trimmed)
    return { ok: false as const, error: "Write a short reflection first." };
  if (trimmed.length > MAX_LENGTH) {
    return { ok: false as const, error: `Keep it under ${MAX_LENGTH} characters.` };
  }
  return { ok: true as const, value: trimmed };
}

export function getReflectionLabel(count: number) {
  if (count === 0) return "Comment";
  if (count === 1) return "1 comment";
  return `${count} comments`;
}

export function getReflectionPlaceholder() {
  const options = [
    "What moved you about this moment?",
    "A line of encouragement for their journey...",
    "This reminded me that real growth is proof-backed.",
  ];
  return options[Math.floor(Math.random() * options.length)];
}

export function formatReflectionTime(value: string) {
  const diff = Date.now() - new Date(value).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
  });
}

export function isMissingCommentsTable(error?: {
  code?: string;
  message?: string;
}) {
  if (!error) return false;
  const message = (error.message || "").toLowerCase();
  return (
    error.code === "42P01" ||
    error.code === "PGRST205" ||
    (message.includes("relation") &&
      message.includes("achievement_comments") &&
      message.includes("does not exist"))
  );
}
