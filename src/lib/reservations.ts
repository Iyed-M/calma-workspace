import { createServerFn } from "@tanstack/react-start";
import {
	getRequestHeaders,
	setResponseHeader,
} from "@tanstack/react-start/server";
import { and, eq } from "drizzle-orm";
import { db } from "#/db/index.ts";
import { reservation } from "#/db/schema-reservations.ts";
import { salle } from "#/db/schema-salles.ts";
import { dateDuCentre } from "#/domain/disponibilites.ts";
import {
	creerReservationSchema,
	type ErreurReservation,
	type ReservationSaisie,
	validateReservation,
} from "#/domain/reservation.ts";
import {
	aUnTarif,
	calculerDetailPrixReservation,
	type DetailPrixReservation,
	detailPrixReservationSchema,
} from "#/domain/tarification.ts";
import { verifierAccesEspace } from "./acces-espace.server.ts";

export type ResultatConfirmationReservation =
	| {
			ok: true;
			reservationId: string;
			statut: "confirmee";
			prixMillimes: number;
			typeTarif: DetailPrixReservation["typeTarif"];
	  }
	| { ok: false; erreurs: ErreurReservation[] }
	| { ok: false; nouveauPrix: DetailPrixReservation };

export const confirmerReservation = createServerFn({ method: "POST" })
	.validator(
		(
			saisie: ReservationSaisie & { prixAccepte: DetailPrixReservation | null },
		) =>
			creerReservationSchema(dateDuCentre())
				.safeExtend({ prixAccepte: detailPrixReservationSchema.nullable() })
				.safeParse(saisie),
	)
	.handler(async ({ data }): Promise<ResultatConfirmationReservation> => {
		setResponseHeader("Cache-Control", "no-store");
		const acces = await verifierAccesEspace(getRequestHeaders(), "client");
		if (acces.statut !== 200) {
			throw new Response(null, { status: acces.statut });
		}

		if (!data.success) {
			return {
				ok: false,
				erreurs: data.error.issues.map((issue) => ({
					code:
						issue.code === "custom" && issue.params?.code === "duree"
							? "duree"
							: "validation",
					message: issue.message,
					champ: issue.path[0] as keyof ReservationSaisie | undefined,
				})),
			};
		}

		const demande = data.data;
		return db.transaction(
			async (tx): Promise<ResultatConfirmationReservation> => {
				// Le verrou sérialise les confirmations de la même salle.
				const [salleTrouvee] = await tx
					.select()
					.from(salle)
					.where(eq(salle.id, demande.salleId))
					.for("update");

				const reservationsConfirmees = salleTrouvee?.active
					? await tx
							.select({
								date: reservation.date,
								debut: reservation.debut,
								fin: reservation.fin,
							})
							.from(reservation)
							.where(
								and(
									eq(reservation.salleId, demande.salleId),
									eq(reservation.date, demande.date),
									eq(reservation.statut, "confirmee"),
								),
							)
					: [];

				const erreurs = validateReservation(
					demande,
					salleTrouvee,
					reservationsConfirmees,
				);
				if (erreurs.length > 0 || !salleTrouvee || !aUnTarif(salleTrouvee)) {
					return { ok: false, erreurs };
				}

				const prixCourant = calculerDetailPrixReservation({
					debut: demande.debut,
					fin: demande.fin,
					tarifHoraireMillimes: salleTrouvee.tarifHoraireMillimes,
					tarifJournalierMillimes: salleTrouvee.tarifJournalierMillimes,
				});

				const { prixAccepte } = demande;
				if (
					!prixAccepte ||
					prixAccepte.prixMillimes !== prixCourant.prixMillimes ||
					prixAccepte.typeTarif !== prixCourant.typeTarif
				) {
					return { ok: false, nouveauPrix: prixCourant };
				}

				const [creee] = await tx
					.insert(reservation)
					.values({
						salleId: demande.salleId,
						clientId: acces.utilisateur.id,
						date: demande.date,
						debut: demande.debut,
						fin: demande.fin,
						nature: demande.nature,
						nombrePersonnes: demande.nombrePersonnes,
						...prixCourant,
						statut: "confirmee",
					})
					.returning({ id: reservation.id, statut: reservation.statut });

				return {
					ok: true,
					reservationId: creee.id,
					statut: creee.statut,
					...prixCourant,
				};
			},
			{ isolationLevel: "read committed" },
		);
	});
