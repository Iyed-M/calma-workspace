import { z } from "zod";
import { dureeMaxSansTarifJournalierHeures } from "./parametres-centre.ts";

function aAuPlusTroisDecimales(valeur: number) {
	return Math.abs(valeur * 1000 - Math.round(valeur * 1000)) < 1e-6;
}

const montantDinarsSchema = z
	.number({ error: "Saisissez un montant en dinars." })
	.finite("Saisissez un montant valide.")
	.positive("Le tarif doit être strictement positif.")
	.refine(
		aAuPlusTroisDecimales,
		"Saisissez un montant avec au maximum 3 décimales (millimes).",
	);

export const tarifSchema = z
	.object({
		tarifHoraire: montantDinarsSchema,
		tarifJournalier: montantDinarsSchema,
	})
	.refine(
		({ tarifHoraire, tarifJournalier }) =>
			dinarsEnMillimes(tarifJournalier) <
			dureeMaxSansTarifJournalierHeures * dinarsEnMillimes(tarifHoraire),
		{
			path: ["tarifJournalier"],
			message: `Le tarif journalier doit être inférieur à ${dureeMaxSansTarifJournalierHeures} fois le tarif horaire.`,
		},
	);

export type TarifSaisie = z.infer<typeof tarifSchema>;

export function dinarsEnMillimes(dinars: number) {
	return Math.round(dinars * 1000);
}

export function millimesEnDinars(millimes: number) {
	return millimes / 1000;
}

export function formaterMontantTnd(millimes: number) {
	return `${(millimes / 1000).toFixed(3).replace(".", ",")} TND`;
}

export function aUnTarif(salle: {
	tarifHoraireMillimes?: number | null;
	tarifJournalierMillimes?: number | null;
}): salle is {
	tarifHoraireMillimes: number;
	tarifJournalierMillimes: number;
} {
	return (
		salle.tarifHoraireMillimes != null &&
		salle.tarifJournalierMillimes != null &&
		salle.tarifHoraireMillimes > 0 &&
		salle.tarifJournalierMillimes > 0
	);
}

function enMinutes(heure: string) {
	const [heures, minutes, secondes = "0"] = heure.split(":");
	return Number(heures) * 60 + Number(minutes) + Number(secondes) / 60;
}

export const typesTarif = ["horaire", "journalier"] as const;
export type TypeTarif = (typeof typesTarif)[number];

export const detailPrixReservationSchema = z.object({
	prixMillimes: z.int().nonnegative(),
	typeTarif: z.enum(typesTarif),
});

export type DetailPrixReservation = z.infer<typeof detailPrixReservationSchema>;

export const libellesTypeTarif = {
	horaire: "tarif horaire",
	journalier: "tarif journalier",
} satisfies Record<TypeTarif, string>;

export function calculerDetailPrixReservation({
	debut,
	fin,
	tarifHoraireMillimes,
	tarifJournalierMillimes,
}: {
	debut: string;
	fin: string;
	tarifHoraireMillimes: number;
	tarifJournalierMillimes: number;
}): DetailPrixReservation {
	const dureeMinutes = enMinutes(fin) - enMinutes(debut);
	const prixHoraire = Math.round((dureeMinutes / 60) * tarifHoraireMillimes);
	if (tarifJournalierMillimes <= prixHoraire) {
		return { prixMillimes: tarifJournalierMillimes, typeTarif: "journalier" };
	}
	return { prixMillimes: prixHoraire, typeTarif: "horaire" };
}

export function calculerPrixReservation(parametres: {
	debut: string;
	fin: string;
	tarifHoraireMillimes: number;
	tarifJournalierMillimes: number;
}) {
	return calculerDetailPrixReservation(parametres).prixMillimes;
}
