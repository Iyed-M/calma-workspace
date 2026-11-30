CREATE TABLE "reservation" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"salle_id" uuid NOT NULL,
	"date" date NOT NULL,
	"debut" time(0) NOT NULL,
	"fin" time(0) NOT NULL,
	CONSTRAINT "reservation_fin_apres_debut" CHECK ("reservation"."fin" > "reservation"."debut")
);
--> statement-breakpoint
ALTER TABLE "reservation" ADD CONSTRAINT "reservation_salle_id_salle_id_fk" FOREIGN KEY ("salle_id") REFERENCES "public"."salle"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "reservation_date_idx" ON "reservation" USING btree ("date");