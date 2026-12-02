/* Logotipo de Deploy (identidad nueva): la D de cinta con el paralelogramo naranja (vectorial) + "DeployUY" en Saira
   itálica, con "UY" en naranja. `dark` es la versión para fondos claros. Los grises de la cinta se aclaran
   o se oscurecen según el fondo para que no se pierdan. */
const GRISES = {
  claro: { a: ["#3a3a3a", "#262626", "#7a7a7a"], b: ["#3a3a3a", "#1c1c1c", "#3c3c3c"] },
  oscuro: { a: ["#2a2a2a", "#161616", "#5c5c5c"], b: ["#262626", "#0f0f0f", "#2a2a2a"] },
} as const;

export function LogoMark({ dark = false, className = "" }: { dark?: boolean; className?: string }) {
  const v = dark ? "o" : "c";
  const g = dark ? GRISES.oscuro : GRISES.claro;
  return (
    <svg viewBox="0 0 888 448" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id={`lm1${v}`} x1="0" y1="1" x2="1" y2="0"><stop offset="0" stopColor="#FF5C1A" /><stop offset="1" stopColor="#FF8A00" /></linearGradient>
        <linearGradient id={`lm2${v}`} x1="0.2" y1="0.9" x2="0.9" y2="0.1"><stop offset="0" stopColor="#FF5C1A" /><stop offset="1" stopColor="#A81800" /></linearGradient>
        <linearGradient id={`lm3${v}`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor={g.a[0]} /><stop offset="0.5" stopColor={g.a[1]} /><stop offset="1" stopColor={g.a[2]} /></linearGradient>
        <linearGradient id={`lm4${v}`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor={g.b[0]} /><stop offset="0.4" stopColor={g.b[1]} /><stop offset="1" stopColor={g.b[2]} /></linearGradient>
        <linearGradient id={`lm5${v}`} x1="0.3" y1="0" x2="0.6" y2="1"><stop offset="0" stopColor="#7A1400" /><stop offset="0.55" stopColor="#C92B00" /><stop offset="1" stopColor="#FF6A1F" /></linearGradient>
      </defs>
      <path d="M247 11H680C800 11 878 100 878 220C878 235 876 248 873 258C840 175 740 112 620 110H335Q325 110 322 105Z" fill={`url(#lm3${v})`} />
      <path d="M620 110C740 112 840 175 873 258C850 305 740 329 612 329C690 300 720 260 720 215C720 160 680 112 620 110Z" fill={`url(#lm5${v})`} />
      <path d="M400 329H612C740 329 850 305 873 258C860 370 780 437 665 437H285L388 331Q394 329 400 329Z" fill={`url(#lm4${v})`} />
      <path d="M10 438L274 148H503L222 438Z" fill={`url(#lm1${v})`} />
      <path d="M503 148C420 190 290 235 180 325C120 370 80 405 25 438H222Z" fill={`url(#lm2${v})`} />
    </svg>
  );
}

export function Logo({ className = "", dark = false, soloTexto = false, uyOscuro = false }: { className?: string; dark?: boolean; soloTexto?: boolean; uyOscuro?: boolean }) {
  return (
    <span className={`flex items-center gap-2 ${className}`}>
      {!soloTexto && <LogoMark dark={dark} className="h-[22px] w-auto sm:h-[26px]" />}
      <span className={`logo-w inline-block font-impact text-[18px] font-extrabold italic leading-[1] tracking-[0.005em] [font-stretch:118%] sm:text-[21px] ${dark ? "text-[#0a0a0a]" : "text-white"}`}>
        Deploy<span className={uyOscuro ? "text-[#0a0a0a]" : "text-brand-accent"}>UY</span>
      </span>
    </span>
  );
}
