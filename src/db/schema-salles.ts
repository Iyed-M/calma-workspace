import { sql } from "drizzle-orm";
import {
	boolean,
	check,
	integer,
	pgEnum,
	pgTable,
	text,
	uniqueIndex,
	uuid,
} from "drizzle-orm/pg-core";
import { equipementsSalle, typesSalle } from "../domain/salle.ts";

export const typeSalle = pgEnum("type_salle", typesSalle);
export const equipementSalle = pgEnum("equipement_salle", equipementsSalle);
export const indexNomSalle = "salle_nom_unique";

export const salle = pgTable(
	"salle",
	{
		id: uuid().defaultRandom().primaryKey(),
		nom: text().notNull(),
		type: typeSalle().notNull(),
		capacite: integer().notNull(),
		equipements: equipementSalle()
			.array()
			.default(sql`'{}'::equipement_salle[]`)
			.notNull(),
		active: boolean().default(true).notNull(),
		tarifHoraireMillimes: integer("tarif_horaire_millimes"),
		tarifJournalierMillimes: integer("tarif_journalier_millimes"),
	},
	(table) => [
		uniqueIndex(indexNomSalle).on(sql`lower(${table.nom})`),
		check(
			"salle_tarif_horaire_positif",
			sql`${table.tarifHoraireMillimes} IS NULL OR ${table.tarifHoraireMillimes} > 0`,
		),
		check(
			"salle_tarif_journalier_positif",
			sql`${table.tarifJournalierMillimes} IS NULL OR ${table.tarifJournalierMillimes} > 0`,
		),
		check(
			"salle_tarif_coherence",
			sql`(${table.tarifHoraireMillimes} IS NULL AND ${table.tarifJournalierMillimes} IS NULL) OR (${table.tarifHoraireMillimes} IS NOT NULL AND ${table.tarifJournalierMillimes} IS NOT NULL AND ${table.tarifJournalierMillimes} < 8 * ${table.tarifHoraireMillimes})`,
		),
	],
);
