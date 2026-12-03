import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** SSE barato: snapshot do Kanban a cada 4s (sem Supabase). */
export async function GET() {
  const session = await getSession();
  if (!session) {
    return new Response("Unauthorized", { status: 401 });
  }

  const encoder = new TextEncoder();
  let closed = false;
  let timer: ReturnType<typeof setInterval> | null = null;

  const stream = new ReadableStream({
    start(controller) {
      const send = async () => {
        if (closed) return;
        try {
          const [etapas, negocios] = await Promise.all([
            prisma.etapaKanban.findMany({
              where: { empresaId: session.empresaId, ativo: true },
              orderBy: { ordem: "asc" },
              select: {
                id: true,
                nome: true,
                codigo: true,
                _count: { select: { negocios: true } },
              },
            }),
            prisma.negocio.findMany({
              where: { empresaId: session.empresaId, deletedAt: null },
              select: {
                id: true,
                titulo: true,
                etapaId: true,
                updatedAt: true,
                valor: true,
              },
              orderBy: { updatedAt: "desc" },
              take: 200,
            }),
          ]);
          const payload = JSON.stringify({
            at: new Date().toISOString(),
            etapas,
            negocios,
          });
          controller.enqueue(encoder.encode(`data: ${payload}\n\n`));
        } catch {
          closed = true;
          if (timer) clearInterval(timer);
          try {
            controller.close();
          } catch {
            /* ignore */
          }
        }
      };

      void send();
      timer = setInterval(() => void send(), 4000);
    },
    cancel() {
      closed = true;
      if (timer) clearInterval(timer);
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
