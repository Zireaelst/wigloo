import { codeOf, handle } from "@/lib/http";
import { Oops, getView, runOp } from "@/lib/ops";
import { islemSiniri, yokSiniri } from "@/lib/sinir";
type Ctx = { params: Promise<{ code: string }> };
/** Rastgele kod deneyerek başkasının yayınını arayanı yavaşlatır */
async function ara<T>(req: Request, is: () => Promise<T>) {
  try { return await is(); } catch (e) { if (e instanceof Oops && e.status === 404) await yokSiniri(req); throw e; }
}
export const GET = (req: Request, { params }: Ctx) =>
  handle(async () => { const code = codeOf((await params).code); return ara(req, () => getView(code, req.headers.get("x-token"))); });
export const POST = (req: Request, { params }: Ctx) =>
  handle(async () => {
    const code = codeOf((await params).code), body = await req.json();
    await islemSiniri(req, code, body?.op);
    return ara(req, () => runOp(code, req.headers.get("x-token"), body));
  });
