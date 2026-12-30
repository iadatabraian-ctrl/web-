/* Portada de Casa Nácar: un dije en video que baja, toca el agua y vuelve a subir, sin corte. El título se enciende cuando toca.
   La portada funciona sin este archivo (queda la primera imagen); acá solo se reproduce mientras se ve. */
(() => {
  const hero = document.querySelector(".hero.brillo"), film = hero?.querySelector(".giro"); if (!film) return;
  const TOCA = 0.95, encender = () => hero.classList.add("luce"); hero.dataset.listo = "";
  if (matchMedia("(prefers-reduced-motion:reduce)").matches) return encender();
  const mirar = () => { if (film.currentTime >= TOCA) encender(); else if (!hero.classList.contains("luce")) requestAnimationFrame(mirar); };
  film.addEventListener("playing", mirar, { once: true });
  setTimeout(encender, 2600); // si el teléfono no deja reproducir o la conexión es lenta, el título no espera
  new IntersectionObserver(([e]) => { hero.classList.toggle("lejos", !e.isIntersecting); if (e.isIntersecting) film.play().catch(() => {}); else film.pause(); }, { threshold: 0.1 }).observe(hero);
})();
