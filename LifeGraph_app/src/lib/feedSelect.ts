/** Shared PostgREST select for community feed rows — ported from the web app. */
export const FEED_ACHIEVEMENT_SELECT = `
  id,
  title,
  type,
  description,
  date,
  proof_url,
  proof_thumb_url,
  proof_medium_url,
  proof_visibility,
  visibility,
  life_stage,
  progress_area,
  memory_type,
  user_id,
  profiles:user_id (
    full_name,
    username,
    bio,
    avatar_url
  )
`;
