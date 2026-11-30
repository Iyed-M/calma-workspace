import { sql } from "drizzle-orm";
import {
	boolean,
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
	},
	(table) => [uniqueIndex(indexNomSalle).on(sql`lower(${table.nom})`)],
);
