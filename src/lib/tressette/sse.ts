import { lobbyHub } from "./hub";

const encoder = new TextEncoder();

const formatEvent = (data: unknown) => encoder.encode(`data: ${JSON.stringify(data)}\n\n`);

export const streamLobby = (lobbyId: string) => {
  const stream = new ReadableStream({
    start(controller) {
      let closed = false;
      let keepAlive: ReturnType<typeof setInterval> | null = null;
      let unsubscribe: () => void = () => {};

      const cleanup = () => {
        if (closed) return;
        closed = true;
        if (keepAlive) clearInterval(keepAlive);
        unsubscribe();
        try {
          controller.close();
        } catch (err) {
          // ignore close errors
        }
      };

      const safeEnqueue = (chunk: Uint8Array | string) => {
        if (closed) return;
        try {
          controller.enqueue(typeof chunk === "string" ? encoder.encode(chunk) : chunk);
        } catch (err) {
          console.warn("SSE enqueue falhou", err);
          cleanup();
        }
      };

      // Send initial snapshot
      safeEnqueue(formatEvent(lobbyHub.state(lobbyId)));

      unsubscribe = lobbyHub.subscribe(lobbyId, (state) => {
        safeEnqueue(formatEvent(state));
      });

      keepAlive = setInterval(() => {
        safeEnqueue(`: ping\n\n`);
      }, 20000);

      controller.onCancel = cleanup;
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
};
