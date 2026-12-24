## ONG Anjos de Patas

Sistema web desenvolvido para uma ONG de proteção animal, com o objetivo de criar uma presença digital para a organização e facilitar o gerenciamento de informações relacionadas aos animais.

🚧 Projeto em desenvolvimento.

## 📌 Sobre o projeto

O ONG Anjos de Patas é um projeto de site institucional desenvolvido para uma organização de proteção animal.

A aplicação é construída com Node.js, Express e TypeScript, usando Prisma para comunicação com o banco de dados PostgreSQL. As páginas são renderizadas no servidor com EJS e estilizadas com Tailwind CSS.

🛠️ **Tecnologias:**
- Node.js
- Express
- TypeScript
- Prisma ORM
- PostgreSQL
- EJS
- Tailwind CSS

## 📁 Estrutura

```
ong_anjos_de_patas/
├── backend/
│   ├── prisma/          # schema e migrations do banco
│   └── src/             # código do servidor
├── frontend/
│   ├── src/input.css    # entrada do Tailwind
│   └── public/css/      # style.css gerado pelo Tailwind
├── package.json
└── prisma.config.ts
```

## ▶️ Como rodar

1. Copie o `.env.example` para `.env` e preencha `DATABASE_URL` (branch `dev` do Neon) e `SESSION_SECRET`.
2. Na raiz do projeto:

```bash
npm install
npm run db:migrate                                         # aplica as migrations no banco
npm run criar-admin -- email@da-ong.org "senha forte"      # cria o admin (ou troca a senha)
npm run dev                                                # servidor em http://localhost:3000
npm run css                                                # (outro terminal) gera o CSS do Tailwind
```

As fotos dos animais ficam guardadas no próprio banco (tabela `Foto`), em WebP de até 1200px,
e são servidas em `/fotos/<id>`.

## 🚀 Deploy (Render + Neon)

1. No Neon, copie a connection string do branch **production**.
2. No Render: **New → Blueprint** e escolha este repositório. O `render.yaml` cria o serviço.
3. Preencha `DATABASE_URL` (a do passo 1), `PIX_CHAVE` e `PIX_NOME`. O `SESSION_SECRET` é gerado sozinho.
4. A cada push na `main`, o Render instala, gera o CSS, aplica as migrations e reinicia.
5. Crie o admin de produção uma vez, do seu computador, sem mexer no `.env`
   (a variável do terminal tem prioridade sobre o `.env`). No PowerShell:

```powershell
$env:DATABASE_URL="connection string do branch production"
npm run criar-admin -- email@da-ong.org "senha forte"
Remove-Item Env:DATABASE_URL
```

## 👩‍💻 Autoras

- Juliane Wahl
- Sthefany Souza

Projeto desenvolvido para fins de estudo e prática de desenvolvimento web.
