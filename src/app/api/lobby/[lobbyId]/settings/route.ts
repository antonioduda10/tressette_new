import { NextResponse } from "next/server";
import { lobbyHub, MIN_BOT_DELAY_MS, MAX_BOT_DELAY_MS } from "@/lib/tressette/hub";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ lobbyId: string }> },
) {
  try {
    const { lobbyId } = await params;
    const body = await request.json();
    const delay = Number(body?.botDelayMs);
    if (!Number.isFinite(delay)) {
      return NextResponse.json({ error: "botDelayMs inválido" }, { status: 400 });
    }
    if (delay < MIN_BOT_DELAY_MS || delay > MAX_BOT_DELAY_MS) {
      return NextResponse.json(
        { error: `botDelayMs deve estar entre ${MIN_BOT_DELAY_MS} e ${MAX_BOT_DELAY_MS}` },
        { status: 400 },
      );
    }
    const state = lobbyHub.setBotDelay(lobbyId, delay);
    return NextResponse.json({ state });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erro ao salvar configuração.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
