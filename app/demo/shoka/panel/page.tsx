import type { Metadata } from "next";
import { PanelGestion } from "@/components/demo/PanelGestion";
import { SHOKA } from "@/lib/demo-shoka";

/* Demo privada del panel de gestión: sin indexar, fuera del sitemap y sin enlaces desde el sitio. */
const titulo = "Panel de gestión · demo para SHOKA | DeployUY";

export const metadata: Metadata = {
  title: titulo,
  description: "Demo privada: pedidos con foto, estados y stock desde el teléfono.",
  robots: { index: false, follow: false },
  alternates: { canonical: "https://deployuy.com/demo/shoka/panel" },
};

export default function Page() {
  return <PanelGestion config={SHOKA} />;
}
