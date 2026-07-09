import { NextResponse } from "next/server";
import { ZodError } from "zod";

export type ApiSuccess<T> = { success: true; data: T };
export type ApiError = { success: false; error: string; details?: unknown };
export type ApiResponse<T> = ApiSuccess<T> | ApiError;

export function ok<T>(data: T, status = 200) {
  return NextResponse.json<ApiSuccess<T>>({ success: true, data }, { status });
}

export function fail(error: string, status = 400, details?: unknown) {
  return NextResponse.json<ApiError>({ success: false, error, details }, { status });
}

export function zodError(e: ZodError) {
  return fail("VALIDATION_ERROR", 422, e.flatten());
}

export function unauthorized(msg = "Unauthorized") {
  return fail(msg, 401);
}

export function forbidden(msg = "Forbidden") {
  return fail(msg, 403);
}

export function notFound(msg = "Not found") {
  return fail(msg, 404);
}

export function serverError(msg = "Internal server error") {
  return fail(msg, 500);
}

export function handleApiError(e: unknown) {
  if (e instanceof ZodError) return zodError(e);
  if (e instanceof Error) {
    if (e.message === "UNAUTHORIZED") return unauthorized();
    if (e.message === "FORBIDDEN") return forbidden();
    return fail(e.message, 400);
  }
  return serverError();
}
