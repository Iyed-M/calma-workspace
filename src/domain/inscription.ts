import { z } from "zod";
import { profils } from "./connexion.ts";

export const libellesProfil = {
	etudiant: "Étudiant",
	eleve: "Élève",
	developpeur: "Développeur",
	entrepreneur: "Entrepreneur",
} satisfies Record<(typeof profils)[number], string>;

export const messageEmailDejaUtilise = "Cet email est déjà utilisé";

export const champsProfilClient = {
	nom: z.string().trim().min(1, "Saisissez votre nom."),
	prenom: z.string().trim().min(1, "Saisissez votre prénom."),
	telephone: z
		.string()
		.trim()
		.refine(
			(valeur) =>
				/^\+?[\d\s-]+$/.test(valeur) &&
				valeur.replace(/\D/g, "").length >= 8 &&
				valeur.replace(/\D/g, "").length <= 15,
			"Saisissez un numéro de téléphone valide.",
		),
	profil: z.enum(profils, { error: "Choisissez un type de profil." }),
};

export function creerInscriptionSchema(aujourdhui: string) {
	return z
		.object({
			...champsProfilClient,
			email: z
				.string()
				.trim()
				.toLowerCase()
				.pipe(z.email({ error: "Saisissez une adresse email valide." })),
			dateNaissance: z.iso
				.date({ error: "Saisissez une date de naissance valide." })
				.refine(
					(date) => date < aujourdhui,
					"La date de naissance doit être dans le passé.",
				),
			motDePasse: z
				.string()
				.min(8, "Le mot de passe doit contenir au moins 8 caractères.")
				.refine(
					(valeur) => /[A-Za-z]/.test(valeur) && /\d/.test(valeur),
					"Le mot de passe doit contenir au moins une lettre et un chiffre.",
				),
			confirmationMotDePasse: z
				.string()
				.min(1, "Confirmez votre mot de passe."),
			profil: z.enum(profils, { error: "Choisissez un type de profil." }),
		})
		.refine(
			({ motDePasse, confirmationMotDePasse }) =>
				motDePasse === confirmationMotDePasse,
			{
				path: ["confirmationMotDePasse"],
				error: "Les deux mots de passe doivent être identiques.",
			},
		);
}

export type InscriptionSaisie = z.infer<
	ReturnType<typeof creerInscriptionSchema>
>;
