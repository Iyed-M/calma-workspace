import { connexionSchema, espaceDuRole } from "./connexion.ts";

test.each([
	["client", "/espace-client"],
	["gerant", "/gestion/salles"],
	["agent-suivi", "/planning"],
	["agent-paiement", "/paiements"],
] as const)("AC1 — le rôle %s ouvre %s", (role, espace) => {
	expect(espaceDuRole[role]).toBe(espace);
});

test("AC2 — une adresse invalide ou un mot de passe vide est refusé", () => {
	expect(
		connexionSchema.safeParse({ email: "invalide", password: "secret" })
			.success,
	).toBe(false);
	expect(
		connexionSchema.safeParse({ email: "a@calma.test", password: "" }).success,
	).toBe(false);
});

test("AC2 — la connexion normalise l’adresse et conserve le mot de passe", () => {
	expect(
		connexionSchema.parse({
			email: " A@Calma.test ",
			password: " mot de passe ",
		}),
	).toEqual({
		email: "a@calma.test",
		password: " mot de passe ",
	});
});
