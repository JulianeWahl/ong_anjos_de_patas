import { Router } from "express";
import { prisma } from "../lib/prisma.js";

// GET /fotos/:id → a imagem guardada no banco (sempre WebP).
// É o endereço que fica em animal.fotoUrl.
export const fotosRouter = Router();

fotosRouter.get("/:id", async (req, res, next) => {
  const foto = await prisma.foto.findUnique({
    where: { id: req.params.id },
    select: { dados: true },
  });
  if (!foto) return next(); // cai na página 404

  res.set({
    "Content-Type": "image/webp",
    "X-Content-Type-Options": "nosniff",
    // Trocar a foto gera um id novo, então o navegador pode guardar esta para sempre.
    "Cache-Control": "public, max-age=31536000, immutable",
  });
  res.send(Buffer.from(foto.dados));
});
