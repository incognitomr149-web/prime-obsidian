// ============================================================
// OBSIDIAN — Cloudinary Image Service
// Upload, signed URL, and delete helpers.
// Degrades gracefully: if Cloudinary is not configured, returns a
// local placeholder URL so the app continues to function.
// ============================================================

import { createHash } from "crypto";
import cloudinaryModule from "cloudinary";
import { env, isCloudinaryConfigured } from "@/lib/env";

// ── Lazy Cloudinary client ──────────────────────────────────
let _configured = false;
const _v2 = cloudinaryModule.v2;

async function getCloudinary() {
  if (!_configured) {
    _v2.config({
      cloud_name: env.CLOUDINARY_CLOUD_NAME,
      api_key: env.CLOUDINARY_API_KEY,
      api_secret: env.CLOUDINARY_API_SECRET,
      secure: true,
    });
    _configured = true;
  }
  return _v2;
}

// ── Types ───────────────────────────────────────────────────
export interface UploadResult {
  url: string;
  secureUrl: string;
  publicId: string;
  placeholder?: boolean;
}

export interface UploadOptions {
  folder?: string;
  publicId?: string;
  overwrite?: boolean;
  resourceType?: "image" | "video" | "raw" | "auto";
}

// ── Placeholder (dev / unconfigured) ────────────────────────
function placeholderUrl(fileBuffer: Buffer, opts: UploadOptions): { url: string; publicId: string } {
  const folder = (opts.folder ?? env.CLOUDINARY_UPLOAD_FOLDER ?? "obsidian").replace(/[^a-zA-Z0-9_-]/g, "_");
  const hash = createHash("sha256").update(fileBuffer).digest("hex").slice(0, 16);
  const publicId = opts.publicId
    ? `${folder}/${opts.publicId}`
    : `${folder}/${hash}`;
  const url = `/uploads/${hash}.png`;
  return { url, publicId };
}

// ── Public API ──────────────────────────────────────────────

/**
 * Upload an image buffer to Cloudinary.
 * Returns { url, secureUrl, publicId }.
 * When Cloudinary is not configured, returns a local placeholder URL
 * and logs a notice — never throws.
 */
export async function uploadImage(
  fileBuffer: Buffer,
  opts: UploadOptions = {},
): Promise<UploadResult> {
  if (!isCloudinaryConfigured()) {
    const { url, publicId } = placeholderUrl(fileBuffer, opts);
    console.log(
      `[cloudinary:dev] Cloudinary not configured — returning placeholder URL ${url} (publicId: ${publicId})`,
    );
    return { url, secureUrl: url, publicId, placeholder: true };
  }

  try {
    const cloudinary = await getCloudinary();
    const folder = opts.folder ?? env.CLOUDINARY_UPLOAD_FOLDER ?? "obsidian";
    const resourceType = opts.resourceType ?? "image";

    const uploadResult = await cloudinary.uploader.upload(fileBuffer, {
      folder,
      public_id: opts.publicId,
      overwrite: opts.overwrite ?? true,
      resource_type: resourceType,
      unique_filename: !opts.publicId,
    });

    return {
      url: uploadResult.url,
      secureUrl: uploadResult.secure_url,
      publicId: uploadResult.public_id,
    };
  } catch (err) {
    console.error("[cloudinary] upload failed:", err);
    const { url, publicId } = placeholderUrl(fileBuffer, opts);
    return { url, secureUrl: url, publicId, placeholder: true };
  }
}

/**
 * Generate a signed URL for a private/protected asset (expires after expiresIn seconds).
 * When Cloudinary is not configured, returns the publicId as a plain URL.
 */
export function signedUrl(
  publicId: string,
  opts: { expiresIn?: number; transformation?: string } = {},
): string {
  if (!isCloudinaryConfigured()) {
    console.log(`[cloudinary:dev] signedUrl placeholder for ${publicId}`);
    return `/uploads/${publicId.replace(/[^a-zA-Z0-9_-]/g, "_")}.png`;
  }
  // Lazy-configure the sync client. _v2 is shared across upload/signedUrl/delete.
  if (!_configured) {
    _v2.config({
      cloud_name: env.CLOUDINARY_CLOUD_NAME,
      api_key: env.CLOUDINARY_API_KEY,
      api_secret: env.CLOUDINARY_API_SECRET,
      secure: true,
    });
    _configured = true;
  }
  const expiresIn = opts.expiresIn ?? 3600;
  return _v2.utils.private_download_url(publicId, "png", {
    expires_at: Math.floor(Date.now() / 1000) + expiresIn,
  });
}

/**
 * Delete an image by publicId.
 * No-ops (with log) when Cloudinary is not configured.
 */
export async function deleteImage(publicId: string): Promise<{ success: boolean; result?: string }> {
  if (!isCloudinaryConfigured()) {
    console.log(`[cloudinary:dev] deleteImage no-op for ${publicId}`);
    return { success: true };
  }
  try {
    const cloudinary = await getCloudinary();
    const result = await cloudinary.uploader.destroy(publicId);
    return { success: result.result === "ok", result: result.result };
  } catch (err) {
    console.error("[cloudinary] delete failed:", err);
    return { success: false };
  }
}
