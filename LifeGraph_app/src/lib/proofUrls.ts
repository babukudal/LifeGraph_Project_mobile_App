import { hasApiBackend, isR2Storage } from "@/lib/env";
import { signProofViaApi } from "@/lib/api";
import { supabase } from "@/lib/supabase";

const PROOF_BUCKET = "proofs";

type CacheEntry = { url: string; expires: number };
const cache = new Map<string, CacheEntry>();
const TTL_MS = 50 * 60 * 1000; // refresh before the 1h signed-url expiry

/**
 * Resolve a viewable URL for a stored proof path.
 * - R2 mode: ask the web API for a presigned URL.
 * - Supabase mode: create a signed URL directly from the SDK.
 * Already-absolute URLs (CDN/public) are returned as-is.
 */
export async function getSignedProofUrl(path?: string | null): Promise<string | null> {
  if (!path) return null;
  if (path.startsWith("http://") || path.startsWith("https://")) return path;

  const cached = cache.get(path);
  if (cached && cached.expires > Date.now()) return cached.url;

  // R2 proofs can only be signed by the web backend; skip quietly if absent.
  if (isR2Storage() && !hasApiBackend()) return null;

  try {
    let url: string | null = null;
    if (isR2Storage()) {
      url = await signProofViaApi(path);
    } else {
      const { data, error } = await supabase.storage
        .from(PROOF_BUCKET)
        .createSignedUrl(path, 3600);
      if (error) throw error;
      url = data?.signedUrl ?? null;
    }
    if (url) cache.set(path, { url, expires: Date.now() + TTL_MS });
    return url;
  } catch (e) {
    console.log("[proof] sign failed", e);
    return null;
  }
}
