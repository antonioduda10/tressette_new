import { NextResponse } from "next/server";
import { lobbyHub } from "@/lib/tressette/hub";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ lobbyId: string }> },
) {
  try {
    const { lobbyId } = await params;
    const state = lobbyHub.state(lobbyId);
    return NextResponse.json({ state });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erro ao ler estado.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
