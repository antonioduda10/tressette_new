import { streamLobby } from "@/lib/tressette/sse";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ lobbyId: string }> },
) {
  const { lobbyId } = await params;
  return streamLobby(lobbyId);
}
