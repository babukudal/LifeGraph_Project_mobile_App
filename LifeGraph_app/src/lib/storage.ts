import * as ImagePicker from "expo-image-picker";
import * as ImageManipulator from "expo-image-manipulator";

import { isR2Storage } from "@/lib/env";
import { deleteProofViaApi, uploadProofViaApi, type UploadProofResponse } from "@/lib/api";
import { supabase } from "@/lib/supabase";

const PROOF_BUCKET = "proofs";
const AVATAR_BUCKET = "profile-avatars";
export const MAX_PROOF_FILE_SIZE = 5 * 1024 * 1024;

export type PickedImage = {
  uri: string;
  fileName: string;
  mimeType: string;
};

/** Prompt the user to pick an image from their library. */
export async function pickImage(): Promise<PickedImage | null> {
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) {
    throw new Error("Photo library permission is required to attach proof.");
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    quality: 0.85,
    allowsEditing: false,
  });
  if (result.canceled || !result.assets?.length) return null;

  const asset = result.assets[0];
  const name = asset.fileName || `proof-${Date.now()}.jpg`;
  return {
    uri: asset.uri,
    fileName: name,
    mimeType: asset.mimeType || "image/jpeg",
  };
}

/** Compress/resize a picked image to keep it under the 5MB proof limit. */
export async function compressImage(image: PickedImage): Promise<PickedImage> {
  const manipulated = await ImageManipulator.manipulateAsync(
    image.uri,
    [{ resize: { width: 1600 } }],
    { compress: 0.7, format: ImageManipulator.SaveFormat.JPEG }
  );
  return {
    uri: manipulated.uri,
    fileName: image.fileName.replace(/\.[^.]+$/, "") + ".jpg",
    mimeType: "image/jpeg",
  };
}

/** Upload proof. R2 mode goes through the web API; otherwise direct to Supabase. */
export async function uploadProof(
  image: PickedImage,
  userId: string
): Promise<UploadProofResponse> {
  const compressed = await compressImage(image);

  if (isR2Storage()) {
    return uploadProofViaApi(
      compressed.uri,
      compressed.fileName,
      compressed.mimeType,
      userId
    );
  }

  const path = `${userId}/${Date.now()}-${compressed.fileName}`;
  const res = await fetch(compressed.uri);
  const arrayBuffer = await res.arrayBuffer();
  const { error } = await supabase.storage
    .from(PROOF_BUCKET)
    .upload(path, arrayBuffer, { contentType: compressed.mimeType });
  if (error) throw new Error(error.message);
  return { path, proof_thumb_url: null, proof_medium_url: null };
}

export async function deleteProof(path: string) {
  if (!path) return;
  if (isR2Storage()) {
    await deleteProofViaApi(path);
    return;
  }
  const { error } = await supabase.storage.from(PROOF_BUCKET).remove([path]);
  if (error) throw new Error(error.message);
}

/** Upload an avatar to the public `profile-avatars` bucket and return its URL. */
export async function uploadAvatar(
  image: PickedImage,
  userId: string
): Promise<string> {
  const compressed = await compressImage(image);
  const path = `${userId}/avatar-${Date.now()}.jpg`;
  const res = await fetch(compressed.uri);
  const arrayBuffer = await res.arrayBuffer();

  const { error } = await supabase.storage
    .from(AVATAR_BUCKET)
    .upload(path, arrayBuffer, {
      contentType: "image/jpeg",
      upsert: true,
    });
  if (error) throw new Error(error.message);

  const { data } = supabase.storage.from(AVATAR_BUCKET).getPublicUrl(path);
  return data.publicUrl;
}
