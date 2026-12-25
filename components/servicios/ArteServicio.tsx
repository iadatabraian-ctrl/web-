import Image from "next/image";
import { ShoppingBag } from "lucide-react";

/* Imagen de cada servicio. Llena su contenedor, que debe ser relativo y con alto definido.
   Las de tiendas y páginas web se dibujan con HTML y CSS (medidas en cqw, escalan solas); las demás son renders. */

export type Arte = "tienda" | "web" | "software" | "automatizacion" | "agentes";

const IMAGENES: Record<Exclude<Arte, "tienda" | "web">, string> = {
  software: "/img/servicios/card-software-2.webp",
  automatizacion: "/img/servicios/card-automatizacion.webp",
  agentes: "/img/servicios/card-agentes.webp",
};

const DESCRIPCION: Record<Arte, string> = {
  tienda: "Ilustración de una tienda online en un celular, con productos de ejemplo",
  web: "Ilustración de páginas web",
  software: "Ilustración de software a medida",
  automatizacion: "Ilustración de automatizaciones",
  agentes: "Ilustración de agentes de IA",
};

export function ArteServicio({ tipo }: { tipo: Arte }) {
  if (tipo !== "tienda" && tipo !== "web") return <Image src={IMAGENES[tipo]} alt={DESCRIPCION[tipo]} fill sizes="(min-width: 1024px) 40vw, 90vw" className="object-cover" />;
  return (
    <div role="img" aria-label={DESCRIPCION[tipo]} className="@container absolute inset-0 overflow-hidden font-body">
      <div aria-hidden="true" className="absolute inset-0">
        {tipo === "tienda" ? <Tienda /> : <Web />}
      </div>
    </div>
  );
}

const GROT = "[font-family:var(--font-grot),sans-serif] font-black italic tracking-[-0.05em]";

const PRENDAS = [
  ["remera", "Remera lisa", "$ 1.290"],
  ["vestido", "Vestido midi", "$ 2.890"],
  ["camisa", "Camisa negra", "$ 1.990"],
  ["conjunto", "Conjunto", "$ 3.190"],
];

/** Tienda de muestra, sin marca. Las fotos son de Pexels (licencia libre). */
function Tienda() {
  return (
    <div className="absolute inset-0 bg-[linear-gradient(150deg,#ff8a3a,#ff5c1a_60%,#e14a10)]">
      <span className={`absolute inset-x-0 top-[4cqw] text-center text-[27cqw] leading-none text-white ${GROT}`}>TIENDA</span>
      <div className="arte-flota absolute left-1/2 top-[23cqw] w-[62cqw] -translate-x-1/2 rotate-[-5deg] rounded-[7cqw] border-[1.5cqw] border-[#0a0a0a] bg-white p-[3.5cqw] pt-[4cqw] text-[#0a0a0a] shadow-[0_6cqw_12cqw_-4cqw_rgba(90,26,0,0.8)]">
        <div className="flex items-center justify-between px-[0.5cqw]">
          <span className={`text-[5cqw] [word-spacing:0.15em] ${GROT}`}>TU MARCA</span>
          <span className="relative">
            <ShoppingBag className="size-[5cqw]" strokeWidth={2} />
            <i className="absolute -right-[1.2cqw] -top-[1.2cqw] flex size-[3.4cqw] items-center justify-center rounded-full bg-brand-accent text-[2.2cqw] font-bold not-italic">1</i>
          </span>
        </div>
        <div className="mt-[3cqw] grid grid-cols-2 gap-[2.4cqw]">
          {PRENDAS.map(([n, t, p]) => (
            <div key={n}>
              <Image src={`/img/tienda/${n}.webp`} alt="" width={630} height={710} sizes="(min-width: 1024px) 9rem, 24vw" className="h-auto w-full rounded-[2cqw]" />
              <p className="mt-[1cqw] truncate text-[2.7cqw]">{t}</p>
              <p className="text-[3cqw] font-bold">{p}</p>
            </div>
          ))}
        </div>
        <p className="mt-[3cqw] rounded-full bg-brand-accent py-[2.4cqw] text-center text-[3.2cqw] font-bold">Finalizar compra</p>
      </div>
    </div>
  );
}

function Web() {
  return (
    <div className="absolute inset-0 bg-white">
      <div className="absolute left-[7cqw] top-1/2 w-[98cqw] -translate-y-[54%] rotate-[-3deg] overflow-hidden rounded-[2.6cqw] bg-brand-accent text-white shadow-[0_6cqw_14cqw_-4cqw_rgba(26,23,18,0.45)]">
        <div className="flex h-[6cqw] items-center gap-[1.2cqw] bg-[#0a0a0a] px-[2.4cqw]">
          <i className="size-[1.5cqw] rounded-full bg-white/30" />
          <i className="size-[1.5cqw] rounded-full bg-white/30" />
          <span className="ml-[2cqw] rounded-full bg-white/15 px-[3cqw] py-[0.5cqw] text-[2.2cqw] text-white/80">tunegocio.com.uy</span>
        </div>
        <div className="relative h-[60cqw] overflow-hidden">
          <span className={`absolute left-[4cqw] top-[5cqw] text-[25cqw] leading-[0.82] text-white ${GROT}`}>TU<br />MARCA</span>
          <Image src="/img/hero/hero-recorte.webp" alt="" width={865} height={1128} sizes="(min-width: 1024px) 24rem, 55vw" className="arte-flota absolute -bottom-[8cqw] left-[38cqw] h-auto w-[48cqw]" />
        </div>
      </div>
      <div className="arte-flota-2 absolute bottom-[5cqw] left-[7cqw] h-[50cqw] w-[25cqw] rotate-[5deg] overflow-hidden rounded-[4cqw] border-[1cqw] border-[#0a0a0a] bg-white text-[#0a0a0a] shadow-[0_5cqw_10cqw_-3cqw_rgba(26,23,18,0.6)]">
        <span className={`absolute left-[2cqw] top-[3.5cqw] text-[7.4cqw] leading-[0.85] text-brand-accent ${GROT}`}>TU<br />MARCA</span>
        <Image src="/img/hero/hero-recorte.webp" alt="" width={865} height={1128} sizes="10rem" className="absolute left-[1cqw] top-[12cqw] h-auto w-[25cqw]" />
        <span className="absolute inset-x-[2cqw] bottom-[2cqw] rounded-full bg-brand-accent py-[1.6cqw] text-center text-[2.5cqw] font-bold text-[#0a0a0a]">Escribinos</span>
      </div>
    </div>
  );
}
