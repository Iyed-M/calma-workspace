CREATE TYPE "public"."nature_reservation" AS ENUM('etude-personnelle', 'tache-personnelle', 'reunion', 'formation-groupe');--> statement-breakpoint
CREATE TYPE "public"."statut_reservation" AS ENUM('confirmee');--> statement-breakpoint
ALTER TABLE "reservation" ADD COLUMN "client_id" text;--> statement-breakpoint
ALTER TABLE "reservation" ADD COLUMN "nature" "nature_reservation";--> statement-breakpoint
ALTER TABLE "reservation" ADD COLUMN "nombre_personnes" integer;--> statement-breakpoint
ALTER TABLE "reservation" ADD COLUMN "statut" "statut_reservation" DEFAULT 'confirmee' NOT NULL;--> statement-breakpoint
ALTER TABLE "reservation" ADD CONSTRAINT "reservation_client_id_user_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reservation" ADD CONSTRAINT "reservation_nombre_personnes_positif" CHECK ("reservation"."nombre_personnes" IS NULL OR "reservation"."nombre_personnes" >= 1);