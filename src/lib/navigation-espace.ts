import { redirect } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { getRequestHeaders } from "@tanstack/react-start/server";
import { roleSchema } from "#/domain/connexion.ts";
import { verifierAccesEspace } from "./acces-espace.server.ts";

export const verifierNavigationEspace = createServerFn({ method: "GET" })
	.validator(roleSchema)
	.handler(async ({ data: role }) => {
		const acces = await verifierAccesEspace(getRequestHeaders(), role);
		if (acces.statut === 401) throw redirect({ to: "/connexion" });
		if (acces.statut === 403) throw new Error("Accès interdit");
	});
