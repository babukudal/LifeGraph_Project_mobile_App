import { compressImage, type PickedImage } from "@/lib/storage";

const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);

function arrayBufferToBase64(buffer: ArrayBuffer) {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = "";
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }

  if (typeof globalThis.btoa !== "function") {
    throw new Error("Could not encode image on this device.");
  }

  return globalThis.btoa(binary);
}

export async function imageToAutofillPayload(image: PickedImage) {
  const mimeType = (image.mimeType || "image/jpeg").toLowerCase();
  if (!ALLOWED_MIME.has(mimeType)) {
    throw new Error("Auto-fill works with PNG or JPG photos.");
  }

  const compressed = await compressImage(image);
  const response = await fetch(compressed.uri);
  const buffer = await response.arrayBuffer();

  return {
    imageBase64: arrayBufferToBase64(buffer),
    mimeType: compressed.mimeType,
  };
}
