import { createServerFn } from "@tanstack/react-start";
import { getRequestHeaders } from "@tanstack/react-start/server";
import { z } from "zod";
import { creerCompteClient } from "#/db/inscription.ts";
import { dateDuCentre } from "#/domain/disponibilites.ts";
import {
	creerInscriptionSchema,
	type InscriptionSaisie,
} from "#/domain/inscription.ts";
import { auth } from "./auth.ts";

export const inscrireClient = createServerFn({ method: "POST" })
	.validator((saisie: InscriptionSaisie) =>
		creerInscriptionSchema(dateDuCentre()).safeParse(saisie),
	)
	.handler(async ({ data }) => {
		if (!data.success) {
			return {
				statut: "invalide" as const,
				erreurs: z.flattenError(data.error).fieldErrors,
			};
		}

		const resultat = await creerCompteClient(data.data);
		if (resultat === "email-utilise") {
			return { statut: "email-utilise" as const };
		}

		await auth.api.signInEmail({
			body: {
				email: data.data.email,
				password: data.data.motDePasse,
			},
			headers: getRequestHeaders(),
		});

		return { statut: "ok" as const };
	});

export const chargerDateInscription = createServerFn({ method: "GET" }).handler(
	() => dateDuCentre(),
);
