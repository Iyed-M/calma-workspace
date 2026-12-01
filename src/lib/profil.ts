import { createServerFn } from "@tanstack/react-start";
import {
	getRequestHeaders,
	setResponseHeader,
} from "@tanstack/react-start/server";
import { eq } from "drizzle-orm";
import { db } from "#/db/index.ts";
import { user } from "#/db/schema-auth.ts";
import {
	type ProfilClient,
	type ProfilClientSaisie,
	profilClientSchema,
} from "#/domain/profil.ts";
import { verifierAccesEspace } from "./acces-espace.server.ts";

export type ResultatModificationProfil =
	| { statut: "ok"; profil: ProfilClient }
	| {
			statut: "invalide";
			erreurs: Partial<Record<keyof ProfilClientSaisie, string[]>>;
	  };

export const chargerProfilClient = createServerFn({ method: "GET" }).handler(
	async (): Promise<ProfilClient> => {
		setResponseHeader("Cache-Control", "no-store");
		const acces = await verifierAccesEspace(getRequestHeaders(), "client");
		if (acces.statut !== 200) {
			throw new Response(null, { status: acces.statut });
		}

		const [compte] = await db
			.select({
				nom: user.nom,
				prenom: user.prenom,
				email: user.email,
				telephone: user.telephone,
				profil: user.profil,
			})
			.from(user)
			.where(eq(user.id, acces.utilisateur.id));

		if (!compte) {
			throw new Response(null, { status: 404 });
		}

		return {
			nom: compte.nom ?? "",
			prenom: compte.prenom ?? "",
			email: compte.email,
			telephone: compte.telephone ?? "",
			profil: compte.profil ?? "etudiant",
		};
	},
);

export const modifierProfilClient = createServerFn({ method: "POST" })
	.validator((saisie: ProfilClientSaisie) =>
		profilClientSchema.safeParse(saisie),
	)
	.handler(async ({ data }): Promise<ResultatModificationProfil> => {
		setResponseHeader("Cache-Control", "no-store");
		const acces = await verifierAccesEspace(getRequestHeaders(), "client");
		if (acces.statut !== 200) {
			throw new Response(null, { status: acces.statut });
		}

		if (!data.success) {
			return {
				statut: "invalide",
				erreurs: data.error.flatten().fieldErrors,
			};
		}

		const { nom, prenom, telephone, profil } = data.data;
		const [misAJour] = await db
			.update(user)
			.set({
				nom,
				prenom,
				telephone,
				profil,
				name: `${prenom} ${nom}`,
				updatedAt: new Date(),
			})
			.where(eq(user.id, acces.utilisateur.id))
			.returning({
				nom: user.nom,
				prenom: user.prenom,
				email: user.email,
				telephone: user.telephone,
				profil: user.profil,
			});

		return {
			statut: "ok",
			profil: {
				nom: misAJour.nom ?? nom,
				prenom: misAJour.prenom ?? prenom,
				email: misAJour.email,
				telephone: misAJour.telephone ?? telephone,
				profil: misAJour.profil ?? profil,
			},
		};
	});
