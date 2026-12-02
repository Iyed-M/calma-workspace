CREATE TYPE "public"."type_tarif" AS ENUM('horaire', 'journalier');--> statement-breakpoint
ALTER TABLE "reservation" ADD COLUMN "type_tarif" "type_tarif";