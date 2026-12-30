import { girisSart } from "@/lib/hesap";
import { handle } from "@/lib/http";
import { createRoom } from "@/lib/ops";
import { yayinSiniri } from "@/lib/sinir";
export const POST = (req: Request) => handle(async () => { await yayinSiniri(req); const uid = await girisSart(req); return createRoom(await req.json(), uid); });
