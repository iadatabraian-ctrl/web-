import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: "https://deployuy.com/",
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 1,
    },
    {
      url: "https://deployuy.com/nosotros",
      lastModified: new Date(),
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
      lastModified: new Date(),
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
      lastModified: new Date(),
      changeFrequency: "monthly" as const,
      priority: 0.7,
    },
    {
      url: "https://deployuy.com/casos/emy",
      lastModified: new Date(),
      changeFrequency: "monthly" as const,
      priority: 0.6,
    },
    {
      url: "https://deployuy.com/casos/riofit",
      lastModified: new Date(),
      changeFrequency: "monthly" as const,
      priority: 0.6,
    },
    ...["software-a-medida", "paginas-web", "automatizacion", "agentes-whatsapp"].map(
      (slug) => ({
        url: `https://deployuy.com/${slug}`,
        lastModified: new Date(),
        changeFrequency: "monthly" as const,
        priority: 0.8,
      }),
    ),
  ];
}
