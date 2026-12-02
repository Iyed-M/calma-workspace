import { asc, eq } from "drizzle-orm";
import type { SalleSaisie } from "../domain/salle.ts";
import { dinarsEnMillimes, type TarifSaisie } from "../domain/tarification.ts";
import { db } from "./index.ts";
import { indexNomSalle, salle } from "./schema-salles.ts";

export function listerSalles() {
	return db.select().from(salle).orderBy(asc(salle.nom));
}

export function listerSallesActives() {
	return db
		.select()
		.from(salle)
		.where(eq(salle.active, true))
		.orderBy(asc(salle.nom));
}

export async function enregistrerSalle(saisie: SalleSaisie, id?: string) {
	try {
		if (id === undefined) {
			await db.insert(salle).values(saisie);
		} else {
			const [modifiee] = await db
				.update(salle)
				.set(saisie)
				.where(eq(salle.id, id))
				.returning({ id: salle.id });
			if (!modifiee) throw new Error("Salle introuvable.");
		}
		return "ok";
	} catch (erreur) {
		const cause = erreur instanceof Error ? erreur.cause : undefined;
		if (
			cause &&
			typeof cause === "object" &&
			"constraint" in cause &&
			cause.constraint === indexNomSalle
		) {
			return "nom-existant";
		}
		throw erreur;
	}
}

export async function changerStatutSalle(id: string, active: boolean) {
	const [modifiee] = await db
		.update(salle)
		.set({ active })
		.where(eq(salle.id, id))
		.returning({ id: salle.id });
	if (!modifiee) throw new Error("Salle introuvable.");
}

export async function definirTarifSalle(id: string, saisie: TarifSaisie) {
	const [modifiee] = await db
		.update(salle)
		.set({
			tarifHoraireMillimes: dinarsEnMillimes(saisie.tarifHoraire),
			tarifJournalierMillimes: dinarsEnMillimes(saisie.tarifJournalier),
		})
		.where(eq(salle.id, id))
		.returning({ id: salle.id });
	if (!modifiee) throw new Error("Salle introuvable.");
}
