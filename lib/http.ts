import { Oops } from "./ops";
export async function handle(fn: () => Promise<unknown>) {
  try {
    return Response.json(await fn(), { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    if (e instanceof Oops) return Response.json({ error: e.message, vars: e.vars }, { status: e.status });
    console.error(e);
    return Response.json({ error: "Bir şeyler ters gitti." }, { status: 500 });
  }
}
export const codeOf = (c: string) => decodeURIComponent(c).toUpperCase().slice(0, 8);
