// Configurações do admin: adicionar e remover números de WhatsApp.
// Estrutura esperada: veja frontend/views/admin/configuracoes.ejs ([data-whatsapps]).

document.querySelectorAll("[data-whatsapps]").forEach((bloco) => {
  const lista = bloco.querySelector("[data-lista]");
  const modelo = bloco.querySelector("template[data-modelo]");

  bloco.addEventListener("click", (e) => {
    if (e.target.closest("[data-adicionar]")) {
      const linha = modelo.content.firstElementChild.cloneNode(true);
      lista.append(linha);
      linha.querySelector("input").focus();
    }
    const remover = e.target.closest("[data-remover]");
    if (remover) {
      remover.closest("[data-linha]").remove();
      lista.querySelector("input")?.focus();
    }
  });
});
