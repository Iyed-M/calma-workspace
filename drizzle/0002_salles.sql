CREATE TYPE "public"."equipement_salle" AS ENUM('wifi', 'videoprojecteur', 'ecran', 'tableau-blanc', 'prises-electriques', 'climatisation');--> statement-breakpoint
CREATE TYPE "public"."type_salle" AS ENUM('box-individuel', 'salle-reunion', 'salle-formation');--> statement-breakpoint
CREATE TABLE "salle" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"nom" text NOT NULL,
	"type" "type_salle" NOT NULL,
	"capacite" integer NOT NULL,
	"equipements" "equipement_salle"[] DEFAULT '{}'::equipement_salle[] NOT NULL,
	"active" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "salle_nom_unique" ON "salle" USING btree (lower("nom"));