// Dropdown personalizado (usado nos filtros).
// Estrutura esperada no HTML: veja frontend/views/partials/dropdown.ejs
// O valor escolhido vai para um <input type="hidden">, então funciona dentro de <form>.

document.querySelectorAll("[data-dropdown]").forEach((dropdown) => {
  const botao = dropdown.querySelector("[data-dropdown-botao]");
  const texto = dropdown.querySelector("[data-dropdown-valor]");
  const input = dropdown.querySelector("input[type=hidden]");
  const opcoes = [...dropdown.querySelectorAll("[role=option]")];

  const abrir = () => {
    fecharTodos(dropdown);
    dropdown.dataset.aberto = "";
    botao.setAttribute("aria-expanded", "true");
    (opcoes.find((o) => o.getAttribute("aria-selected") === "true") ?? opcoes[0]).focus();
  };

  const fechar = () => {
    delete dropdown.dataset.aberto;
    botao.setAttribute("aria-expanded", "false");
  };

  const escolher = (opcao) => {
    opcoes.forEach((o) => o.setAttribute("aria-selected", String(o === opcao)));
    input.value = opcao.dataset.valor;
    texto.classList.remove("text-stone-500");
    dropdown.querySelector("[data-dropdown-erro]")?.classList.add("hidden");
    texto.textContent = opcao.textContent.trim();
    fechar();
    botao.focus();
    input.dispatchEvent(new Event("change", { bubbles: true }));
  };

  botao.addEventListener("click", () => ("aberto" in dropdown.dataset ? fechar() : abrir()));

  opcoes.forEach((opcao, i) => {
    opcao.addEventListener("click", () => escolher(opcao));
    opcao.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown") { e.preventDefault(); opcoes[Math.min(i + 1, opcoes.length - 1)].focus(); }
      if (e.key === "ArrowUp")   { e.preventDefault(); opcoes[Math.max(i - 1, 0)].focus(); }
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); escolher(opcao); }
      if (e.key === "Escape" || e.key === "Tab") { fechar(); if (e.key === "Escape") botao.focus(); }
    });
  });
});

// Dropdown obrigatório: não deixa o formulário seguir sem uma escolha
document.querySelectorAll("[data-dropdown][data-obrigatorio]").forEach((dropdown) => {
  const input = dropdown.querySelector("input[type=hidden]");
  input.form?.addEventListener("submit", (e) => {
    if (input.value) return;
    e.preventDefault();
    dropdown.querySelector("[data-dropdown-erro]")?.classList.remove("hidden");
    dropdown.querySelector("[data-dropdown-botao]").focus();
  });
});

function fecharTodos(exceto) {
  document.querySelectorAll("[data-dropdown][data-aberto]").forEach((d) => {
    if (d === exceto) return;
    delete d.dataset.aberto;
    d.querySelector("[data-dropdown-botao]").setAttribute("aria-expanded", "false");
  });
}

// Clicar fora fecha qualquer dropdown aberto
document.addEventListener("click", (e) => {
  if (!e.target.closest("[data-dropdown]")) fecharTodos(null);
});
