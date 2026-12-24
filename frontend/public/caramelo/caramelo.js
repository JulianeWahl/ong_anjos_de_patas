/*
 * <caramelo-mascote>: mascote da ONG Anjos de Patas que acompanha o cursor com a cabeça.
 *
 * Uso:  <caramelo-mascote pasta="/caramelo/frames" area="#hero"></caramelo-mascote>
 *   pasta  URL da pasta com os quadros 000.webp ... 116.webp
 *   area   seletor CSS da seção onde o cursor vira ossinho (opcional)
 * O tamanho é definido por CSS no próprio elemento (width ou height); a proporção é 18:25.
 */
(() => {
  if (typeof window === "undefined" || customElements.get("caramelo-mascote")) return;

  const TOTAL = 117;       // quadros, do perfil esquerdo (0) ao direito (116)
  const CENTRO = 59;       // quadro em que ele olha para a frente
  const VELOCIDADE = 6;    // menor = mais calmo, maior = mais rápido
  const FRENTE = 0.12;     // faixa central em que ele olha para o visitante
  const OSSO =
    '<svg viewBox="0 0 116 60" width="58" aria-hidden="true"><path d="M30 20C32 6 14 0 9 12C-2 16 0 28 9 30C0 32-2 44 9 48C14 60 32 54 30 40H86C84 54 102 60 107 48C118 44 116 32 107 30C116 28 118 16 107 12C102 0 84 6 86 20Z" fill="#fffaf0" stroke="#5b3a1e" stroke-width="3" stroke-linejoin="round"/></svg>';
  const CLICAVEL = "a,button,input,select,textarea,label,[role=button]";
  const limitar = (v, a, b) => Math.max(a, Math.min(b, v));

  class CarameloMascote extends HTMLElement {
    connectedCallback() {
      if (!this.shadowRoot) {
        this.attachShadow({ mode: "open" }).innerHTML =
          "<style>:host{display:block;aspect-ratio:18/25;pointer-events:none}canvas{display:block;width:100%;height:100%}</style>" +
          '<canvas width="576" height="800" role="img" aria-label="Cachorro caramelo com a bandana da ONG Anjos de Patas"></canvas>';
      }
      this.ctx = this.shadowRoot.querySelector("canvas").getContext("2d");
      this.imgs = this.imgs || new Array(TOTAL);
      this.alvo = this.atual = CENTRO;
      this.vel = 0;
      this.desenhado = -1;
      this.raf = 0;
      this.fim = new AbortController();
      const opcoes = { signal: this.fim.signal, passive: true };
      addEventListener("pointermove", (e) => this.mover(e), opcoes);
      addEventListener("pointerdown", (e) => this.mover(e), opcoes);
      document.documentElement.addEventListener("pointerleave", () => this.sair(), opcoes);
      this.prepararOsso();
      this.carregar();
    }

    disconnectedCallback() {
      this.fim.abort();
      cancelAnimationFrame(this.raf);
      this.osso?.remove();
      this.estilo?.remove();
    }

    // Primeiro o quadro de frente; os outros só depois que a página carregou.
    async carregar() {
      const sinal = this.fim.signal;
      const pasta = (this.getAttribute("pasta") || "/caramelo/frames").replace(/\/$/, "");
      const um = async (n) => {
        if (this.imgs[n] || sinal.aborted) return;
        const img = new Image();
        img.src = `${pasta}/${String(n).padStart(3, "0")}.webp`;
        try {
          await img.decode();
          this.imgs[n] = img;
        } catch {
          console.warn("[caramelo] quadro não carregado:", img.src);
        }
      };
      await um(CENTRO);
      this.desenhar();
      if (document.readyState !== "complete") {
        await new Promise((ok) => addEventListener("load", ok, { once: true }));
      }
      // De 8 em 8, depois 4, 2 e 1: o movimento já funciona antes de terminar.
      const ordem = [];
      for (const passo of [8, 4, 2, 1]) {
        for (let n = 0; n < TOTAL; n += passo) if (!ordem.includes(n)) ordem.push(n);
      }
      const fila = async () => {
        while (ordem.length && !sinal.aborted) await um(ordem.shift());
      };
      await Promise.all(Array.from({ length: 6 }, fila));
      this.desenhar();
    }

    desenhar() {
      const pedido = limitar(Math.round(this.atual), 0, TOTAL - 1);
      let n = -1;
      for (let d = 0; d < TOTAL && n < 0; d++) {
        if (this.imgs[pedido - d]) n = pedido - d;
        else if (this.imgs[pedido + d]) n = pedido + d;
      }
      if (n < 0 || n === this.desenhado) return;
      this.ctx.clearRect(0, 0, 576, 800);
      this.ctx.drawImage(this.imgs[n], 0, 0, 576, 800);
      this.desenhado = n;
    }

    ir(quadro) {
      if (!Number.isFinite(quadro)) return;
      this.alvo = quadro;
      if (this.raf) return;
      let antes = performance.now();
      const passo = (t) => {
        const dt = limitar((t - antes) / 1000, 0, 0.05);
        antes = t;
        // Mola sem balanço: acelera e freia suavemente.
        const d = this.atual - this.alvo;
        const k = (this.vel + VELOCIDADE * d) * dt;
        const q = Math.exp(-VELOCIDADE * dt);
        this.atual = this.alvo + (d + k) * q;
        this.vel = (this.vel - VELOCIDADE * k) * q;
        const parou = Math.abs(this.alvo - this.atual) < 0.05 && Math.abs(this.vel) < 0.5;
        if (parou) {
          this.atual = this.alvo;
          this.vel = 0;
        }
        this.desenhar();
        this.raf = parou ? 0 : requestAnimationFrame(passo);
      };
      this.raf = requestAnimationFrame(passo);
    }

    mover(e) {
      const r = this.getBoundingClientRect();
      if (!r.width) return;
      const meio = r.left + r.width / 2;
      const dx = e.clientX - meio;
      // Cada lado usa o espaço que tem: funciona mesmo com ele encostado no canto.
      const espaco = dx < 0 ? meio : document.documentElement.clientWidth - meio;
      let d = limitar(dx / limitar(espaco * 0.85, r.width * 0.45, 620), -1, 1);
      d = (Math.sign(d) * Math.max(0, Math.abs(d) - FRENTE)) / (1 - FRENTE);
      this.ir(CENTRO + d * (d < 0 ? CENTRO : TOTAL - 1 - CENTRO));
      this.moverOsso(e);
    }

    sair() {
      this.ir(CENTRO);
      if (this.osso) this.osso.style.opacity = 0;
    }

    prepararOsso() {
      const seletor = this.getAttribute("area");
      if (!seletor || !matchMedia("(hover:hover) and (pointer:fine)").matches) return;
      this.estilo = document.createElement("style");
      this.estilo.textContent = `:is(${seletor}),:is(${seletor}) :not(:is(${CLICAVEL}),:is(${CLICAVEL}) *){cursor:none}`;
      document.head.append(this.estilo);
      this.osso = document.createElement("div");
      this.osso.innerHTML = OSSO;
      this.osso.style.cssText =
        "position:fixed;left:0;top:0;margin:-15px 0 0 -29px;z-index:9999;pointer-events:none;opacity:0;transition:opacity .15s;filter:drop-shadow(0 3px 3px #7a3d0055)";
      document.body.append(this.osso);
      this.giro = 0;
    }

    moverOsso(e) {
      if (!this.osso) return;
      const el = e.target instanceof Element ? e.target : null;
      const mostrar = el && el.closest(this.getAttribute("area")) && !el.closest(CLICAVEL);
      this.giro += (limitar((e.clientX - (this.ultimoX ?? e.clientX)) * 2, -30, 30) - this.giro) * 0.2;
      this.ultimoX = e.clientX;
      this.osso.style.transform = `translate(${e.clientX}px,${e.clientY}px) rotate(${this.giro - 20}deg)`;
      this.osso.style.opacity = mostrar ? 1 : 0;
    }
  }

  customElements.define("caramelo-mascote", CarameloMascote);
})();
