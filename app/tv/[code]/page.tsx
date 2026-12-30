import { Tv } from "@/components/Tv";
import { codeOf } from "@/lib/http";
export default async function Page({ params }: { params: Promise<{ code: string }> }) {
  return <Tv code={codeOf((await params).code)} />;
}
