import { createMiddleware, createServerFn } from "@tanstack/react-start";
import { getRequestHeaders } from "@tanstack/react-start/server";
import { z } from "zod";
import {
	changerStatutSalle,
	definirTarifSalle,
	enregistrerSalle,
	listerSalles,
} from "#/db/salles.ts";
import { salleSchema } from "#/domain/salle.ts";
import { tarifSchema } from "#/domain/tarification.ts";
import { verifierAccesEspace } from "./acces-espace.server.ts";

const verifierGerant = createMiddleware({ type: "function" }).server(
	async ({ next }) => {
		const acces = await verifierAccesEspace(getRequestHeaders(), "gerant");
		if (acces.statut !== 200)
			throw new Response(null, { status: acces.statut });
		return next();
	},
);

export const chargerGestionSalles = createServerFn({ method: "GET" })
	.middleware([verifierGerant])
	.handler(() => listerSalles());

export const enregistrerGestionSalle = createServerFn({ method: "POST" })
	.middleware([verifierGerant])
	.validator(z.object({ id: z.uuid().optional(), saisie: salleSchema }))
	.handler(({ data }) => enregistrerSalle(data.saisie, data.id));

export const changerStatutGestionSalle = createServerFn({ method: "POST" })
	.middleware([verifierGerant])
	.validator(z.object({ id: z.uuid(), active: z.boolean() }))
	.handler(({ data }) => changerStatutSalle(data.id, data.active));

export const definirTarifGestionSalle = createServerFn({ method: "POST" })
	.middleware([verifierGerant])
	.validator(z.object({ id: z.uuid(), saisie: tarifSchema }))
	.handler(({ data }) => definirTarifSalle(data.id, data.saisie));
