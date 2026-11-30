import { z } from "zod";

export const roles = [
	"client",
	"gerant",
	"agent-suivi",
	"agent-paiement",
] as const;
export const roleSchema = z.enum(roles);
export type Role = z.infer<typeof roleSchema>;

export const profils = [
	"etudiant",
	"eleve",
	"developpeur",
	"entrepreneur",
] as const;

export const espaceDuRole = {
	client: "/espace-client",
	gerant: "/gestion/salles",
	"agent-suivi": "/planning",
	"agent-paiement": "/paiements",
} as const satisfies Record<Role, string>;

export const connexionSchema = z.object({
	email: z.string().trim().toLowerCase().pipe(z.email()),
	password: z.string().min(1),
});

export const messageIdentifiantsInvalides = "Email ou mot de passe incorrect";
