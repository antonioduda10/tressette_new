import { NextRequest, NextResponse } from "next/server";
import { lobbyHub } from "@/lib/tressette/hub";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ lobbyId: string }> },
) {
  const { lobbyId } = await context.params;

  try {
    const body = await req.json();
    const playerId = body?.playerId;
    if (!playerId) {
      return NextResponse.json({ error: "playerId é obrigatório." }, { status: 400 });
    }

    const state = lobbyHub.leave(lobbyId, playerId);
    return NextResponse.json({ state }, { status: 200 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Erro ao sair da mesa." },
      { status: 400 },
    );
  }
}
