/* Logotipo de Deploy (oficial): la D de cinta blanca plegada + "DeployUY" en Saira itálica, con "UY" en naranja.
   `dark` es la versión para fondos claros (la misma D en negro). */
export function LogoMark({ dark = false, className = "" }: { dark?: boolean; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={dark ? "/img/logo-d-oscuro.webp" : "/img/logo-d-blanco.webp"} alt="" aria-hidden="true" width={432} height={205} className={className} />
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
