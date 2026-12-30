import { Hazirla } from "@/components/Hazirla";
import { codeOf } from "@/lib/http";
export default async function Page({ params }: { params: Promise<{ code: string }> }) {
  return <Hazirla code={codeOf((await params).code)} />;
}
