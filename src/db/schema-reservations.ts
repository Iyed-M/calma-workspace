import { sql } from "drizzle-orm";
import {
	check,
	date,
	index,
	integer,
	pgEnum,
	pgTable,
	text,
	time,
	uuid,
} from "drizzle-orm/pg-core";
import { statutsPaiement } from "../domain/paiement.ts";
import {
	naturesReservation,
	statutsReservation,
} from "../domain/reservation.ts";
import { typesTarif } from "../domain/tarification.ts";
import { user } from "./schema-auth.ts";
import { salle } from "./schema-salles.ts";

export const natureReservation = pgEnum(
	"nature_reservation",
	naturesReservation,
);
export const statutReservation = pgEnum(
	"statut_reservation",
	statutsReservation,
);

export const statutPaiement = pgEnum("statut_paiement", statutsPaiement);
export const typeTarif = pgEnum("type_tarif", typesTarif);

export const reservation = pgTable(
	"reservation",
	{
		id: uuid().defaultRandom().primaryKey(),
		salleId: uuid("salle_id")
			.notNull()
			.references(() => salle.id),
		clientId: text("client_id").references(() => user.id),
		date: date().notNull(),
		debut: time({ precision: 0 }).notNull(),
		fin: time({ precision: 0 }).notNull(),
		nature: natureReservation(),
		nombrePersonnes: integer("nombre_personnes"),
		prixMillimes: integer("prix_millimes"),
		typeTarif: typeTarif("type_tarif"),
		statut: statutReservation().default("confirmee").notNull(),
		statutPaiement: statutPaiement("statut_paiement")
			.default("en_attente")
			.notNull(),
	},
	(table) => [
		index("reservation_date_idx").on(table.date),
		check("reservation_fin_apres_debut", sql`${table.fin} > ${table.debut}`),
		check(
			"reservation_nombre_personnes_positif",
			sql`${table.nombrePersonnes} IS NULL OR ${table.nombrePersonnes} >= 1`,
		),
		check(
			"reservation_prix_positif",
			sql`${table.prixMillimes} IS NULL OR ${table.prixMillimes} > 0`,
		),
	],
);
