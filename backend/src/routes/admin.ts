import { randomUUID } from "node:crypto";
import { Router } from "express";
import type { Request, Response } from "express";
import bcrypt from "bcrypt";
import { prisma } from "../lib/prisma.js";
import type { Animal } from "../generated/prisma/client.js";
import { exigirLogin } from "../middleware/auth.js";
import {
  lerValores,
  validarAnimal,
  receberFormulario,
  prepararFoto,
  type Valores,
  type Erros,
} from "../lib/form-animal.js";

// Tudo aqui fica sob /admin (ver server.ts).
export const adminRouter = Router();

// Pega a mensagem guardada na sessão (ex.: "Animal removido") e apaga,
// para ela aparecer uma vez só no painel.
function pegarMensagem(req: Request): string | null {
  const mensagem = req.session.mensagem ?? null;
  delete req.session.mensagem;
  return mensagem;
}

// ================= Rotas SEM login =================

adminRouter.get("/login", (req, res) => {
  if (req.session.adminId) return res.redirect("/admin");
  res.render("admin/login", { titulo: "Entrar", erro: null });
});

adminRouter.post("/login", async (req, res, next) => {
  const email = String(req.body?.email ?? "").trim().toLowerCase();
  const password = String(req.body?.password ?? "");

  const admin = email ? await prisma.admin.findUnique({ where: { email } }) : null;
  const senhaCorreta = admin ? await bcrypt.compare(password, admin.password) : false;

  if (!admin || !senhaCorreta) {
    // Mesma mensagem nos dois casos: não revela se o e-mail existe.
    return res.status(401).render("admin/login", {
      titulo: "Entrar",
      erro: "E-mail ou senha inválidos",
    });
  }

  // Gera um ID de sessão novo no login (evita "session fixation").
  req.session.regenerate((erro) => {
    if (erro) return next(erro);
    req.session.adminId = admin.id;
    req.session.save(() => res.redirect("/admin"));
  });
});

// ================= Daqui para baixo, SÓ com login =================
adminRouter.use(exigirLogin);

// Deixa o admin logado disponível em todas as views como "admin" (usado na barra do topo)
adminRouter.use(async (req, res, next) => {
  const id = req.session.adminId;
  res.locals.admin = id ? await prisma.admin.findUnique({ where: { id }, select: { email: true } }) : null;
  next();
});

// Configurações do site (por enquanto só abre a tela; falta guardar e ler os contatos)
adminRouter.get("/configuracoes", (req, res) => {
  res.render("admin/configuracoes", { titulo: "Configurações" });
});

adminRouter.post("/logout", (req, res, next) => {
  req.session.destroy((erro) => {
    if (erro) return next(erro);
    res.clearCookie("connect.sid");
    res.redirect("/admin/login");
  });
});

adminRouter.get("/", async (req, res) => {
  const animais = await prisma.animal.findMany({ orderBy: { createdAt: "desc" } });
  res.render("admin/painel", { titulo: "Painel", animais, mensagem: pegarMensagem(req) });
});

// Marcar como adotado / disponível
adminRouter.post("/animais/:id/adotado", async (req, res, next) => {
  const adotado = req.body?.adotado === "true";
  const resultado = await prisma.animal.updateMany({
    where: { id: req.params.id },
    data: { adotado },
  });
  if (resultado.count === 0) return next(); // não existe → 404

  req.session.mensagem = adotado ? "Animal marcado como adotado" : "Animal marcado como disponível";
  res.redirect("/admin");
});

// Remover (a foto é apagada junto pelo banco: onDelete Cascade)
adminRouter.post("/animais/:id/remover", async (req, res, next) => {
  const resultado = await prisma.animal.deleteMany({ where: { id: req.params.id } });
  if (resultado.count === 0) return next();

  req.session.mensagem = "Animal removido";
  res.redirect("/admin");
});

// ================= Cadastrar e editar =================
// Os dois usam a mesma view (admin/form-animal.ejs):
//   animal  → null no cadastro, o animal atual na edição
//   erros   → { campo: "mensagem" }; vazio quando não há erro
//   valores → o que vai dentro dos campos (o que a pessoa digitou, ou os dados atuais)

function mostrarFormulario(
  res: Response,
  animal: Animal | null,
  valores: Valores,
  erros: Erros = {},
  status = 200
) {
  res.status(status).render("admin/form-animal", {
    titulo: animal ? `Editar ${animal.nome}` : "Cadastrar animal",
    animal,
    erros,
    valores,
  });
}

function valoresDoAnimal(animal: Animal): Valores {
  return {
    nome: animal.nome,
    especie: animal.especie,
    idade: animal.idade === null ? "" : String(animal.idade),
    descricao: animal.descricao ?? "",
  };
}

// Valida texto + foto. Devolve os dados prontos ou os erros para reexibir.
async function processarFormulario(req: Request, res: Response) {
  const valores = lerValores(req.body);
  const validacao = validarAnimal(valores);
  const erros: Erros = validacao.ok ? {} : { ...validacao.erros };

  let foto: Uint8Array<ArrayBuffer> | null = null;
  if (res.locals.erroFoto) {
    erros.foto = res.locals.erroFoto;
  } else if (req.file) {
    foto = await prepararFoto(req.file);
    if (!foto) erros.foto = "Não foi possível ler a imagem. Envie uma foto em JPG, PNG ou WebP";
  }

  if (!validacao.ok || erros.foto) return { ok: false as const, valores, erros };
  return { ok: true as const, dados: validacao.dados, foto };
}

adminRouter.get("/animais/novo", (req, res) => {
  mostrarFormulario(res, null, {});
});

adminRouter.post("/animais", receberFormulario, async (req, res) => {
  const resultado = await processarFormulario(req, res);
  if (!resultado.ok) return mostrarFormulario(res, null, resultado.valores, resultado.erros, 400);

  const { dados, foto } = resultado;
  const fotoId = randomUUID();
  await prisma.animal.create({
    data: {
      ...dados,
      fotoUrl: foto ? `/fotos/${fotoId}` : null,
      ...(foto && { foto: { create: { id: fotoId, dados: foto } } }),
    },
  });

  req.session.mensagem = `${dados.nome} foi cadastrado`;
  res.redirect("/admin");
});

adminRouter.get("/animais/:id/editar", async (req, res, next) => {
  const animal = await prisma.animal.findUnique({ where: { id: req.params.id } });
  if (!animal) return next();
  mostrarFormulario(res, animal, valoresDoAnimal(animal));
});

adminRouter.post("/animais/:id", receberFormulario, async (req, res, next) => {
  const animal = await prisma.animal.findUnique({ where: { id: String(req.params.id) } });
  if (!animal) return next();

  const resultado = await processarFormulario(req, res);
  if (!resultado.ok) return mostrarFormulario(res, animal, resultado.valores, resultado.erros, 400);

  const { dados, foto } = resultado;
  if (foto) {
    // Foto nova: troca a antiga (id novo, para o navegador não mostrar a velha do cache).
    const fotoId = randomUUID();
    await prisma.$transaction([
      prisma.foto.deleteMany({ where: { animalId: animal.id } }),
      prisma.animal.update({
        where: { id: animal.id },
        data: { ...dados, fotoUrl: `/fotos/${fotoId}`, foto: { create: { id: fotoId, dados: foto } } },
      }),
    ]);
  } else {
    // Campo de foto vazio: mantém a atual.
    await prisma.animal.update({ where: { id: animal.id }, data: dados });
  }

  req.session.mensagem = `${dados.nome} foi atualizado`;
  res.redirect("/admin");
});
