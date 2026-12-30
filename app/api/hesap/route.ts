import { girisSart, hesapAcik, hesapAyar, hesapIslem, kimlik, yayinlarim } from "@/lib/hesap";
import { handle } from "@/lib/http";
import { Oops } from "@/lib/ops";
export const GET = (req: Request) =>
  handle(async () => { const uid = await kimlik(req); return { ...hesapAyar(), yayinlar: uid ? await yayinlarim(uid) : [] }; });
export const POST = (req: Request) =>
  handle(async () => {
    if (!hesapAcik) throw new Oops("Bilinmeyen işlem.", 404);
    return hesapIslem((await girisSart(req))!, await req.json());
  });
