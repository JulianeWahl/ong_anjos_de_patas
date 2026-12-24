-- CreateTable
CREATE TABLE "Foto" (
    "id" TEXT NOT NULL,
    "dados" BYTEA NOT NULL,
    "animalId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Foto_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Foto_animalId_key" ON "Foto"("animalId");

-- AddForeignKey
ALTER TABLE "Foto" ADD CONSTRAINT "Foto_animalId_fkey" FOREIGN KEY ("animalId") REFERENCES "Animal"("id") ON DELETE CASCADE ON UPDATE CASCADE;
