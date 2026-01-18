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
    const cardId = typeof body?.cardId === "string" ? body.cardId : "";
    const result = lobbyHub.play(lobbyId, playerId, cardId);
    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erro ao jogar carta.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
