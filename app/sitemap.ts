import type { MetadataRoute } from "next";

/* Fechas fijas: la de la última edición real de cada página. Actualizarlas al cambiar su contenido (Google ignora fechas que cambian en cada despliegue). */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: "https://deployuy.com/",
      lastModified: new Date("2026-12-07"),
      changeFrequency: "monthly",
      priority: 1,
    },
    {
      url: "https://deployuy.com/paginas-web",
      lastModified: new Date("2026-12-02"),
      changeFrequency: "monthly" as const,
      priority: 0.9,
    },
    {
      url: "https://deployuy.com/software-a-medida",
      lastModified: new Date("2026-12-02"),
      changeFrequency: "monthly" as const,
      priority: 0.9,
    },
    {
      url: "https://deployuy.com/automatizacion",
      lastModified: new Date("2026-12-02"),
      changeFrequency: "monthly" as const,
      priority: 0.9,
    },
    {
      url: "https://deployuy.com/agentes-whatsapp",
      lastModified: new Date("2026-12-02"),
      changeFrequency: "monthly" as const,
      priority: 0.9,
    },
    {
      url: "https://deployuy.com/nosotros",
      lastModified: new Date("2026-12-03"),
      changeFrequency: "yearly" as const,
      priority: 0.6,
    },
    {
      url: "https://deployuy.com/privacidad",
      lastModified: new Date("2026-12-07"),
      changeFrequency: "yearly" as const,
      priority: 0.2,
    },
    {
      url: "https://deployuy.com/blog",
      lastModified: new Date("2026-12-03"),
      changeFrequency: "weekly" as const,
      priority: 0.7,
    },
    {
      url: "https://deployuy.com/blog/cuanto-cuesta-una-pagina-web-en-uruguay",
      lastModified: new Date("2026-12-03"),
      changeFrequency: "monthly" as const,
      priority: 0.8,
    },
    {
      url: "https://deployuy.com/blog/cuanto-cuesta-un-software-a-medida-en-uruguay",
      lastModified: new Date("2026-12-03"),
      changeFrequency: "monthly" as const,
      priority: 0.8,
    },
    {
      url: "https://deployuy.com/blog/cuanto-cuesta-una-tienda-online-en-uruguay",
      lastModified: new Date("2026-12-03"),
      changeFrequency: "monthly" as const,
      priority: 0.8,
    },
    {
      url: "https://deployuy.com/casos",
      lastModified: new Date("2026-12-02"),
      changeFrequency: "monthly" as const,
      priority: 0.7,
    },
    {
      url: "https://deployuy.com/casos/emy",
      lastModified: new Date("2026-12-02"),
      changeFrequency: "monthly" as const,
      priority: 0.6,
    },
    {
      url: "https://deployuy.com/casos/riofit",
      lastModified: new Date("2026-12-02"),
      changeFrequency: "monthly" as const,
      priority: 0.6,
    },
    ...(
      [
        ["software-a-medida", "2026-12-07"],
        ["paginas-web", "2026-12-07"],
        ["automatizacion", "2026-12-07"],
        ["agentes-whatsapp", "2026-12-02"],
      ] as const
    ).map(
      ([slug, fecha]) => ({
        url: `https://deployuy.com/${slug}`,
        lastModified: new Date(fecha),
        changeFrequency: "monthly" as const,
        priority: 0.8,
      }),
    ),
  ];
}
