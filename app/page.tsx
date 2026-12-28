import { Inter_Tight } from "next/font/google";
import { Nav } from "@/components/Nav";
import { Splash } from "@/components/Splash";
import { SmoothScroll } from "@/components/SmoothScroll";
import { SeccionesIndice } from "@/components/SeccionesIndice";
import { Hero } from "@/components/Hero";
import { Servicios } from "@/components/Servicios";
import { Proceso } from "@/components/Proceso";
import { Nosotros } from "@/components/Nosotros";
import { Faq } from "@/components/Faq";
import { CtaFooter } from "@/components/CtaFooter";

// La misma letra del layout: acá se precarga porque la usa la portada.
const grot = Inter_Tight({ variable: "--font-grot", weight: ["700", "900"], style: ["normal", "italic"], subsets: ["latin"] });

export default function Home() {
  return (
    <>
      <Splash />
      <SmoothScroll />
      <SeccionesIndice />
      <Nav naranja />
      <div className={`${grot.variable} home-suave relative`}>
        <main>
          <Hero />
          <Servicios />
          <Proceso />
          <Nosotros />
          <Faq />
        </main>
        <CtaFooter />
      </div>
    </>
  );
}
