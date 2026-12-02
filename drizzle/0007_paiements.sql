CREATE TYPE "public"."mode_paiement" AS ENUM('especes', 'carte_bancaire');--> statement-breakpoint
CREATE TYPE "public"."statut_paiement" AS ENUM('en_attente', 'payee');--> statement-breakpoint
CREATE TABLE "paiement" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"reservation_id" uuid NOT NULL,
	"numero_recu" text NOT NULL,
	"montant_millimes" integer NOT NULL,
	"mode_paiement" "mode_paiement" NOT NULL,
	"agent_id" text NOT NULL,
	"paye_le" timestamp with time zone DEFAULT now() NOT NULL,
	"nom_client" text NOT NULL,
	"nom_salle" text NOT NULL,
	"nom_agent" text NOT NULL,
	CONSTRAINT "paiement_reservation_id_unique" UNIQUE("reservation_id"),
	CONSTRAINT "paiement_numero_recu_unique" UNIQUE("numero_recu"),
	CONSTRAINT "paiement_montant_positif" CHECK ("paiement"."montant_millimes" > 0)
);
--> statement-breakpoint
ALTER TABLE "reservation" ADD COLUMN "statut_paiement" "statut_paiement" DEFAULT 'en_attente' NOT NULL;--> statement-breakpoint
ALTER TABLE "paiement" ADD CONSTRAINT "paiement_reservation_id_reservation_id_fk" FOREIGN KEY ("reservation_id") REFERENCES "public"."reservation"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "paiement" ADD CONSTRAINT "paiement_agent_id_user_id_fk" FOREIGN KEY ("agent_id") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;