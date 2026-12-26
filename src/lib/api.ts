import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AuthError } from "./auth";
import { sanitizePayload } from "./security";

export class AppError extends Error {
  status: number;
  details?: unknown;
  constructor(message: string, status = 400, details?: unknown) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export async function parseSafeJson<T = Record<string, unknown>>(
  request: Request
): Promise<T> {
  try {
    const raw = await request.json();
    return sanitizePayload(raw) as T;
  } catch {
    throw new AppError("Invalid JSON request body.", 400);
  }
}

export function ok<T>(data: T, status = 200) {
  return NextResponse.json({ success: true, data }, { status });
}

export function fail(message: string, status = 400, details?: unknown) {
  return NextResponse.json(
    {
      success: false,
      error: message,
      ...(details !== undefined ? { details } : {}),
    },
    { status }
  );
}

export function handleApiError(error: unknown) {
  if (error instanceof AuthError) {
    return fail(error.message, error.status);
  }
  if (error instanceof AppError) {
    return fail(error.message, error.status, error.details);
  }
  if (error instanceof Error && error.name === "DatabaseConfigError") {
    return fail(error.message, 503);
  }
  if (error instanceof ZodError) {
    const first = error.issues[0];
    return fail(
      first?.message || "Validation failed.",
      400,
      error.issues.map((i) => ({ path: i.path.join("."), message: i.message }))
    );
  }

  // Mongo duplicate key error
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: number }).code === 11000
  ) {
    const keyPattern = (error as { keyPattern?: Record<string, unknown> })
      .keyPattern;
    const field = keyPattern ? Object.keys(keyPattern)[0] : "record";
    return fail(`A duplicate ${field} already exists.`, 409);
  }

  console.error("[API_ERROR]", error);
  return fail("An unexpected server error occurred. Please try again.", 500);
}

