import { promises as fs } from "node:fs";
import path from "node:path";
import { DATA_DIR } from "@/lib/store";
export async function GET(_: Request, { params }: { params: Promise<{ name: string[] }> }) {
  const root = path.join(DATA_DIR, "files");
  const file = path.join(root, ...(await params).name);
  if (!file.startsWith(root + path.sep)) return new Response(null, { status: 404 });
  try {
    const buf = await fs.readFile(file);
    const type = file.endsWith(".png") ? "image/png" : file.endsWith(".webp") ? "image/webp" : "image/jpeg";
    return new Response(new Uint8Array(buf), { headers: { "Content-Type": type, "Cache-Control": "public, max-age=31536000, immutable" } });
  } catch { return new Response(null, { status: 404 }); }
}
