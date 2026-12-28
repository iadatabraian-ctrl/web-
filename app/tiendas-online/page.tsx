import type { Metadata } from "next";
import { Inter_Tight } from "next/font/google";
import { ServicePage } from "@/components/ServicePage";
import { getServicio } from "@/lib/servicios";

// La letra de la portada, con todos los grosores.
const grot = Inter_Tight({ variable: "--font-grot", subsets: ["latin"] });

const s = getServicio("tiendas-online");
const url = "https://deployuy.com/tiendas-online";

export const metadata: Metadata = {
  title: s.metaTitle,
  description: s.metaDescription,
  alternates: { canonical: url },
  openGraph: {
    type: "website",
    siteName: "DeployUY",
    url,
    locale: "es_UY",
    title: s.metaTitle,
    description: s.metaDescription,
    images: [{ url: "/img/og-hero.jpg", width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: s.metaTitle,
    description: s.metaDescription,
    images: ["/img/og-hero.jpg"],
  },
};

export default function Page() {
  return <div className={grot.variable}><ServicePage slug="tiendas-online" /></div>;
}
