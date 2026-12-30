import { Phone } from "@/components/Phone";
import { codeOf } from "@/lib/http";
export default async function Page({ params }: { params: Promise<{ code: string }> }) {
  return <Phone code={codeOf((await params).code)} />;
}
