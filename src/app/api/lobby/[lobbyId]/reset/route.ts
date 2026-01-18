import { NextResponse } from "next/server";
import { lobbyHub } from "@/lib/tressette/hub";

export async function POST(
  _req: Request,
  context: { params: Promise<{ lobbyId: string }> },
) {
  const { lobbyId } = await context.params;

  try {
    const state = lobbyHub.reset(lobbyId);
    return NextResponse.json({ state }, { status: 200 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Erro ao reiniciar a mesa." },
      { status: 400 },
    );
  }
}
