import { Yonet } from "@/components/Yonet";
import { codeOf } from "@/lib/http";
export default async function Page({ params }: { params: Promise<{ code: string }> }) {
  return <Yonet code={codeOf((await params).code)} />;
}
