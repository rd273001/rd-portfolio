import { createHash } from "node:crypto";

import { NextRequest, NextResponse } from "next/server";

import {
  FALLBACK_PUBLIC_RESUME_PATH,
  RESUME_INLINE_FILENAME,
} from "@/lib/resume/constants";
import { resolveActiveResumePdf } from "@/lib/resume/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Builds the inline PDF response for GET and HEAD requests with conditional ETag support. */
async function buildResumeResponse(
  request: NextRequest,
  method: "GET" | "HEAD",
): Promise<NextResponse> {
  const active = await resolveActiveResumePdf();

  if (!active) {
    return NextResponse.redirect(
      new URL(FALLBACK_PUBLIC_RESUME_PATH, request.url),
      307,
    );
  }

  const hash = createHash("sha256")
    .update(active.bytes)
    .digest("hex")
    .slice(0, 24);
  const etag = `"sha256-${hash}"`;

  const headers = new Headers({
    "Content-Type": "application/pdf",
    "Content-Disposition": `inline; filename="${RESUME_INLINE_FILENAME}"`,
    "Cache-Control": "public, max-age=0, must-revalidate",
    ETag: etag,
    "X-Content-Type-Options": "nosniff",
  });

  if (
    !request.nextUrl.searchParams.has("t") &&
    request.headers.get("if-none-match") === etag
  ) {
    return new NextResponse(null, { status: 304, headers });
  }

  headers.set("Content-Length", String(active.bytes.byteLength));

  return new NextResponse(method === "HEAD" ? null : Buffer.from(active.bytes), {
    status: 200,
    headers,
  });
}

/** Streams the active resume PDF inline from Supabase Storage with static fallback. */
export async function GET(request: NextRequest): Promise<NextResponse> {
  return buildResumeResponse(request, "GET");
}

/** Returns inline PDF metadata and ETag headers without sending the file body. */
export async function HEAD(request: NextRequest): Promise<NextResponse> {
  return buildResumeResponse(request, "HEAD");
}