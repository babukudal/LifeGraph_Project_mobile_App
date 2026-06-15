import { API_BASE_URL, hasApiBackend } from "@/lib/env";
import { getAccessToken } from "@/lib/supabase";

/**
 * Thin client for the deployed Next.js backend. Mirrors the web `storageClient.ts`
 * and AI fetch patterns: attach `Authorization: Bearer <access_token>` and POST JSON.
 */

class ApiError extends Error {}

function requireBackend() {
  if (!hasApiBackend()) {
    throw new ApiError(
      "This feature needs the LifeGraph web backend. Set EXPO_PUBLIC_API_BASE_URL in .env."
    );
  }
}

async function authHeaders(json = true): Promise<Record<string, string>> {
  const token = await getAccessToken();
  const headers: Record<string, string> = {};
  if (json) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

const DEFAULT_TIMEOUT_MS = 20000;
// AI routes call an LLM and can legitimately take longer.
const AI_TIMEOUT_MS = 60000;

/** fetch with an AbortController timeout + a clearer network error message. */
async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (e) {
    if (e instanceof Error && e.name === "AbortError") {
      throw new ApiError(
        `The request timed out after ${Math.round(timeoutMs / 1000)}s. Is the LifeGraph backend reachable at ${API_BASE_URL}?`
      );
    }
    throw new ApiError(
      `Could not reach the LifeGraph backend at ${API_BASE_URL}. On the web preview this is usually a CORS or connection issue; native builds and a deployed URL avoid it.`
    );
  } finally {
    clearTimeout(timer);
  }
}

async function postJson<T>(
  path: string,
  body: unknown,
  timeoutMs = DEFAULT_TIMEOUT_MS
): Promise<T> {
  requireBackend();
  const res = await fetchWithTimeout(
    `${API_BASE_URL}${path}`,
    {
      method: "POST",
      headers: await authHeaders(true),
      body: JSON.stringify(body),
    },
    timeoutMs
  );
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new ApiError(data?.error || "Request failed");
  return data;
}

async function getJson<T>(
  path: string,
  timeoutMs = DEFAULT_TIMEOUT_MS
): Promise<T> {
  requireBackend();
  const res = await fetchWithTimeout(
    `${API_BASE_URL}${path}`,
    {
      method: "GET",
      headers: await authHeaders(false),
    },
    timeoutMs
  );
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new ApiError(data?.error || "Request failed");
  return data;
}

/* ----------------------------- User ----------------------------- */

export type UserStatus = { userId: string; suspended: boolean };

export async function fetchUserStatus(): Promise<UserStatus | null> {
  if (!hasApiBackend()) return null;
  try {
    return await getJson<UserStatus>("/api/user/status");
  } catch {
    return null;
  }
}

/* ------------------------------ AI ------------------------------ */

export type ImproveAchievementInput = {
  title: string;
  description: string;
  type?: string;
  lifeStage?: string;
  progressArea?: string;
  memoryType?: string;
};

export function improveAchievement(input: ImproveAchievementInput) {
  return postJson<{ title: string; description: string; cacheHit?: boolean }>(
    "/api/ai/improve-achievement",
    input,
    AI_TIMEOUT_MS
  );
}

export type AutofillFromProofResult = {
  title: string;
  type: string;
  description: string;
  date: string;
  lifeStage: string;
  progressArea: string;
  memoryType: string;
  confidence: "high" | "medium" | "low";
  cacheHit?: boolean;
};

export function autofillFromProof(input: {
  imageBase64: string;
  mimeType: string;
}) {
  return postJson<AutofillFromProofResult>(
    "/api/ai/autofill-from-proof",
    input,
    AI_TIMEOUT_MS
  );
}

export function generatePortfolioSummary(input: {
  profile: unknown;
  achievements: unknown[];
}) {
  return postJson<{ summary: string; cacheHit?: boolean }>(
    "/api/ai/generate-portfolio-summary",
    input,
    AI_TIMEOUT_MS
  );
}

export function generateLifeStory(input: {
  profile: unknown;
  achievements: unknown[];
}) {
  return postJson<{ story: string; context?: unknown; cacheHit?: boolean }>(
    "/api/ai/generate-life-story",
    input,
    AI_TIMEOUT_MS
  );
}

/* ---------------------------- Media ----------------------------- */

export type UploadProofResponse = {
  path: string;
  proof_thumb_url?: string | null;
  proof_medium_url?: string | null;
  provider?: string;
};

/**
 * Upload a proof file via the web API (R2 mode). Accepts a local file URI from
 * expo-image-picker. Mirrors web `uploadProofViaApi`.
 */
export async function uploadProofViaApi(
  fileUri: string,
  fileName: string,
  mimeType: string,
  userId: string
): Promise<UploadProofResponse> {
  requireBackend();
  const token = await getAccessToken();
  if (!token) throw new ApiError("Please login to upload proof.");

  const formData = new FormData();
  // React Native FormData file shape.
  formData.append("file", {
    uri: fileUri,
    name: fileName,
    type: mimeType,
  } as unknown as Blob);

  const res = await fetch(`${API_BASE_URL}/api/media/upload`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  });
  const body = (await res.json().catch(() => ({}))) as UploadProofResponse & {
    error?: string;
  };
  if (!res.ok) throw new ApiError(body.error || "Upload failed");
  if (!body.path?.startsWith(`${userId}/`)) {
    throw new ApiError("Invalid upload response.");
  }
  return body;
}

export async function deleteProofViaApi(path: string) {
  const body = await postJson<{ ok?: boolean }>("/api/media/delete", { path });
  return body;
}

export async function signProofViaApi(path: string): Promise<string> {
  const body = await postJson<{ url?: string }>("/api/media/sign", { path });
  if (!body.url) throw new ApiError("Could not load proof");
  return body.url;
}
