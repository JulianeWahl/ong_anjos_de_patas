// Pré-visualização do card do animal no formulário do admin.
// Marcação esperada: veja frontend/views/admin/form-animal.ejs ([data-form-animal] e [data-preview-*]).

const form = document.querySelector("[data-form-animal]");

if (form) {
  const campo = (nome) => form.elements[nome];
  const alvo = (nome) => document.querySelector(`[data-preview="${nome}"]`);
  const foto = document.querySelector("[data-preview-foto]");
  const semFoto = document.querySelector("[data-preview-semfoto]");
  let urlTemporaria = null;

  // Texto do campo ou, se estiver vazio, o texto de exemplo em cinza
  const texto = (nome, padrao) => {
    const valor = campo(nome).value.trim();
    const el = alvo(nome);
    el.textContent = valor || padrao;
    el.classList.toggle("text-stone-400", !valor);
  };

  const atualizarFoto = () => {
    const arquivo = campo("foto").files[0];
    if (arquivo) {
      if (urlTemporaria) URL.revokeObjectURL(urlTemporaria);
      urlTemporaria = URL.createObjectURL(arquivo);
      foto.src = urlTemporaria;
    }
    const temFoto = Boolean(foto.getAttribute("src"));
    foto.classList.toggle("hidden", !temFoto);
    semFoto.classList.toggle("hidden", temFoto);
  };

  const atualizar = () => {
    texto("nome", "Nome do animal");
    texto("especie", "Espécie");
    const idade = campo("idade").value.trim();
    const el = alvo("idade");
    el.textContent = `${idade} ano(s)`;
    el.classList.toggle("hidden", idade === "");

    // Procura-se usa outro botão e outra seção do site
    const procura = campo("tipo").value === "Procura-se";
    alvo("botao").textContent = procura ? "Entre em contato" : "Saiba mais sobre mim";
    alvo("legenda").textContent = `Assim o animal aparece em ${procura ? "Procura-se" : "Adoção"}.`;
  };

  // "input" cobre digitação; "change" cobre o dropdown de espécie e o arquivo de foto
  form.addEventListener("input", atualizar);
  form.addEventListener("change", () => {
    atualizar();
    atualizarFoto();
  });
  atualizar();
  atualizarFoto();
}
