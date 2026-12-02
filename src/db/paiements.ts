import { and, asc, eq, sql } from "drizzle-orm";
import {
	determinerMontantPaiement,
	type ModePaiement,
} from "#/domain/paiement.ts";
import { db } from "./index.ts";
import { user } from "./schema-auth.ts";
import { paiement } from "./schema-paiements.ts";
import { reservation } from "./schema-reservations.ts";
import { salle } from "./schema-salles.ts";

const creneau = {
	id: reservation.id,
	date: reservation.date,
	debut: reservation.debut,
	fin: reservation.fin,
	nomSalle: salle.nom,
	prixMillimes: reservation.prixMillimes,
	statutPaiement: reservation.statutPaiement,
	paiementId: paiement.id,
};

export function rechercherReservationsPaiement(filtres: {
	nom?: string;
	date?: string;
}) {
	return db
		.select({
			...creneau,
			nomClient: user.name,
			clientId: reservation.clientId,
		})
		.from(reservation)
		.innerJoin(salle, eq(salle.id, reservation.salleId))
		.leftJoin(user, eq(user.id, reservation.clientId))
		.leftJoin(paiement, eq(paiement.reservationId, reservation.id))
		.where(
			and(
				eq(reservation.statut, "confirmee"),
				filtres.nom
					? sql`strpos(lower(${user.name}), lower(${filtres.nom})) > 0`
					: undefined,
				filtres.date ? eq(reservation.date, filtres.date) : undefined,
			),
		)
		.orderBy(
			asc(reservation.date),
			asc(reservation.debut),
			asc(reservation.id),
		);
}

export function chercherReservationsClient(clientId: string) {
	return db
		.select(creneau)
		.from(reservation)
		.innerJoin(salle, eq(salle.id, reservation.salleId))
		.leftJoin(paiement, eq(paiement.reservationId, reservation.id))
		.where(
			and(
				eq(reservation.clientId, clientId),
				eq(reservation.statut, "confirmee"),
			),
		)
		.orderBy(
			asc(reservation.date),
			asc(reservation.debut),
			asc(reservation.id),
		);
}

export function encaisserReservation(
	reservationId: string,
	mode: ModePaiement,
	agent: { id: string; name: string },
) {
	return db.transaction(
		async (tx) => {
			// Le verrou sur la réservation sérialise deux encaissements simultanés.
			const [aEncaisser] = await tx
				.select({
					clientId: reservation.clientId,
					prixMillimes: reservation.prixMillimes,
					statut: reservation.statut,
					statutPaiement: reservation.statutPaiement,
					nomClient: user.name,
					nomSalle: salle.nom,
				})
				.from(reservation)
				.innerJoin(salle, eq(salle.id, reservation.salleId))
				.leftJoin(user, eq(user.id, reservation.clientId))
				.where(eq(reservation.id, reservationId))
				.for("update", { of: reservation });

			if (!aEncaisser) return { ok: false, motif: "introuvable" } as const;
			const montant = determinerMontantPaiement(aEncaisser);
			if (!montant.ok) return montant;
			if (aEncaisser.nomClient === null) {
				return { ok: false, motif: "non-encaissable" } as const;
			}

			const [recu] = await tx
				.insert(paiement)
				.values({
					reservationId,
					numeroRecu: `RECU-${reservationId.toUpperCase()}`,
					montantMillimes: montant.montantMillimes,
					mode,
					agentId: agent.id,
					nomClient: aEncaisser.nomClient,
					nomSalle: aEncaisser.nomSalle,
					nomAgent: agent.name,
				})
				.returning({ paiementId: paiement.id });

			await tx
				.update(reservation)
				.set({ statutPaiement: "payee" })
				.where(eq(reservation.id, reservationId));
			return { ok: true, paiementId: recu.paiementId } as const;
		},
		{ isolationLevel: "read committed" },
	);
}
