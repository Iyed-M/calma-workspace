import { redirect } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import {
	getRequestHeaders,
	setResponseHeader,
} from "@tanstack/react-start/server";
import { and, asc, eq } from "drizzle-orm";
import { db } from "#/db/index.ts";
import { user } from "#/db/schema-auth.ts";
import { reservation } from "#/db/schema-reservations.ts";
import { salle } from "#/db/schema-salles.ts";
import { dateDuCentre, enMinutes } from "#/domain/disponibilites.ts";
import {
	minuteFermeture,
	minuteOuverture,
} from "#/domain/parametres-centre.ts";
import {
	calculerTauxOccupation,
	saisieDatePlanningSchema,
} from "#/domain/planning.ts";
import { verifierAccesEspace } from "./acces-espace.server.ts";

export const chargerPlanningJour = createServerFn({ method: "GET" })
	.validator(saisieDatePlanningSchema.partial())
	.handler(async ({ data }) => {
		setResponseHeader("Cache-Control", "no-store");
		const acces = await verifierAccesEspace(getRequestHeaders(), "agent-suivi");
		if (acces.statut === 401) throw redirect({ to: "/connexion" });
		if (acces.statut === 403) throw new Response(null, { status: 403 });

		const date = data.date ?? dateDuCentre();
		const lignes = await db
			.select({
				salle: { id: salle.id, nom: salle.nom },
				reservation: {
					id: reservation.id,
					debut: reservation.debut,
					fin: reservation.fin,
					nature: reservation.nature,
					nombrePersonnes: reservation.nombrePersonnes,
					statutPaiement: reservation.statutPaiement,
				},
				client: user.name,
			})
			.from(salle)
			.leftJoin(
				reservation,
				and(
					eq(reservation.salleId, salle.id),
					eq(reservation.date, date),
					eq(reservation.statut, "confirmee"),
				),
			)
			.leftJoin(user, eq(user.id, reservation.clientId))
			.where(eq(salle.active, true))
			.orderBy(
				asc(salle.nom),
				asc(salle.id),
				asc(reservation.debut),
				asc(reservation.id),
			);

		type Ligne = (typeof lignes)[number];
		type ReservationPlanning = NonNullable<Ligne["reservation"]> & {
			client: Ligne["client"];
		};
		const salles = new Map<
			string,
			Ligne["salle"] & { reservations: ReservationPlanning[] }
		>();
		for (const ligne of lignes) {
			let planningSalle = salles.get(ligne.salle.id);
			if (!planningSalle) {
				planningSalle = { ...ligne.salle, reservations: [] };
				salles.set(ligne.salle.id, planningSalle);
			}
			if (ligne.reservation) {
				planningSalle.reservations.push({
					...ligne.reservation,
					client: ligne.client,
				});
			}
		}

		return {
			date,
			salles: Array.from(salles.values(), (salle) => {
				const minutesReservees = salle.reservations.reduce(
					(total, { debut, fin }) => total + enMinutes(fin) - enMinutes(debut),
					0,
				);
				return {
					...salle,
					tauxOccupation: calculerTauxOccupation(
						minutesReservees / 60,
						(minuteFermeture - minuteOuverture) / 60,
					),
				};
			}),
		};
	});
