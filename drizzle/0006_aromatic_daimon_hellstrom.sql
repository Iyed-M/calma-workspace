ALTER TABLE "reservation" ADD COLUMN "prix_millimes" integer;--> statement-breakpoint
ALTER TABLE "salle" ADD COLUMN "tarif_horaire_millimes" integer;--> statement-breakpoint
ALTER TABLE "salle" ADD COLUMN "tarif_journalier_millimes" integer;--> statement-breakpoint
ALTER TABLE "reservation" ADD CONSTRAINT "reservation_prix_positif" CHECK ("reservation"."prix_millimes" IS NULL OR "reservation"."prix_millimes" > 0);--> statement-breakpoint
ALTER TABLE "salle" ADD CONSTRAINT "salle_tarif_horaire_positif" CHECK ("salle"."tarif_horaire_millimes" IS NULL OR "salle"."tarif_horaire_millimes" > 0);--> statement-breakpoint
ALTER TABLE "salle" ADD CONSTRAINT "salle_tarif_journalier_positif" CHECK ("salle"."tarif_journalier_millimes" IS NULL OR "salle"."tarif_journalier_millimes" > 0);--> statement-breakpoint
ALTER TABLE "salle" ADD CONSTRAINT "salle_tarif_coherence" CHECK (("salle"."tarif_horaire_millimes" IS NULL AND "salle"."tarif_journalier_millimes" IS NULL) OR ("salle"."tarif_horaire_millimes" IS NOT NULL AND "salle"."tarif_journalier_millimes" IS NOT NULL AND "salle"."tarif_journalier_millimes" < 8 * "salle"."tarif_horaire_millimes"));