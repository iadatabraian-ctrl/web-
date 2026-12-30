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
  servicio?: { href: string; label: string };
};

export const ARTICULOS: Articulo[] = [
  {
    slug: "cuanto-cuesta-una-pagina-web-en-uruguay",
    titulo: "Cuánto cuesta una página web en Uruguay en 2026",
    metaTitle: "Cuánto cuesta una página web en Uruguay (2026) | DeployUY",
    descripcion:
      "Precios reales de una página web en Uruguay: de $8.000 a $25.000 UYU según secciones y funciones. Plazos y qué incluye.",
    publicado: "2026-12-03",
    modificado: "2026-12-03",
    respuesta:
      "En DeployUY, una página web cuesta entre $8.000 y $25.000 UYU y se entrega en 7 a 20 días. El valor depende de tres cosas: cuántas secciones tiene, qué funciones suma, y si necesita textos, fotos o diseño nuevo.",
    secciones: [
      {
        h2: "Qué define el precio de una página web",
        bloques: [
          { tipo: "p", texto: "No existe un precio único, porque dos páginas pueden tener alcances muy distintos. Estos son los factores que más pesan:" },
          {
            tipo: "lista",
            items: [
              "Cantidad de secciones y páginas: una presencia de pocas secciones lleva menos trabajo que un sitio con varias páginas internas.",
              "Qué funciones suma: formularios, reservas o contenido que cambia seguido. Vender online es otro servicio, con su propio precio.",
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
              { nombre: "Amplio", precio: "Hasta $25.000 UYU", plazo: "20 días", resumen: "Para mostrar todo tu negocio.", incluye: ["Funciones a medida", "Formularios y consultas", "Todas las páginas necesarias", "Capacitación para cargar productos"] },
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
      { q: "¿Hacen tiendas online?", a: "Sí, es un servicio aparte de las páginas web: catálogo, carrito, Mercado Pago o transferencia, control de stock y panel de pedidos. El precio de lanzamiento es de $12.000 UYU más $1.000 por año, para los primeros 5 clientes; después pasa a $18.000." },
    ],
    whatsappTexto: "Hola, leí la guía de precios y quiero cotizar una página web",
  },
  {
    slug: "cuanto-cuesta-un-software-a-medida-en-uruguay",
    titulo: "Cuánto cuesta un software a medida en Uruguay en 2026",
    metaTitle: "Cuánto cuesta un software a medida en Uruguay (2026) | DeployUY",
    descripcion:
      "Precio de un software a medida en Uruguay: de USD 800 a 1.200, más USD 40 a 80 por mes de mantenimiento. Plazos y niveles.",
    publicado: "2026-12-03",
    modificado: "2026-12-03",
    respuesta:
      "En DeployUY, un software a medida parte desde USD 800–1.200, con un mantenimiento mensual de USD 40 a 80, y se desarrolla en 20 a 30 días. El valor depende de cuántas funciones necesita el sistema, cuántas personas lo usan y con qué permisos, y qué herramientas hay que conectar.",
    secciones: [
      {
        h2: "Qué es un software a medida y en qué se diferencia de un programa estándar",
        bloques: [
          { tipo: "p", texto: "Es un sistema desarrollado específicamente para una empresa, a partir de sus procesos y necesidades. Un programa estándar obliga a ajustar la operación a sus límites; el software a medida se diseña desde la operación, e incluye solo las funciones que el negocio utiliza." },
        ],
      },
      {
        h2: "Qué define el precio",
        bloques: [
          {
            tipo: "lista",
            items: [
              "Cuántas funciones necesita el sistema.",
              "Cuántas personas lo usan y con qué permisos.",
              "Qué herramientas hay que conectar (Google Sheets y Excel, Mercado Pago, WhatsApp Business, correo, sistemas o bases de datos existentes).",
            ],
          },
        ],
      },
      {
        h2: "Los tres niveles: de USD 800 a USD 1.200",
        bloques: [
          { tipo: "p", texto: "Los valores son orientativos. El precio definitivo se establece en la propuesta, una vez relevado el alcance. No hay paquetes cerrados." },
          {
            tipo: "niveles",
            items: [
              { nombre: "Básico", precio: "Desde USD 800", plazo: "20 días", resumen: "Un proceso resuelto de punta a punta.", incluye: ["Panel de gestión simple", "Hasta 2 usuarios con permisos", "Una función principal bien resuelta", "30 días de garantía"] },
              { nombre: "Medio", precio: "Aprox. USD 1.000", plazo: "25 días", resumen: "Varias áreas del negocio en un mismo sistema.", incluye: ["Varios módulos conectados", "Usuarios y permisos por rol", "Una o dos integraciones", "Reportes e indicadores"] },
              { nombre: "Amplio", precio: "Hasta USD 1.200", plazo: "30 días", resumen: "El sistema completo de tu operación.", incluye: ["Sistema completo a medida", "Más usuarios y más roles", "Varias integraciones", "Reportes avanzados"] },
            ],
          },
        ],
      },
      {
        h2: "El mantenimiento mensual: USD 40 a 80",
        bloques: [
          { tipo: "p", texto: "Además del desarrollo, el sistema tiene un mantenimiento mensual de USD 40 a 80. Al pedir un presupuesto de cualquier proveedor, conviene preguntar si ese costo mensual existe, qué cubre y cuánto es." },
        ],
      },
      {
        h2: "Cuándo conviene un software a medida",
        bloques: [
          {
            tipo: "lista",
            items: [
              "Los pedidos quedan perdidos entre Instagram, WhatsApp y mensajes.",
              "Las ventas se llevan en una libreta o una planilla, y a veces no se sabe qué falta entregar.",
              "Cada vez que alguien pregunta si hay stock, hay que ir a mirar.",
              "Se pasa más tiempo anotando y coordinando que vendiendo.",
              "Los programas que existen no se adaptan a la forma de vender del negocio.",
            ],
          },
        ],
      },
      {
        h2: "Cuánto tarda y cómo se paga",
        bloques: [
          { tipo: "p", texto: "El desarrollo demora entre 20 y 30 días, según el alcance acordado. El pago es un adelanto para arrancar y el resto contra entrega, con 30 días de garantía posteriores en los que los arreglos no tienen costo." },
          { tipo: "p", texto: "Cualquier función nueva, más adelante, se cotiza como un alcance adicional, bajo las mismas condiciones del proyecto original." },
        ],
      },
    ],
    faq: [
      { q: "¿Cuánto cuesta un software a medida?", a: "Los proyectos parten desde USD 800–1.200, con un mantenimiento mensual de USD 40 a 80. El valor definitivo se establece en la propuesta, una vez relevado el alcance." },
      { q: "¿Cuánto tiempo demora el desarrollo?", a: "Entre 20 y 30 días, según el alcance acordado." },
      { q: "¿Con qué tecnología se desarrolla?", a: "Se utiliza Next.js y React, tecnologías actuales y ampliamente adoptadas, lo que facilita futuras ampliaciones." },
      { q: "¿Es posible ampliar el sistema más adelante?", a: "Sí. Cualquier función nueva se cotiza como un alcance adicional, bajo las mismas condiciones del proyecto original." },
    ],
    whatsappTexto: "Hola, leí la guía de precios y quiero cotizar un software a medida",
    servicio: { href: "/software-a-medida", label: "Ver el servicio de software a medida" },
  },
  {
    slug: "cuanto-cuesta-una-tienda-online-en-uruguay",
    titulo: "Cuánto cuesta una tienda online en Uruguay en 2026",
    metaTitle: "Cuánto cuesta una tienda online en Uruguay (2026) | DeployUY",
    descripcion:
      "Precio de una tienda online en Uruguay: $12.000 UYU de lanzamiento, en 10 a 12 días. Qué incluye, qué la encarece y qué preguntar al pedir presupuesto.",
    publicado: "2026-12-03",
    modificado: "2026-12-28",
    respuesta:
      "En DeployUY, el precio de lanzamiento de una tienda online es de $12.000 UYU más $1.000 por año, para los primeros 5 clientes, con 10 a 12 días de desarrollo. Después pasa a $18.000. Incluye catálogo, carrito, medios de pago y capacitación para cargar productos. Lo que exceda ese alcance se cotiza aparte.",
    secciones: [
      {
        h2: "Qué incluye una tienda online",
        bloques: [
          { tipo: "p", texto: "Una tienda online es una página web con la capacidad de vender: el cliente elige productos, los paga y vos recibís el pedido. En DeployUY el alcance es este:" },
          {
            tipo: "lista",
            items: [
              "Catálogo de productos y carrito de compra.",
              "Medios de pago como Mercado Pago o transferencia bancaria.",
              "Control de stock y de pedidos, con aviso cuando entra una venta.",
              "Envíos y couriers, y WhatsApp para consultas o pedidos.",
              "Todas las páginas necesarias para que el sitio funcione y Google lo lea bien.",
              "Capacitación para cargar y editar productos por tu cuenta.",
            ],
          },
        ],
      },
      {
        h2: "Cuánto cuesta: $12.000 UYU de lanzamiento",
        bloques: [
          { tipo: "p", texto: "El precio de lanzamiento para los primeros 5 clientes es de $12.000 UYU más $1.000 por año, con entrega en 10 a 12 días. Después pasa a $18.000. Lo que exceda este alcance se cotiza aparte." },
          {
            tipo: "niveles",
            items: [
              { nombre: "Tienda online", precio: "$12.000 UYU", plazo: "10 a 12 días", resumen: "Para vender online.", incluye: ["Tienda online completa", "Medios de pago", "Todas las páginas necesarias", "Capacitación para cargar productos"] },
            ],
          },
        ],
      },
      {
        h2: "Qué hace subir o bajar el precio",
        bloques: [
          { tipo: "p", texto: "Estos tres factores son los que más mueven el valor final:" },
          {
            tipo: "lista",
            items: [
              "Cantidad de productos: un catálogo chico se arma más rápido que uno grande con variantes de talle, color o precio.",
              "Medios de pago: sumar Mercado Pago, transferencia u otras opciones agrega configuración y pruebas.",
              "Envíos: no es lo mismo retirar en el local que calcular envíos con couriers a todo el país.",
            ],
          },
        ],
      },
      {
        h2: "A medida o sobre una plataforma",
        bloques: [
          { tipo: "p", texto: "La tienda puede desarrollarse a medida o sobre la plataforma que mejor convenga a cada caso. Si el negocio necesita reglas propias, por ejemplo precios por cliente, stock conectado a un sistema interno o pedidos que alimenten otros procesos, conviene evaluar un software a medida, que se cotiza aparte." },
        ],
      },
      {
        h2: "Qué preguntar al pedir un presupuesto",
        bloques: [
          { tipo: "p", texto: "Para comparar presupuestos de tienda online con criterio, conviene que todos respondan lo mismo:" },
          {
            tipo: "lista",
            items: [
              "Cuántos productos incluye y quién los carga al inicio.",
              "Qué medios de pago quedan funcionando el día de la entrega.",
              "Cómo se manejan los envíos y qué cuesta cada opción.",
              "Qué se paga aparte: dominio, hosting, mantenimiento o comisiones de la plataforma de pago.",
              "Cuántos días demora y qué cobertura hay después de la entrega.",
              "Si vas a poder cargar y editar productos sin depender de nadie.",
            ],
          },
        ],
      },
      {
        h2: "Cuánto tarda y cómo se paga",
        bloques: [
          { tipo: "p", texto: "Una tienda online demora entre 10 y 12 días desde que están las fotos, los precios y los accesos. El pago es un adelanto para arrancar y el resto contra entrega." },
          { tipo: "p", texto: "Después de la entrega hay 30 días de garantía: los errores que surjan se corrigen sin costo. Pasado ese plazo, los cambios o funciones nuevas se cotizan por separado." },
        ],
      },
      {
        h2: "Qué no garantiza el precio de una tienda",
        bloques: [
          { tipo: "p", texto: "La tienda se entrega con la optimización técnica necesaria para ser indexada, pero las ventas dependen además de los productos, los precios y de cómo se difunda. El posicionamiento en Google depende de la competencia y de la antigüedad del dominio, y se construye con el tiempo." },
        ],
      },
    ],
    faq: [
      { q: "¿Cuánto cuesta una tienda online en Uruguay?", a: "En DeployUY, el precio de lanzamiento para los primeros 5 clientes es de $12.000 UYU, más $1.000 por año; después pasa a $18.000." },
      { q: "¿Cuánto demora hacer una tienda online?", a: "Entre 10 y 12 días desde que están las fotos, los precios y los accesos." },
      { q: "¿Qué medios de pago se pueden usar?", a: "Mercado Pago y transferencia bancaria, entre otros, según lo que use cada negocio." },
      { q: "¿Voy a poder cargar mis productos?", a: "Sí. El nivel Amplio incluye capacitación para cargar y editar productos por tu cuenta." },
      { q: "¿Se hace a medida o con una plataforma?", a: "Puede desarrollarse a medida o sobre la plataforma que mejor convenga a cada caso." },
      { q: "¿Hay garantía?", a: "Sí. Después de la entrega hay 30 días de garantía: los errores se corrigen sin costo." },
    ],
    whatsappTexto: "Hola, leí la guía de precios y quiero cotizar una tienda online",
    servicio: { href: "/tiendas-online", label: "Ver el servicio de tiendas online" },
  },
];

export const getArticulo = (slug: string) => ARTICULOS.find((a) => a.slug === slug);

export const fechaLarga = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString("es-UY", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
