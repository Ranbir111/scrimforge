import { NextRequest } from "next/server";
import { requireAuth } from "@/lib/auth";
import { fail, handleApiError, ok } from "@/lib/api";
import { isCloudinaryConfigured, uploadImageBuffer } from "@/lib/cloudinary";
import { checkRateLimit } from "@/lib/security";

const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);
const MAX_SIZE_BYTES = 4 * 1024 * 1024; // 4 MB

export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth();
    const rl = checkRateLimit(`upload:${user._id}`, 15, 10 * 60 * 1000);
    if (!rl.allowed) {
      return fail("Upload rate limit exceeded. Please wait.", 429);
    }

    const formData = await request.formData();
    const file = formData.get("file");
    const folder = String(formData.get("folder") || "uploads").replace(
      /[^a-zA-Z0-9_-]/g,
      ""
    );

    if (!(file instanceof File)) {
      return fail("No image file provided.", 400);
    }

    if (!ALLOWED_TYPES.has(file.type)) {
      return fail("Only JPEG, PNG, WebP, and GIF images are allowed.", 400);
    }

    if (file.size > MAX_SIZE_BYTES) {
      return fail("Image size must be 4MB or smaller.", 400);
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    if (!isCloudinaryConfigured()) {
      return fail(
        "Cloudinary is not configured on the server. Set CLOUDINARY_* variables or paste an image URL.",
        503
      );
    }

    const result = await uploadImageBuffer(buffer, {
      folder: `${process.env.CLOUDINARY_FOLDER || "scrimforge"}/${folder}`,
    });

    return ok({ url: result.url, publicId: result.publicId });
  } catch (error) {
    return handleApiError(error);
  }
}

