-- Safe, non-destructive D1 migration: add full athlete profile columns to User.
-- All columns are NULLable so legacy rows are untouched. Re-running is safe:
-- "duplicate column name" errors are ignored by the apply script.
ALTER TABLE "User" ADD COLUMN "fatherName" TEXT;
ALTER TABLE "User" ADD COLUMN "birthDate" TEXT;
ALTER TABLE "User" ADD COLUMN "issuePlace" TEXT;
ALTER TABLE "User" ADD COLUMN "job" TEXT;
ALTER TABLE "User" ADD COLUMN "emergencyPhone" TEXT;
ALTER TABLE "User" ADD COLUMN "address" TEXT;
ALTER TABLE "User" ADD COLUMN "height" TEXT;
ALTER TABLE "User" ADD COLUMN "weight" TEXT;
ALTER TABLE "User" ADD COLUMN "howFound" TEXT;
ALTER TABLE "User" ADD COLUMN "sportsHistory" TEXT;
ALTER TABLE "User" ADD COLUMN "medicalHistory" TEXT;
