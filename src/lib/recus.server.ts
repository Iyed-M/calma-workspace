import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "#/db/index.ts";
import { paiement } from "#/db/schema-paiements.ts";
import { reservation } from "#/db/schema-reservations.ts";
import { auth } from "./auth.ts";

export async function lireRecuAutorise(headers: Headers, paiementId: string) {
	const session = await auth.api.getSession({ headers });
	if (!session) return { statut: 401 } as const;
	const { role, id } = session.user;
	if (role !== "client" && role !== "agent-paiement")
		return { statut: 403 } as const;
	if (!z.uuid().safeParse(paiementId).success) return { statut: 404 } as const;

	const [recu] = await db
		.select({
			numeroRecu: paiement.numeroRecu,
			payeLe: paiement.payeLe,
			nomClient: paiement.nomClient,
			nomSalle: paiement.nomSalle,
			date: reservation.date,
			debut: reservation.debut,
			fin: reservation.fin,
			montantMillimes: paiement.montantMillimes,
			mode: paiement.mode,
			nomAgent: paiement.nomAgent,
		})
		.from(paiement)
		.innerJoin(reservation, eq(reservation.id, paiement.reservationId))
		.where(
			and(
				eq(paiement.id, paiementId),
				role === "client" ? eq(reservation.clientId, id) : undefined,
			),
		);

	if (!recu) return { statut: 404 } as const;
	return { statut: 200, recu, role } as const;
}
