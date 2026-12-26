import type { ServicioSlug } from "@/lib/servicios";

/* Lista de casos: un solo lugar para la página /casos, las tarjetas de cada servicio y el mapa del sitio.
   Para sumar un caso: agregar un objeto acá y crear su página en app/casos/<slug>/page.tsx. */

/** Colores propios del cliente: cada tarjeta toma la identidad del proyecto que muestra, no la de Deploy. */
export type TemaCaso = { fondo: string; tinta: string; suave: string; acento: string; sobreAcento: string; pastilla: string; sobrePastilla: string };

export type Caso = {
  slug: string;
  servicios: ServicioSlug[];
  etiqueta: string;
  titulo: string;
  destacado: string;
  texto: string;
  imagen: string;
  alt: string;
  tema: TemaCaso;
};

export const CASOS: Caso[] = [
  {
    slug: "emy",
    servicios: ["tiendas-online"],
    etiqueta: "Caso real",
    titulo: "EMY Indumentaria,",
    destacado: "tienda online.",
    texto: "Catálogo con pago por Mercado Pago y un panel donde la dueña carga stock, fotos y pedidos sola.",
    imagen: "/img/emy-tienda-portada.webp",
    alt: "Tienda online de EMY Indumentaria en celular",
    // Bordó y crema de la tienda de EMY.
    tema: { fondo: "#5c0f24", tinta: "#faf6f1", suave: "rgba(250,246,241,0.8)", acento: "#faf6f1", sobreAcento: "#5c0f24", pastilla: "#faf6f1", sobrePastilla: "#5c0f24" },
  },
  {
    slug: "riofit",
    servicios: ["software-a-medida"],
    etiqueta: "Fitness app",
    titulo: "Río Fit,",
    destacado: "sistema para gimnasios.",
    texto: "Socios, cuotas y rutinas por socio, con panel de administrador y panel de socio.",
    imagen: "/img/riofit-socio-2.webp",
    alt: "Panel del socio de Río Fit en celular",
    // Azul noche y naranja de la app de Río Fit.
    tema: { fondo: "#0b2239", tinta: "#f6f1e7", suave: "rgba(246,241,231,0.72)", acento: "#ff7a1a", sobreAcento: "#0b2239", pastilla: "#ff7a1a", sobrePastilla: "#0b2239" },
  },
];

export const casosDe = (servicio: ServicioSlug) => CASOS.filter((c) => c.servicios.includes(servicio));
