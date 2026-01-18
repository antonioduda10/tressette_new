import { NextRequest, NextResponse } from "next/server";
import { lobbyHub } from "@/lib/tressette/hub";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ lobbyId: string }> }
) {
  const { lobbyId } = await context.params;

  try {
    const result = lobbyHub.addBot(lobbyId);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Erro ao adicionar bot" },
      { status: 400 }
    );
  }
}
