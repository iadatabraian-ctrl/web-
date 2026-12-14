import type { Metadata } from "next";
import { DemoTienda } from "@/components/demo/DemoTienda";

/* Demo privada para mostrar a prospectos: sin indexar, fuera del sitemap y sin enlaces desde el sitio. */
const titulo = "Demo de tienda con pedido por WhatsApp | DeployUY";
const descripcion = "Tienda de ejemplo: el cliente arma el pedido en la web y llega a WhatsApp ya escrito. Marca, fotos y precios ficticios.";

export const metadata: Metadata = {
  title: titulo,
  description: descripcion,
  robots: { index: false, follow: false },
  alternates: { canonical: "https://deployuy.com/demo/tienda" },
  openGraph: { type: "website", siteName: "DeployUY", url: "https://deployuy.com/demo/tienda", title: titulo, description: descripcion },
};

export default function Page() {
  return <DemoTienda />;
}
