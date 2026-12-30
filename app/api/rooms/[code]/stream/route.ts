import { codeOf } from "@/lib/http";
import { local, useSupabase } from "@/lib/store";
// Yalnızca yerel modda: Supabase yokken canlı bildirimleri bu akış taşır.
export const dynamic = "force-dynamic";
export async function GET(req: Request, { params }: { params: Promise<{ code: string }> }) {
  if (useSupabase) return new Response("yok", { status: 404 });
  const code = codeOf((await params).code);
  const topic = (new URL(req.url).searchParams.get("fx") ? "fx:" : "room:") + code;
  const { bus } = local();
  const enc = new TextEncoder();
  let stop = () => {};
  const body = new ReadableStream({
    start(c) {
      const send = (s: string) => { try { c.enqueue(enc.encode(s)); } catch { stop(); } };
      const on = (p: unknown) => send(`data: ${JSON.stringify(p)}\n\n`);
      const beat = setInterval(() => send(": .\n\n"), 15000);
      stop = () => { clearInterval(beat); bus.off(topic, on); };
      bus.on(topic, on);
      req.signal.addEventListener("abort", () => { stop(); try { c.close(); } catch {} });
      send(": merhaba\n\n");
    },
    cancel() { stop(); },
  });
  return new Response(body, { headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache, no-transform", Connection: "keep-alive" } });
}
