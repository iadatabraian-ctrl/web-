"use client";

import { useState, useSyncExternalStore } from "react";
import { ArrowRight, Check } from "lucide-react";

const inputClass =
  "w-full rounded-xl border border-brand-ink-on-cream/20 bg-white px-4 py-2.5 font-body text-sm sm:py-3 text-brand-ink-on-cream placeholder:text-brand-ink-on-cream-soft/70 outline-none transition-colors focus:border-brand-accent";

export function ContactForm() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  // FormSubmit vuelve a «/?enviado=1#hablemos»: se confirma el envío en lugar de mostrar el formulario vacío.
  const enviado = useSyncExternalStore(
    () => () => {},
    () => new URLSearchParams(location.search).get("enviado") === "1",
    () => false,
  );

  if (enviado)
    return (
      <div role="status" className="py-10 text-center">
        <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-brand-accent text-[#0a0a0a]"><Check className="size-7" strokeWidth={3} /></span>
        <p className="mt-5 font-body text-2xl font-extrabold tracking-[-0.03em]">Recibimos tu consulta</p>
        <p className="mt-2 font-body text-sm text-brand-ink-on-cream-soft">Braian te responde al contacto que dejaste.</p>
      </div>
    );

  return (
    <form
      action="https://formsubmit.co/deploy.uy@gmail.com"
      method="POST"
      onSubmit={() => setIsSubmitting(true)}
      className="mx-auto flex max-w-md flex-col gap-3 text-left sm:gap-4"
    >
      <input type="hidden" name="_subject" value="Nueva consulta — DeployUY" />
      <input type="hidden" name="_template" value="table" />
      <input type="hidden" name="_captcha" value="false" />
      <input type="hidden" name="_next" value="https://deployuy.com/?enviado=1#hablemos" />

      <div>
        <label htmlFor="nombre" className="sr-only">
          Nombre
        </label>
        <input
          id="nombre"
          name="nombre"
          type="text"
          required
          placeholder="Nombre"
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="contacto" className="sr-only">
          WhatsApp o email
        </label>
        <input
          id="contacto"
          name="contacto"
          type="text"
          required
          placeholder="WhatsApp o email"
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="rubro" className="sr-only">
          Rubro o tipo de negocio
        </label>
        <input
          id="rubro"
          name="rubro"
          type="text"
          required
          placeholder="Rubro o tipo de negocio"
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="proyecto" className="sr-only">
          Tipo de proyecto
        </label>
        <select id="proyecto" name="proyecto" required defaultValue="" className={inputClass}>
          <option value="" disabled>
            Tipo de proyecto
          </option>
          <option>Página web</option>
          <option>Tienda online</option>
          <option>Sistema o software a medida</option>
          <option>Agente de WhatsApp / automatización</option>
          <option>Otro</option>
        </select>
      </div>

      <div>
        <label htmlFor="presupuesto" className="sr-only">
          Presupuesto aproximado
        </label>
        <select id="presupuesto" name="presupuesto" defaultValue="" className={inputClass}>
          <option value="" disabled>
            Presupuesto aproximado (opcional)
          </option>
          <option>Menos de USD 300</option>
          <option>USD 300 a 800</option>
          <option>USD 800 a 2.000</option>
          <option>Más de USD 2.000</option>
          <option>Todavía no lo sé</option>
        </select>
      </div>

      <div>
        <label htmlFor="mensaje" className="sr-only">
          Contanos qué necesita tu negocio
        </label>
        <textarea
          id="mensaje"
          name="mensaje"
          required
          rows={3}
          placeholder="Contanos qué necesita tu negocio"
          className={`${inputClass} resize-none`}
        />
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className="mt-1 inline-flex items-center justify-center gap-2 rounded-full bg-brand-accent px-8 py-3.5 sm:mt-2 sm:py-4 font-body text-sm font-bold uppercase tracking-wide text-brand-black transition-[opacity,transform] duration-200 hover:opacity-90 active:scale-[0.98] disabled:opacity-60"
      >
        {isSubmitting ? "Enviando..." : "Enviar"}
        {!isSubmitting && <ArrowRight className="h-4 w-4" strokeWidth={2.5} />}
      </button>
    </form>
  );
}
