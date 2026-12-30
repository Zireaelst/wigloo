import "server-only";
import { cookies, headers } from "next/headers";
import { dilSec } from "./dil";
export const dilOku = async () => dilSec((await cookies()).get("dil")?.value, (await headers()).get("accept-language"));
