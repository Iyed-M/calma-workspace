import { createServerFn } from "@tanstack/react-start";
import {
	getRequestHeaders,
	setResponseHeader,
} from "@tanstack/react-start/server";
import { eq } from "drizzle-orm";
import { db } from "#/db/index.ts";
import { reservation } from "#/db/schema-reservations.ts";
import { salle } from "#/db/schema-salles.ts";
import { dateDuCentre } from "#/domain/disponibilites.ts";
import {
	creerReservationSchema,
	type ErreurReservation,
	type ReservationSaisie,
	verifierCompatibiliteNatureSalle,
} from "#/domain/reservation.ts";
import { verifierAccesEspace } from "./acces-espace.server.ts";

export type ResultatConfirmationReservation =
	| { ok: true; reservationId: string; statut: "confirmee" }
	| { ok: false; erreurs: ErreurReservation[] };

export const confirmerReservation = createServerFn({ method: "POST" })
	.validator((saisie: ReservationSaisie) =>
		creerReservationSchema(dateDuCentre()).safeParse(saisie),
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
					code: "validation",
					message: issue.message,
					champ: issue.path[0] as keyof ReservationSaisie | undefined,
				})),
			};
		}

		const demande = data.data;
		const [salleTrouvee] = await db
			.select()
			.from(salle)
			.where(eq(salle.id, demande.salleId));

		if (!salleTrouvee || !salleTrouvee.active) {
			return {
				ok: false,
				erreurs: [
					{
						code: "salle-indisponible",
						champ: "salleId",
						message: "Cette salle n’est pas disponible à la réservation.",
					},
				],
			};
		}

		const erreurCompatibilite = verifierCompatibiliteNatureSalle(
			demande.nature,
			salleTrouvee.type,
		);
		if (erreurCompatibilite) {
			return { ok: false, erreurs: [erreurCompatibilite] };
		}

		const [creee] = await db
			.insert(reservation)
			.values({
				salleId: demande.salleId,
				clientId: acces.utilisateur.id,
				date: demande.date,
				debut: demande.debut,
				fin: demande.fin,
				nature: demande.nature,
				nombrePersonnes: demande.nombrePersonnes,
				statut: "confirmee",
			})
			.returning({ id: reservation.id, statut: reservation.statut });

		return {
			ok: true,
			reservationId: creee.id,
			statut: creee.statut,
		};
	});
