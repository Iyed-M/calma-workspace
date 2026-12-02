import { createServerFn } from "@tanstack/react-start";
import {
	getRequestHeaders,
	setResponseHeader,
} from "@tanstack/react-start/server";
import {
	chercherReservationsClient,
	encaisserReservation,
	rechercherReservationsPaiement,
} from "#/db/paiements.ts";
import { regrouperMesReservations } from "#/domain/mes-reservations.ts";
import { paiementSchema, recherchePaiementSchema } from "#/domain/paiement.ts";
import { verifierAccesEspace } from "./acces-espace.server.ts";

export const rechercherPaiements = createServerFn({ method: "GET" })
	.validator(recherchePaiementSchema)
	.handler(async ({ data }) => {
		setResponseHeader("Cache-Control", "no-store");
		const acces = await verifierAccesEspace(
			getRequestHeaders(),
			"agent-paiement",
		);
		if (acces.statut !== 200)
			throw new Response(null, { status: acces.statut });
		return rechercherReservationsPaiement(data);
	});

export const enregistrerPaiement = createServerFn({ method: "POST" })
	.validator(paiementSchema)
	.handler(async ({ data }) => {
		setResponseHeader("Cache-Control", "no-store");
		const acces = await verifierAccesEspace(
			getRequestHeaders(),
			"agent-paiement",
		);
		if (acces.statut !== 200)
			throw new Response(null, { status: acces.statut });
		return encaisserReservation(
			data.reservationId,
			data.mode,
			acces.utilisateur,
		);
	});

export const chargerMesReservations = createServerFn({ method: "GET" }).handler(
	async () => {
		setResponseHeader("Cache-Control", "no-store");
		const acces = await verifierAccesEspace(getRequestHeaders(), "client");
		if (acces.statut !== 200)
			throw new Response(null, { status: acces.statut });
		const reservations = await chercherReservationsClient(acces.utilisateur.id);
		return regrouperMesReservations(reservations, new Date());
	},
);
