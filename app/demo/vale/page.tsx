import type { Metadata } from "next";
import { DemoTienda } from "@/components/demo/DemoTienda";
import { VALE } from "@/lib/demo-vale";

/* Demo privada para mostrar a prospectos: sin indexar, fuera del sitemap y sin enlaces desde el sitio. */
const titulo = "Demo para Vale Indumentaria | DeployUY";
const descripcion = "Demo privada: el cliente arma el pedido en la web y llega a WhatsApp ya escrito.";

export const metadata: Metadata = {
  title: titulo,
  description: descripcion,
  robots: { index: false, follow: false },
  alternates: { canonical: "https://deployuy.com/demo/vale" },
  openGraph: { type: "website", siteName: "DeployUY", url: "https://deployuy.com/demo/vale", title: titulo, description: descripcion },
};

export default function Page() {
  return <DemoTienda config={VALE} />;
}
