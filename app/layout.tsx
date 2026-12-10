import type { Metadata } from "next";
import { Anton, Barlow_Condensed, Inter_Tight, JetBrains_Mono, Montserrat, Saira } from "next/font/google";
import "./globals.css";
import { AvisoBarra } from "@/components/AvisoBarra";
import { Analitica } from "@/components/Analitica";

const anton = Anton({
  variable: "--font-display",
  weight: "400",
  subsets: ["latin"],
});

// Texto de todo el sitio (descripciones, bajadas, preguntas, botones).
const montserrat = Montserrat({
  variable: "--font-body",
  subsets: ["latin"],
});

// Titulares de impacto (hero): condensada, cuadrada e inclinada. Variable con eje de ancho.
const saira = Saira({
  variable: "--font-saira",
  style: ["normal", "italic"],
  axes: ["wdth"],
  subsets: ["latin"],
});

// Palabra gigante «DEPLOY» de la portada: Barlow Condensed Black itálica (solo ese estilo).
const barlow = Barlow_Condensed({
  variable: "--font-barlow",
  weight: "900",
  style: ["italic"],
  subsets: ["latin"],
});

// Portada estilo póster: palabra gigante y año en Inter Tight Black itálica; titular en Bold.
const grot = Inter_Tight({
  variable: "--font-grot",
  weight: ["700", "900"],
  style: ["normal", "italic"],
  subsets: ["latin"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  preload: false, // solo se usa en etiquetas debajo del primer pantallazo
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://deployuy.com"),
  title: "DeployUY · Software a medida y páginas web para todo Uruguay",
  description:
    "Software a medida y páginas web para negocios de todo Uruguay. También automatización y agentes de IA para WhatsApp. Consultora de Salto.",
  alternates: { canonical: "https://deployuy.com/", types: { "application/rss+xml": "https://deployuy.com/blog/feed.xml" } },
  openGraph: {
    type: "website",
    siteName: "DeployUY",
    url: "https://deployuy.com/",
    locale: "es_UY",
    title: "DeployUY · Software a medida y páginas web para todo Uruguay",
    description:
      "Software a medida y páginas web para negocios de todo Uruguay. También automatización y agentes de IA para WhatsApp. Consultora de Salto.",
    images: [{ url: "/img/og-hero.jpg", width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "DeployUY · Software a medida y páginas web para todo Uruguay",
    description:
      "Software a medida y páginas web para negocios de todo Uruguay. También automatización y agentes de IA para WhatsApp. Consultora de Salto.",
    images: ["/img/og-hero.jpg"],
  },
  other: { "theme-color": "#050403" },
};

const ORG_ID = "https://deployuy.com/#organizacion";
const GBP_URL = "https://maps.app.goo.gl/jyDczQcKGHEPvAmc6";

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": "https://deployuy.com/#sitio",
      url: "https://deployuy.com/",
      name: "DeployUY",
      inLanguage: "es-UY",
      publisher: { "@id": ORG_ID },
    },
    {
      "@type": "WebPage",
      "@id": "https://deployuy.com/#pagina",
      url: "https://deployuy.com/",
      name: "DeployUY · Software a medida y páginas web para todo Uruguay",
      inLanguage: "es-UY",
      isPartOf: { "@id": "https://deployuy.com/#sitio" },
      about: { "@id": ORG_ID },
      dateModified: "2026-12-03",
      author: { "@id": "https://deployuy.com/#braian" },
    },
    {
      "@type": "ProfessionalService",
      "@id": ORG_ID,
      name: "DeployUY",
      url: "https://deployuy.com/",
      logo: "https://deployuy.com/img/deploy-logo.png",
      image: "https://deployuy.com/img/og-hero.jpg",
      description:
        "Consultora de desarrollo de Salto, Uruguay: software a medida y páginas web para negocios de todo el país. También automatización de procesos y agentes de IA para WhatsApp e Instagram.",
      email: "deploy.uy@gmail.com",
      telephone: "+59898648853",
      areaServed: [
        { "@type": "City", name: "Salto" },
        { "@type": "Country", name: "Uruguay" },
      ],
      address: {
        "@type": "PostalAddress",
        addressLocality: "Salto",
        addressRegion: "Salto",
        addressCountry: "UY",
      },
      geo: { "@type": "GeoCoordinates", latitude: -31.3833, longitude: -57.9667 },
      founder: {
        "@type": "Person",
        "@id": "https://deployuy.com/#braian",
        name: "Braian González",
        jobTitle: "Desarrollador y fundador",
        sameAs: ["https://www.linkedin.com/in/deploy-undefined-70211b454"],
        worksFor: { "@id": ORG_ID },
      },
      hasMap: GBP_URL,
      sameAs: ["https://instagram.com/deploy.uy", GBP_URL],
      knowsAbout: [
        "Software a medida",
        "Desarrollo de páginas web",
        "Tiendas online",
        "Automatización de procesos",
        "Agentes de IA para WhatsApp",
      ],
      serviceType: [
        "Desarrollo de software a medida",
        "Diseño y desarrollo de páginas web",
        "Automatización de procesos",
        "Agentes de IA para WhatsApp e Instagram",
      ],
    },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es"
      className={`${anton.variable} ${montserrat.variable} ${jetbrainsMono.variable} ${saira.variable} ${barlow.variable} ${grot.variable} antialiased`}
    >
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <AvisoBarra />
        {children}
        <Analitica />
      </body>
    </html>
  );
}
