import { codeOf, handle } from "@/lib/http";
import { upload } from "@/lib/ops";
import { yuklemeSiniri } from "@/lib/sinir";
export const POST = (req: Request, { params }: { params: Promise<{ code: string }> }) =>
  handle(async () => {
    const code = codeOf((await params).code);
    await yuklemeSiniri(code);
    return upload(code, req.headers.get("x-token"), Buffer.from(await req.arrayBuffer()), req.headers.get("content-type") || "", new URL(req.url).searchParams.get("for"));
  });
