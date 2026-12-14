import type { Estilo, Paleta, Parte } from "@/lib/demo-tienda";

/* Ilustración plana de remera y bermuda, pintada con la paleta elegida (sin fotos ni marcas de terceros).
   Sin degradados con id para que varias en la misma página no se pisen. */
const VISTA: Record<Parte, string> = {
  conjunto: "0 0 200 250",
  remera: "12 2 176 160",
  bermuda: "32 148 136 102",
};

export function Prenda({
  parte,
  estilo,
  paleta,
  className,
}: {
  parte: Parte;
  estilo: Estilo;
  paleta: Paleta;
  className?: string;
}) {
  const { remera, bermuda, detalle } = paleta;
  const conRemera = parte !== "bermuda";
  const conBermuda = parte !== "remera";
  const polo = estilo === "polo";
  const deportivo = estilo === "deportivo";
  const estampado = estilo === "estampado";

  return (
    <svg viewBox={VISTA[parte]} className={className} role="img" aria-label={`${parte} ${paleta.nombre}`} preserveAspectRatio="xMidYMid meet">
      <ellipse cx="100" cy="244" rx="52" ry="4" fill="#000" opacity="0.08" />

      {conRemera && (
        <g>
          <path d="M64 20 L90 11 Q100 27 110 11 L136 20 L178 46 L160 76 L141 64 L141 150 L59 150 L59 64 L40 76 L22 46 Z" fill={remera} />
          {/* volumen: lado derecho apenas más oscuro, costuras suaves */}
          <path d="M100 25 L110 11 L136 20 L178 46 L160 76 L141 64 L141 150 L100 150 Z" fill="#000" opacity="0.06" />
          <path d="M59 64 L64 20 M141 64 L136 20" stroke="#000" strokeOpacity="0.09" strokeWidth="1.2" fill="none" />
          <path d="M59 142 L141 142" stroke="#000" strokeOpacity="0.1" strokeWidth="1.2" />
          {deportivo && (
            <>
              <path d="M59 64 L64 64 L64 150 L59 150 Z" fill={detalle} />
              <path d="M136 64 L141 64 L141 150 L136 150 Z" fill={detalle} />
            </>
          )}
          {polo ? (
            <>
              <path d="M90 11 L81 24 L98 33 L100 27 Z" fill={detalle} />
              <path d="M110 11 L119 24 L102 33 L100 27 Z" fill={detalle} />
              <rect x="97.5" y="27" width="5" height="34" rx="1" fill={detalle} opacity="0.85" />
              <circle cx="100" cy="38" r="1.4" fill={remera} />
              <circle cx="100" cy="48" r="1.4" fill={remera} />
            </>
          ) : (
            <path d="M90 11 Q100 27 110 11" fill="none" stroke={detalle} strokeOpacity="0.55" strokeWidth="3.2" strokeLinecap="round" />
          )}
          {estampado && (
            <g>
              <circle cx="100" cy="98" r="24" fill="none" stroke={detalle} strokeWidth="2.6" />
              <path d="M82 112 L97 82 L112 112 Z" fill={detalle} />
              <path d="M98 112 L110 92 L122 112 Z" fill={detalle} opacity="0.7" />
              <circle cx="113" cy="84" r="4.5" fill={detalle} />
            </g>
          )}
        </g>
      )}

      {conBermuda && (
        <g>
          <path d="M62 158 L138 158 L146 238 L106 238 L100 192 L94 238 L54 238 Z" fill={bermuda} />
          <path d="M100 160 L138 158 L146 238 L106 238 L100 192 Z" fill="#000" opacity="0.06" />
          <rect x="62" y="158" width="76" height="9" fill="#000" opacity="0.12" />
          <path d="M95 167 Q91 180 89 190 M105 167 Q109 180 111 190" stroke={detalle} strokeOpacity="0.85" strokeWidth="1.6" fill="none" strokeLinecap="round" />
          <path d="M54 230 L94 230 M106 230 L146 230" stroke="#000" strokeOpacity="0.1" strokeWidth="1.2" />
          {deportivo && (
            <>
              <polygon points="63.8,160 66.8,160 59,238 56,238" fill={detalle} />
              <polygon points="133.2,160 136.2,160 144,238 141,238" fill={detalle} />
            </>
          )}
        </g>
      )}
    </svg>
  );
}
