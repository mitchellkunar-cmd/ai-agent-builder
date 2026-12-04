import { NextRequest, NextResponse } from "next/server";
import { getSessionBuilds, saveBuild, deleteBuild } from "@/lib/store";

export async function GET(request: NextRequest) {
  const sessionId = request.nextUrl.searchParams.get("sessionId");
  if (!sessionId) {
    return NextResponse.json({ error: "sessionId required" }, { status: 400 });
  }
  const builds = await getSessionBuilds(sessionId);
  return NextResponse.json(builds);
}

export async function POST(request: Request) {
  const { sessionId, json } = await request.json();
  if (!sessionId || !json) {
    return NextResponse.json({ error: "sessionId and json required" }, { status: 400 });
  }
  const build = await saveBuild(sessionId, json);
  if (!build) {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  return NextResponse.json(build);
}

export async function DELETE(request: Request) {
  const { sessionId, buildId } = await request.json();
  await deleteBuild(sessionId, buildId);
  return NextResponse.json({ ok: true });
}
