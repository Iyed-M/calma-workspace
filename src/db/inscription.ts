import { randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import type { InscriptionSaisie } from "../domain/inscription.ts";
import { db } from "./index.ts";
import { account, user } from "./schema-auth.ts";

export async function creerCompteClient(
	saisie: InscriptionSaisie,
): Promise<"ok" | "email-utilise"> {
	const id = randomUUID();
	const password = await hashPassword(saisie.motDePasse);

	try {
		await db.transaction(async (tx) => {
			await tx.insert(user).values({
				id,
				name: `${saisie.prenom} ${saisie.nom}`,
				nom: saisie.nom,
				prenom: saisie.prenom,
				email: saisie.email,
				telephone: saisie.telephone,
				dateNaissance: saisie.dateNaissance,
				role: "client",
				profil: saisie.profil,
				emailVerified: true,
			});
			await tx.insert(account).values({
				id: randomUUID(),
				userId: id,
				accountId: id,
				providerId: "credential",
				password,
			});
		});
		return "ok";
	} catch (erreur) {
		const cause = erreur instanceof Error ? erreur.cause : undefined;
		if (
			cause &&
			typeof cause === "object" &&
			"code" in cause &&
			cause.code === "23505"
		) {
			return "email-utilise";
		}
		throw erreur;
	}
}
