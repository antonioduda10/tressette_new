import { NextResponse } from "next/server";
import { lobbyHub } from "@/lib/tressette/hub";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ lobbyId: string }> },
) {
  try {
    const { lobbyId } = await params;
    const body = await _request.json();
    const name = typeof body?.name === "string" ? body.name : "";
    const result = lobbyHub.join(lobbyId, name);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erro ao entrar.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
