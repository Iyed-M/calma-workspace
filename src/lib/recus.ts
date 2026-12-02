import { notFound, redirect } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import {
	getRequestHeaders,
	setResponseHeader,
} from "@tanstack/react-start/server";
import { z } from "zod";
import { lireRecuAutorise } from "./recus.server.ts";

export const chargerRecu = createServerFn({ method: "GET" })
	.validator(z.string())
	.handler(async ({ data }) => {
		setResponseHeader("Cache-Control", "no-store");
		const resultat = await lireRecuAutorise(getRequestHeaders(), data);
		if (resultat.statut === 401) throw redirect({ to: "/connexion" });
		if (resultat.statut !== 200) throw notFound();
		return resultat;
	});
