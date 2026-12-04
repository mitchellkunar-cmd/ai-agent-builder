import { NextResponse } from "next/server";
import { getAllSessions, createSession, deleteSession } from "@/lib/store";

export async function GET() {
  try {
    const sessions = await getAllSessions();
    return NextResponse.json(sessions);
  } catch (err) {
    return NextResponse.json(
      { error: `Failed to load sessions: ${(err as Error).message}` },
      { status: 503 }
    );
  }
}

export async function POST(request: Request) {
  const { name, createdBy } = await request.json();
  if (!name?.trim()) {
    return NextResponse.json({ error: "Name is required" }, { status: 400 });
  }
  try {
    const session = await createSession(name.trim(), createdBy || "Unknown");
    return NextResponse.json(session);
  } catch (err) {
    return NextResponse.json(
      { error: `Failed to create session: ${(err as Error).message}` },
      { status: 503 }
    );
  }
}

export async function DELETE(request: Request) {
  const { id } = await request.json();
  try {
    await deleteSession(id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: `Failed to delete session: ${(err as Error).message}` },
      { status: 503 }
    );
  }
}
