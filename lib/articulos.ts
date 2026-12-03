/* Artículos del blog. El contenido sale de los valores públicos del sitio (lib/servicios.ts y FAQ);
   al cambiar precios o plazos allá, actualizar acá y la fecha `modificado`. */

export type Bloque =
  | { tipo: "p"; texto: string }
  | { tipo: "lista"; items: string[] }
  | { tipo: "niveles"; items: { nombre: string; precio: string; plazo: string; resumen: string; incluye: string[] }[] };

export type Articulo = {
  slug: string;
  titulo: string;
  metaTitle: string;
  descripcion: string;
  publicado: string; // AAAA-MM-DD
  modificado: string; // AAAA-MM-DD
  respuesta: string; // respuesta corta, arriba del todo
  secciones: { h2: string; bloques: Bloque[] }[];
  faq: { q: string; a: string }[];
  whatsappTexto: string;
};

export const ARTICULOS: Articulo[] = [
  {
    slug: "cuanto-cuesta-una-pagina-web-en-uruguay",
    titulo: "Cuánto cuesta una página web en Uruguay en 2026",
    metaTitle: "Cuánto cuesta una página web en Uruguay (2026) | DeployUY",
    descripcion:
      "Precios reales de una página web en Uruguay: de $8.000 a $25.000 UYU según secciones, tienda online y diseño. Plazos, qué incluye y qué preguntar al pedir presupuesto.",
    publicado: "2026-12-03",
    modificado: "2026-12-03",
    respuesta:
      "En DeployUY, una página web cuesta entre $8.000 y $25.000 UYU y se entrega en 7 a 20 días. El valor depende de tres cosas: cuántas secciones tiene, si vende online o solo muestra el negocio, y si necesita textos, fotos o diseño nuevo.",
    secciones: [
      {
        h2: "Qué define el precio de una página web",
        bloques: [
          { tipo: "p", texto: "No existe un precio único, porque dos páginas pueden tener alcances muy distintos. Estos son los factores que más pesan:" },
          {
            tipo: "lista",
            items: [
              "Cantidad de secciones y páginas: una presencia de pocas secciones lleva menos trabajo que un sitio con varias páginas internas.",
              "Si vendés online o solo mostrás tu negocio: una tienda con catálogo, carrito y medios de pago es el escalón más alto.",
              "Si necesita textos, fotos o diseño nuevo: cuando la marca y el material ya existen, el proyecto es más corto.",
            ],
          },
        ],
      },
      {
        h2: "Los tres niveles: de $8.000 a $25.000 UYU",
        bloques: [
          { tipo: "p", texto: "Los rangos son orientativos. Cada proyecto se cotiza según lo que el negocio necesita, sin paquetes cerrados." },
          {
            tipo: "niveles",
            items: [
              { nombre: "Básico", precio: "Desde $8.000 UYU", plazo: "7 días", resumen: "Presencia clara y profesional.", incluye: ["Hasta 5 secciones", "Diseño a medida con tu marca", "Adaptada a celulares", "Botón de WhatsApp y formulario"] },
              { nombre: "Medio", precio: "Aprox. $16.500 UYU", plazo: "14 días", resumen: "Pensada para generar contactos.", incluye: ["Hasta 10 secciones o páginas", "Textos orientados a la conversión", "Velocidad y SEO on-page", "Redes, mapa y reservas"] },
              { nombre: "Amplio", precio: "Hasta $25.000 UYU", plazo: "20 días", resumen: "Para vender online.", incluye: ["Tienda online completa", "Medios de pago", "Todas las páginas necesarias", "Capacitación para cargar productos"] },
            ],
          },
        ],
      },
      {
        h2: "Qué preguntar al pedir un presupuesto",
        bloques: [
          { tipo: "p", texto: "Para comparar presupuestos con criterio, conviene que todos respondan lo mismo:" },
          {
            tipo: "lista",
            items: [
              "Si el diseño es a medida o sobre una plantilla.",
              "Qué está incluido y qué se paga aparte (dominio, hosting, mantenimiento).",
              "Cuántos días demora y qué pasa si el plazo se extiende.",
              "Cómo se paga: qué porcentaje es adelanto y cuándo se abona el resto.",
              "Qué garantía hay después de la entrega y qué cubre.",
              "Si el sitio queda preparado para que Google lo lea (títulos, descripciones, datos estructurados, mapa del sitio).",
              "Quién hace el trabajo y con quién se habla durante el proyecto.",
            ],
          },
        ],
      },
      {
        h2: "Cuánto tarda y cómo se paga",
        bloques: [
          { tipo: "p", texto: "Una página web demora entre 7 y 20 días, según el alcance acordado en la propuesta. El pago es un adelanto para arrancar y el resto contra entrega." },
          { tipo: "p", texto: "Después de la entrega hay 30 días de garantía: los errores que surjan se corrigen sin costo. Pasado ese plazo, los cambios o funciones nuevas se cotizan por separado." },
        ],
      },
      {
        h2: "Qué no garantiza el precio de una página",
        bloques: [
          { tipo: "p", texto: "Una página bien hecha sale optimizada para ser indexada, pero el posicionamiento en Google depende además de la competencia y de la antigüedad del dominio, y se construye con el tiempo. Desconfiá de quien prometa el primer puesto como parte del precio de la web." },
        ],
      },
    ],
    faq: [
      { q: "¿Cuánto cuesta una página web en Uruguay?", a: "Los sitios desarrollados por DeployUY van desde $8.000 hasta $25.000 UYU, según la cantidad de secciones, funciones y nivel de diseño requerido." },
      { q: "¿Cuánto demora el desarrollo de un sitio web?", a: "Entre 7 y 20 días, según el alcance acordado en la propuesta." },
      { q: "¿El sitio se diseña con plantillas?", a: "No. Cada sitio se diseña y programa a medida, de modo que refleje la identidad de la marca y se diferencie de la competencia." },
      { q: "¿Hacen tiendas online?", a: "Sí. Catálogo, carrito, medios de pago como Mercado Pago o transferencia, control de stock y pedidos. El valor depende de la cantidad de productos, los medios de pago y los envíos, y se cotiza según el alcance." },
    ],
    whatsappTexto: "Hola, leí la guía de precios y quiero cotizar una página web",
  },
];

export const getArticulo = (slug: string) => ARTICULOS.find((a) => a.slug === slug);

export const fechaLarga = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString("es-UY", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
