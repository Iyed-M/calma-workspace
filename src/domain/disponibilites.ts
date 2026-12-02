import { z } from "zod";
import {
	dureeMaxReservationMinutes,
	dureeMinReservationMinutes,
	fuseauHoraireCentre,
	horizonRechercheJours,
	minuteFermeture,
	minuteOuverture,
	pasCreneauMinutes,
	tempsTamponMinutes,
} from "./parametres-centre.ts";
import { aUnTarif } from "./tarification.ts";

const formatDateCentre = new Intl.DateTimeFormat("sv-SE", {
	timeZone: fuseauHoraireCentre,
	dateStyle: "short",
});

export function dateDuCentre(instant = new Date()) {
	return formatDateCentre.format(instant);
}

export function ajouterJours(date: string, jours: number) {
	const instant = new Date(`${date}T00:00:00Z`);
	instant.setUTCDate(instant.getUTCDate() + jours);
	return instant.toISOString().slice(0, 10);
}

export function enMinutes(heure: string) {
	const [heures, minutes, secondes = "0"] = heure.split(":");
	return Number(heures) * 60 + Number(minutes) + Number(secondes) / 60;
}

function enHeure(minutes: number) {
	const heures = String(Math.floor(minutes / 60)).padStart(2, "0");
	const reste = String(minutes % 60).padStart(2, "0");
	return `${heures}:${reste}`;
}

export const horairesDisponibles = Array.from(
	{ length: (minuteFermeture - minuteOuverture) / pasCreneauMinutes + 1 },
	(_, index) => enHeure(minuteOuverture + index * pasCreneauMinutes),
);

const horaireSchema = z.iso
	.time({ precision: -1, error: "Choisissez une heure valide." })
	.refine(
		(heure) => {
			const minutes = enMinutes(heure);
			return minutes >= minuteOuverture && minutes <= minuteFermeture;
		},
		`Le centre est ouvert de ${enHeure(minuteOuverture)} à ${enHeure(minuteFermeture)}.`,
	)
	.refine(
		(heure) => enMinutes(heure) % pasCreneauMinutes === 0,
		`Choisissez une heure par pas de ${pasCreneauMinutes} minutes.`,
	);

const messageDureeReservation = `La durée de réservation doit être comprise entre ${dureeMinReservationMinutes} minutes et ${dureeMaxReservationMinutes / 60} heures.`;

export function creerRechercheSallesSchema(aujourdhui: string) {
	return z
		.object({
			date: z.iso
				.date({ error: "Saisissez une date valide." })
				.refine(
					(date) => date >= aujourdhui,
					"La date ne peut pas être passée.",
				)
				.refine(
					(date) => date <= ajouterJours(aujourdhui, horizonRechercheJours),
					`La date doit être dans les ${horizonRechercheJours} prochains jours.`,
				),
			debut: horaireSchema,
			fin: horaireSchema,
			nombrePersonnes: z.int().min(1, {
				error: "Saisissez un nombre entier d’au moins 1 personne.",
			}),
		})
		.refine(({ debut, fin }) => debut < fin, {
			path: ["fin"],
			error: "L’heure de fin doit être après l’heure de début.",
		})
		.refine(
			({ debut, fin }) => {
				const duree = enMinutes(fin) - enMinutes(debut);
				// L’ordre du créneau a son propre message de validation.
				return (
					duree <= 0 ||
					(duree >= dureeMinReservationMinutes &&
						duree <= dureeMaxReservationMinutes)
				);
			},
			{
				path: ["fin"],
				error: messageDureeReservation,
				params: { code: "duree" },
			},
		);
}

export type RechercheSalles = z.infer<
	ReturnType<typeof creerRechercheSallesSchema>
>;

export type Creneau = Pick<RechercheSalles, "date" | "debut" | "fin">;

function intervallesEnConflit(
	premier: Creneau,
	second: Creneau,
	tamponMinutes: number,
) {
	return (
		premier.date === second.date &&
		enMinutes(premier.debut) < enMinutes(second.fin) + tamponMinutes &&
		enMinutes(second.debut) < enMinutes(premier.fin) + tamponMinutes
	);
}

export function creneauxSeChevauchent(premier: Creneau, second: Creneau) {
	return intervallesEnConflit(premier, second, 0);
}

export function creneauxEnConflit(premier: Creneau, second: Creneau) {
	return intervallesEnConflit(premier, second, tempsTamponMinutes);
}

export function filtrerSallesDisponibles<
	Salle extends {
		id: string;
		active: boolean;
		capacite: number;
		tarifHoraireMillimes?: number | null;
		tarifJournalierMillimes?: number | null;
	},
>(
	salles: readonly Salle[],
	reservations: ReadonlyArray<Creneau & { salleId: string }>,
	recherche: RechercheSalles,
) {
	const sallesOccupees = new Set(
		reservations
			.filter((reservation) => creneauxEnConflit(reservation, recherche))
			.map((reservation) => reservation.salleId),
	);
	return salles.filter(
		(salle) =>
			salle.active &&
			aUnTarif(salle) &&
			salle.capacite >= recherche.nombrePersonnes &&
			!sallesOccupees.has(salle.id),
	);
}
