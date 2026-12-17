-- Align local D1 Class table with prisma/schema.prisma (adds trainerId).
ALTER TABLE "Class" ADD COLUMN "trainerId" TEXT;
