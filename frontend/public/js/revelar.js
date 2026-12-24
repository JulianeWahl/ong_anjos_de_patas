// Anima elementos com [data-revelar] quando aparecem na tela DURANTE o scroll.
// Os elementos ficam sempre visíveis; a classe "revelado" só dispara uma animação de destaque.
// Nada acontece no carregamento da página: o observador só começa depois do primeiro scroll.

const elementos = document.querySelectorAll("[data-revelar]");

function comecarAObservar() {
  if (!("IntersectionObserver" in window)) return; // sem suporte: ficam parados (e visíveis)

  const observador = new IntersectionObserver(
    (entradas) => {
      entradas.forEach((entrada) => {
        if (!entrada.isIntersecting) return;
        entrada.target.classList.add("revelado");
        observador.unobserve(entrada.target); // anima só uma vez
      });
    },
    // Dispara com metade do elemento visível, ignorando os 10% de baixo da janela
    { threshold: 0.5, rootMargin: "0px 0px -10% 0px" }
  );

  elementos.forEach((el) => observador.observe(el));
}

if (elementos.length > 0) {
  window.addEventListener("scroll", comecarAObservar, { once: true, passive: true });
}
