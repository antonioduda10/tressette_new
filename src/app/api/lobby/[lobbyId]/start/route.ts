import { NextResponse } from "next/server";
import { lobbyHub } from "@/lib/tressette/hub";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ lobbyId: string }> },
) {
  try {
    const { lobbyId } = await params;
    const body = await request.json();
    const playerId = typeof body?.playerId === "string" ? body.playerId : "";
    const state = lobbyHub.start(lobbyId, playerId);
    return NextResponse.json({ state });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erro ao iniciar.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
