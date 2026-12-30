import type { Metadata, Viewport } from "next";
import { Archivo, Dela_Gothic_One } from "next/font/google";
import { Kapi } from "@/components/Kapi";
import { dilOku } from "@/lib/dil-sunucu";
import { MARKA } from "@/lib/marka";
import "./base.css";
import "./slides.css";
import "./phone.css";
import "./tv.css";
import "./skin.css";
import "./oyun.css";
import "./duzen.css";
import "./afis.css";
import "./yonet.css";

const disp = Dela_Gothic_One({ weight: "400", subsets: ["latin", "latin-ext"], variable: "--f-disp" });
const body = Archivo({ subsets: ["latin", "latin-ext"], variable: "--f-body", axes: ["wdth"] });

export async function generateMetadata(): Promise<Metadata> {
  const tr = (await dilOku()) === "tr";
  return { title: MARKA.tam, description: tr ? "TV sahne, telefonlar oy pusulası. Herkes yılını sunar, salon puanlar, ödüller dağıtılır." : "The TV is the stage, phones are the ballots. Everyone presents their year, the room scores, trophies fly." };
}
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#1f69ae" };

export default async function Layout({ children }: { children: React.ReactNode }) {
  return <html lang={await dilOku()}><body className={`${disp.variable} ${body.variable}`}><Kapi>{children}</Kapi></body></html>;
}
