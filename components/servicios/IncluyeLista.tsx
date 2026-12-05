import { Plus } from "lucide-react";

/* Qué incluye como lista desplegable. Cada ítem muestra su número y su título; al tocarlo se abre la
   descripción y las etiquetas "Se conecta con". Usa <details> nativo: sin JS, accesible por teclado y el
   texto cerrado sigue en el HTML. El atributo name hace que al abrir uno se cierre el anterior.
   El primero arranca abierto para que se vea de entrada qué hay adentro. */

const COLORS = [
  "bg-brand-accent text-[#0a0a0a]",
  "bg-[#0a0a0a] text-brand-accent",
];

export function IncluyeLista({ items, grupo }: { items: { t: string; d: string; con?: string[] }[]; grupo: string }) {
  return (
    <section className="bg-brand-cream px-5 py-14 text-brand-ink-on-cream sm:px-8 sm:py-28 lg:px-[6vw]">
      <div className="mx-auto max-w-4xl">
        <h2 className="origin-bottom-left -skew-x-[5deg] font-impact text-[clamp(2.1rem,9vw,3.6rem)] font-black uppercase not-italic leading-[0.92] tracking-[-0.01em] [font-stretch:80%]">
          Qué incluye
        </h2>
        <p className="mt-3 font-body text-sm text-brand-ink-on-cream-soft sm:text-base">Tocá cada punto para ver el detalle.</p>

        <div className="mt-8 border-t border-brand-ink-on-cream/15 sm:mt-12">
          {items.map((it, i) => (
            <details key={it.t} name={grupo} open={i === 0} className="group border-b border-brand-ink-on-cream/15">
              <summary className="flex cursor-pointer list-none items-center gap-4 py-4 outline-none marker:hidden focus-visible:ring-2 focus-visible:ring-brand-accent sm:gap-6 sm:py-6 [&::-webkit-details-marker]:hidden">
                <span aria-hidden="true" className={`flex size-12 shrink-0 items-center justify-center rounded-2xl font-impact text-2xl font-black not-italic leading-none [font-stretch:80%] sm:size-16 sm:text-4xl ${COLORS[i % 2]}`}>
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3 className="flex-1 text-balance font-impact text-[1.35rem] font-black uppercase not-italic leading-[1] tracking-[-0.01em] [font-stretch:80%] sm:text-[2.1rem]">
                  {it.t}
                </h3>
                <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-full border border-brand-ink-on-cream/30 transition-[transform,background-color,color] duration-300 group-open:rotate-45 group-open:border-transparent group-open:bg-brand-ink-on-cream group-open:text-brand-cream">
                  <Plus className="size-5" strokeWidth={2.25} />
                </span>
              </summary>
              <div className="pb-6 pl-16 pr-2 sm:pb-8 sm:pl-[5.5rem] sm:pr-14 motion-safe:group-open:animate-[incluye-abre_0.3s_ease-out]">
                <p className="max-w-xl font-body text-sm leading-relaxed text-brand-ink-on-cream-soft sm:text-lg">{it.d}</p>
                {it.con && (
                  <div className="mt-4 max-w-xl sm:mt-6">
                    <p className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-brand-ink-on-cream-soft sm:text-xs">Se conecta con</p>
                    <ul className="mt-2 flex flex-wrap gap-1.5 sm:gap-2">
                      {it.con.map((c) => (
                        <li key={c} className="rounded-full border border-brand-ink-on-cream/25 px-3 py-1 font-body text-xs font-medium text-brand-ink-on-cream sm:text-sm">
                          {c}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
