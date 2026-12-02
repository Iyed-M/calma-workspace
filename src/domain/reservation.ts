import { z } from "zod";
import {
	type Creneau,
	creerRechercheSallesSchema,
	creneauxEnConflit,
	creneauxSeChevauchent,
} from "./disponibilites.ts";
import { tempsTamponMinutes } from "./parametres-centre.ts";
import { libellesTypeSalle, type typesSalle } from "./salle.ts";
import { aUnTarif } from "./tarification.ts";

export const naturesReservation = [
	"etude-personnelle",
	"tache-personnelle",
	"reunion",
	"formation-groupe",
] as const;

export type NatureReservation = (typeof naturesReservation)[number];

export const statutsReservation = ["confirmee"] as const;

export type StatutReservation = (typeof statutsReservation)[number];

export const libellesNatureReservation = {
	"etude-personnelle": "Étude personnelle",
	"tache-personnelle": "Tâche personnelle",
	reunion: "Réunion",
	"formation-groupe": "Formation de groupe",
} satisfies Record<NatureReservation, string>;

export const libellesStatutReservation = {
	confirmee: "Confirmée",
} satisfies Record<StatutReservation, string>;

type TypeSalle = (typeof typesSalle)[number];

const typeSalleCompatibleParNature: Record<NatureReservation, TypeSalle> = {
	"etude-personnelle": "box-individuel",
	"tache-personnelle": "box-individuel",
	reunion: "salle-reunion",
	"formation-groupe": "salle-formation",
};

export function estNatureIndividuelle(nature: NatureReservation) {
	return nature === "etude-personnelle" || nature === "tache-personnelle";
}

export function creerReservationSchema(aujourdhui: string, capacite?: number) {
	return creerRechercheSallesSchema(aujourdhui)
		.extend({
			salleId: z.uuid({ error: "Identifiant de salle invalide." }),
			nature: z.enum(naturesReservation, {
				error: "Choisissez une nature de réservation.",
			}),
		})
		.superRefine(({ nature, nombrePersonnes }, ctx) => {
			const erreurCapacite =
				capacite === undefined
					? null
					: verifierCapaciteReservation(nombrePersonnes, capacite);
			if (erreurCapacite) {
				ctx.addIssue({
					code: "custom",
					path: ["nombrePersonnes"],
					message: erreurCapacite.message,
				});
			}
			if (estNatureIndividuelle(nature)) {
				if (nombrePersonnes !== 1) {
					ctx.addIssue({
						code: "custom",
						path: ["nombrePersonnes"],
						message: "Une réservation individuelle est limitée à 1 personne.",
					});
				}
			} else if (nombrePersonnes < 2) {
				ctx.addIssue({
					code: "custom",
					path: ["nombrePersonnes"],
					message: "Une réservation de groupe nécessite au moins 2 personnes.",
				});
			}
		});
}

export type ReservationSaisie = z.infer<
	ReturnType<typeof creerReservationSchema>
>;

export type ErreurReservation = {
	code: string;
	message: string;
	champ?: keyof ReservationSaisie;
};

export function verifierCompatibiliteNatureSalle(
	nature: NatureReservation,
	typeSalle: TypeSalle,
): ErreurReservation | null {
	if (typeSalleCompatibleParNature[nature] === typeSalle) {
		return null;
	}
	return {
		code: "incompatibilite-salle",
		champ: "nature",
		message: `La nature « ${libellesNatureReservation[nature]} » n’est pas compatible avec une salle de type « ${libellesTypeSalle[typeSalle]} ».`,
	};
}

function verifierCapaciteReservation(
	nombrePersonnes: number,
	capacite: number,
): ErreurReservation | null {
	if (nombrePersonnes <= capacite) return null;
	return {
		code: "capacite",
		champ: "nombrePersonnes",
		message: `La capacité maximale de cette salle est de ${capacite} ${capacite === 1 ? "personne" : "personnes"}.`,
	};
}

export function validateReservation(
	demande: ReservationSaisie,
	salle:
		| {
				id: string;
				type: TypeSalle;
				active: boolean;
				capacite: number;
				tarifHoraireMillimes: number | null;
				tarifJournalierMillimes: number | null;
		  }
		| undefined,
	reservationsConfirmees: readonly Creneau[],
): ErreurReservation[] {
	if (!salle?.active) {
		return [
			{
				code: "salle-indisponible",
				champ: "salleId",
				message: "Cette salle n’est pas disponible à la réservation.",
			},
		];
	}

	if (!aUnTarif(salle)) {
		return [
			{
				code: "tarif-manquant",
				champ: "salleId",
				message:
					"Cette salle n’a pas encore de tarif défini et ne peut pas être réservée.",
			},
		];
	}

	const erreurCompatibilite = verifierCompatibiliteNatureSalle(
		demande.nature,
		salle.type,
	);
	if (erreurCompatibilite) {
		return [erreurCompatibilite];
	}

	const erreurCapacite = verifierCapaciteReservation(
		demande.nombrePersonnes,
		salle.capacite,
	);
	if (erreurCapacite) return [erreurCapacite];

	if (
		reservationsConfirmees.some((creneau) =>
			creneauxSeChevauchent(demande, creneau),
		)
	) {
		return [
			{
				code: "chevauchement",
				message: "Cette salle est déjà réservée sur ce créneau",
			},
		];
	}

	if (
		reservationsConfirmees.some((creneau) =>
			creneauxEnConflit(demande, creneau),
		)
	) {
		return [
			{
				code: "tampon",
				message: `Respectez un temps tampon de ${tempsTamponMinutes} minutes entre deux réservations de cette salle.`,
			},
		];
	}

	return [];
}
