import { sql } from "drizzle-orm";
import {
	check,
	integer,
	pgEnum,
	pgTable,
	text,
	timestamp,
	uuid,
} from "drizzle-orm/pg-core";
import { modesPaiement } from "../domain/paiement.ts";
import { user } from "./schema-auth.ts";
import { reservation } from "./schema-reservations.ts";

export const modePaiement = pgEnum("mode_paiement", modesPaiement);

export const paiement = pgTable(
	"paiement",
	{
		id: uuid().defaultRandom().primaryKey(),
		reservationId: uuid("reservation_id")
			.notNull()
			.unique()
			.references(() => reservation.id),
		numeroRecu: text("numero_recu").notNull().unique(),
		montantMillimes: integer("montant_millimes").notNull(),
		mode: modePaiement("mode_paiement").notNull(),
		agentId: text("agent_id")
			.notNull()
			.references(() => user.id),
		payeLe: timestamp("paye_le", { withTimezone: true }).defaultNow().notNull(),
		nomClient: text("nom_client").notNull(),
		nomSalle: text("nom_salle").notNull(),
		nomAgent: text("nom_agent").notNull(),
	},
	(table) => [
		check("paiement_montant_positif", sql`${table.montantMillimes} > 0`),
	],
);
