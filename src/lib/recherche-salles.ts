import { createServerFn } from "@tanstack/react-start";
import {
	getRequestHeaders,
	setResponseHeader,
} from "@tanstack/react-start/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "#/db/index.ts";
import { listerSallesActives } from "#/db/salles.ts";
import { reservation } from "#/db/schema-reservations.ts";
import {
	creerRechercheSallesSchema,
	dateDuCentre,
	filtrerSallesDisponibles,
	type RechercheSalles,
} from "#/domain/disponibilites.ts";
import { verifierAccesEspace } from "./acces-espace.server.ts";

export const rechercherSalles = createServerFn({ method: "POST" })
	.validator((saisie: RechercheSalles) =>
		creerRechercheSallesSchema(dateDuCentre()).safeParse(saisie),
	)
	.handler(async ({ data }) => {
		setResponseHeader("Cache-Control", "no-store");
		const acces = await verifierAccesEspace(getRequestHeaders(), "client");
		if (acces.statut !== 200) {
			throw new Response(null, { status: acces.statut });
		}
		if (!data.success) {
			return { erreurs: z.flattenError(data.error).fieldErrors };
		}

		const [salles, reservations] = await Promise.all([
			listerSallesActives(),
			db
				.select()
				.from(reservation)
				.where(
					and(
						eq(reservation.date, data.data.date),
						eq(reservation.statut, "confirmee"),
					),
				),
		]);
		return {
			salles: filtrerSallesDisponibles(salles, reservations, data.data),
		};
	});

export const chargerDateRecherche = createServerFn({ method: "GET" }).handler(
	() => dateDuCentre(),
);
