import { hashPassword } from "better-auth/crypto";
import { eq } from "drizzle-orm";
import type { Role } from "../domain/connexion.ts";
import { db } from "./index.ts";
import { account, user } from "./schema-auth.ts";

interface ComptePersonnel {
	nom: string;
	email: string;
	role: Exclude<Role, "client">;
	motDePasse: string;
}

export async function initialiserPersonnel(comptes: ComptePersonnel[]) {
	const comptesHaches = await Promise.all(
		comptes.map(async ({ motDePasse, ...compte }) => ({
			...compte,
			password: await hashPassword(motDePasse),
		})),
	);

	await db.transaction(async (tx) => {
		for (const { nom, email, role, password } of comptesHaches) {
			await tx
				.insert(user)
				.values({
					id: crypto.randomUUID(),
					name: nom,
					email,
					role,
					emailVerified: true,
				})
				.onConflictDoNothing({ target: user.email });

			const [utilisateur] = await tx
				.select({ id: user.id, role: user.role })
				.from(user)
				.where(eq(user.email, email));
			if (utilisateur?.role !== role) {
				throw new Error(`Le compte ${email} est déjà associé à un autre rôle.`);
			}

			await tx
				.insert(account)
				.values({
					id: crypto.randomUUID(),
					userId: utilisateur.id,
					accountId: utilisateur.id,
					providerId: "credential",
					password,
				})
				.onConflictDoNothing({
					target: [account.providerId, account.accountId],
				});
		}
	});
}
