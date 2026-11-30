import { sql } from "drizzle-orm";
import { check, date, index, pgTable, time, uuid } from "drizzle-orm/pg-core";
import { salle } from "./schema-salles.ts";

export const reservation = pgTable(
	"reservation",
	{
		id: uuid().defaultRandom().primaryKey(),
		salleId: uuid("salle_id")
			.notNull()
			.references(() => salle.id),
		date: date().notNull(),
		debut: time({ precision: 0 }).notNull(),
		fin: time({ precision: 0 }).notNull(),
	},
	(table) => [
		index("reservation_date_idx").on(table.date),
		check("reservation_fin_apres_debut", sql`${table.fin} > ${table.debut}`),
	],
);
