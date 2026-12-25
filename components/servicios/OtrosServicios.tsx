"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { ArteServicio, type Arte } from "@/components/servicios/ArteServicio";

/* Otros servicios: nombres gigantes de ancho completo, sin cajas. En laptop, al apoyar el mouse el
   nombre se enciende en naranja y aparece la ilustración del servicio a la derecha. En celular no se
   muestra, porque no hay hover. */

const NOMBRE: Record<string, string> = {
  "tiendas-online": "Tiendas online",
  "software-a-medida": "Software a medida",
  "paginas-web": "Páginas web",
  automatizacion: "Automatización",
  "agentes-whatsapp": "Agentes de IA",
};

const DESC: Record<string, string> = {
  "tiendas-online": "Catálogo, talles, pagos y un panel para gestionar pedidos, productos y stock.",
  "software-a-medida": "Sistemas, paneles y herramientas internas hechas a la medida de tu operación.",
  "paginas-web": "Sitios diseñados desde cero, rápidos y pensados para el celular.",
  automatizacion: "Conectamos las herramientas que ya usás para dejar de copiar y pegar a mano.",
  "agentes-whatsapp": "Agentes que atienden WhatsApp e Instagram y pasan el caso a una persona cuando hace falta.",
};

export function OtrosServicios({ items }: { items: { slug: string; nombre: string; arte: Arte }[] }) {
  return (
    <ul className="mt-8 sm:mt-12">
      {items.map((o) => (
        <li key={o.slug} className="border-t border-[#0a0a0a]/15 last:border-b">
          <Link href={`/${o.slug}`} className="group relative block overflow-hidden py-7 sm:py-12">
            <span className="absolute inset-y-0 right-24 w-[30rem] overflow-hidden rounded-[1.2rem] opacity-0 transition-opacity duration-300 group-hover:opacity-100 max-lg:hidden">
              <ArteServicio tipo={o.arte} />
            </span>
            <span className="relative flex items-center justify-between gap-4 px-1 sm:px-2">
              <span className="min-w-0">
                <span className="block origin-bottom-left -skew-x-[5deg] font-impact text-[2.6rem] font-black uppercase not-italic leading-[0.95] tracking-[-0.005em] text-[#0a0a0a] transition-colors duration-200 [font-stretch:80%] group-hover:text-brand-accent sm:text-[5rem] lg:text-[6.5rem]">
                  {NOMBRE[o.slug] ?? o.nombre}
                </span>
                <span className="mt-2 block max-w-md font-body text-[13px] leading-snug text-brand-ink-on-cream-soft sm:mt-3 sm:text-base">
                  {DESC[o.slug]}
                </span>
              </span>
              <ArrowUpRight aria-hidden="true" className="h-8 w-8 shrink-0 text-[#0a0a0a] transition-[transform,color] duration-300 group-hover:rotate-45 group-hover:text-brand-accent sm:h-14 sm:w-14" strokeWidth={1.5} />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
