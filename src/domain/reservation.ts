import { z } from "zod";
import {
	type Creneau,
	creerRechercheSallesSchema,
	creneauxSeChevauchent,
} from "./disponibilites.ts";
import { libellesTypeSalle, type typesSalle } from "./salle.ts";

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

export function creerReservationSchema(aujourdhui: string) {
	return creerRechercheSallesSchema(aujourdhui)
		.extend({
			salleId: z.uuid({ error: "Identifiant de salle invalide." }),
			nature: z.enum(naturesReservation, {
				error: "Choisissez une nature de réservation.",
			}),
		})
		.superRefine(({ nature, nombrePersonnes }, ctx) => {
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

export function validateReservation(
	demande: ReservationSaisie,
	salle:
		| { id: string; type: TypeSalle; active: boolean; capacite: number }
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

	const erreurCompatibilite = verifierCompatibiliteNatureSalle(
		demande.nature,
		salle.type,
	);
	if (erreurCompatibilite) {
		return [erreurCompatibilite];
	}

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

	return [];
}
