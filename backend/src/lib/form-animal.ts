import type { Request, Response, NextFunction } from "express";
import multer from "multer";
import sharp from "sharp";
import { z } from "zod";

// ================= Validação dos campos de texto (zod) =================

export const animalSchema = z.object({
  nome: z
    .string({ error: "Nome é obrigatório" })
    .trim()
    .min(1, "Nome é obrigatório")
    .max(100, "Nome pode ter no máximo 100 caracteres"),
  especie: z
    .string({ error: "Espécie é obrigatória" })
    .trim()
    .min(1, "Espécie é obrigatória")
    .max(50, "Espécie pode ter no máximo 50 caracteres"),
  idade: z
    .string()
    .trim()
    .optional()
    .default("")
    .transform((v, ctx) => {
      if (v === "") return null;
      const numero = Number(v);
      if (!Number.isInteger(numero) || numero < 0 || numero > 40) {
        ctx.addIssue({ code: "custom", message: "Idade deve ser um número inteiro entre 0 e 40" });
        return z.NEVER;
      }
      return numero;
    }),
  descricao: z
    .string()
    .trim()
    .max(2000, "Descrição pode ter no máximo 2000 caracteres")
    .optional()
    .default("")
    .transform((v) => (v === "" ? null : v)), // vazio vira null
});

export type DadosAnimal = z.infer<typeof animalSchema>;

// O que a pessoa digitou, para reexibir no formulário quando der erro.
export type Valores = {
  nome?: string | undefined;
  especie?: string | undefined;
  idade?: string | undefined;
  descricao?: string | undefined;
};
export type Erros = Partial<Record<keyof Valores | "foto", string>>;

export function lerValores(body: unknown): Valores {
  const b = (body ?? {}) as Record<string, unknown>;
  const texto = (v: unknown) => (typeof v === "string" ? v : undefined);
  return {
    nome: texto(b.nome),
    especie: texto(b.especie),
    idade: texto(b.idade),
    descricao: texto(b.descricao),
  };
}

export function validarAnimal(valores: Valores):
  | { ok: true; dados: DadosAnimal }
  | { ok: false; erros: Erros } {
  const resultado = animalSchema.safeParse(valores);
  if (resultado.success) return { ok: true, dados: resultado.data };

  const erros: Erros = {};
  for (const problema of resultado.error.issues) {
    const campo = problema.path[0] as keyof Valores;
    erros[campo] ??= problema.message; // só a primeira mensagem de cada campo
  }
  return { ok: false, erros };
}

// ================= Upload da foto (multer + sharp) =================

export const TAMANHO_MAXIMO_FOTO = 5 * 1024 * 1024; // 5 MB
const TIPOS_ACEITOS = ["image/jpeg", "image/png", "image/webp"];

// A foto fica só na memória: depois de convertida, vai direto para o banco.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: TAMANHO_MAXIMO_FOTO, files: 1, fields: 20 },
  fileFilter: (req, arquivo, aceitar) => {
    const aceito = TIPOS_ACEITOS.includes(arquivo.mimetype);
    if (!aceito) req.res!.locals.erroFoto = "Envie uma foto em JPG, PNG ou WebP";
    aceitar(null, aceito);
  },
}).single("foto");

// Roda o multer e, se ele reclamar (ex.: arquivo grande demais), guarda a
// mensagem em req.erroFoto em vez de derrubar a requisição. Assim a rota
// consegue reexibir o formulário com o erro embaixo do campo.
export function receberFormulario(req: Request, res: Response, next: NextFunction) {
  upload(req, res, (erro: unknown) => {
    if (erro instanceof multer.MulterError) {
      res.locals.erroFoto =
        erro.code === "LIMIT_FILE_SIZE"
          ? "A foto pode ter no máximo 5 MB"
          : "Não foi possível receber a foto. Tente de novo.";
      return next();
    }
    if (erro) return next(erro);
    next();
  });
}

// Converte qualquer foto aceita para WebP de até 1200px no lado maior.
// O sharp lê o conteúdo de verdade: um arquivo que não é imagem cai no catch,
// mesmo que tenha sido renomeado para .jpg.
export async function prepararFoto(arquivo: Express.Multer.File): Promise<Uint8Array<ArrayBuffer> | null> {
  try {
    const webp = await sharp(arquivo.buffer, { limitInputPixels: 50_000_000 })
      .rotate() // respeita a orientação de fotos de celular
      .resize({ width: 1200, height: 1200, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 80 })
      .toBuffer();
    return new Uint8Array(webp);
  } catch {
    return null;
  }
}
