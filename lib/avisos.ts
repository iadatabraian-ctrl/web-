/* Avisos del sitio con fecha (una franja arriba de la página): promociones, cupos de fin de año, feriados.
   Para sumar uno: agregar un objeto a AVISOS con su texto y las fechas. Se muestra solo entre «desde» y «hasta»
   (hora de Uruguay, UTC-3 todo el año) y desaparece solo. Mientras no haya mensajes reales, la lista queda vacía:
   no se inventan cupos, plazos ni descuentos. Para publicarlo hay que desplegar el sitio. */

export type Aviso = {
  /** Identificador estable: si alguien cierra el aviso, no se le vuelve a mostrar ese mismo. */
  id: string;
  texto: string;
  enlace?: { texto: string; href: string };
  /** Primer día en que se muestra, «AAAA-MM-DD» (desde las 00:00). */
  desde: string;
  /** Último día en que se muestra, «AAAA-MM-DD» (hasta las 23:59). */
  hasta: string;
};

export const AVISOS: Aviso[] = [];

const ZONA = "-03:00";

/** El primer aviso vigente en ese momento, o null. */
export function avisoActivo(ahora: Date, lista: Aviso[] = AVISOS): Aviso | null {
  const t = ahora.getTime();
  return (
    lista.find((a) => {
      const ini = Date.parse(`${a.desde}T00:00:00${ZONA}`);
      const fin = Date.parse(`${a.hasta}T23:59:59${ZONA}`);
      return Number.isFinite(ini) && Number.isFinite(fin) && t >= ini && t <= fin;
    }) ?? null
  );
}
