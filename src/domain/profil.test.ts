import { profilClientSchema } from "./profil.ts";

const saisieValide = {
	nom: "Ben Ali",
	prenom: "Sami",
	telephone: "+216 20 123 456",
	profil: "etudiant" as const,
};

test("AC2 — accepte les quatre champs modifiables valides et nettoie les espaces", () => {
	const resultat = profilClientSchema.parse({
		nom: "  Trabelsi  ",
		prenom: "  Amira  ",
		telephone: "  +216 55 987 654  ",
		profil: "developpeur",
	});

	expect(resultat).toEqual({
		nom: "Trabelsi",
		prenom: "Amira",
		telephone: "+216 55 987 654",
		profil: "developpeur",
	});
});

test.each([
	["nom", "   ", "Saisissez votre nom."],
	["prenom", "", "Saisissez votre prénom."],
	["telephone", "123", "Saisissez un numéro de téléphone valide."],
	["telephone", "abc12345", "Saisissez un numéro de téléphone valide."],
	["profil", "gerant", "Choisissez un type de profil."],
] as const)("AC2 — refuse %s invalide (%s) avec le même message qu'à l'inscription", (champ, valeur, messageAttendu) => {
	const resultat = profilClientSchema.safeParse({
		...saisieValide,
		[champ]: valeur,
	});
	expect(resultat.success).toBe(false);
	if (!resultat.success) {
		expect(resultat.error.issues[0]?.path).toEqual([champ]);
		expect(resultat.error.issues[0]?.message).toBe(messageAttendu);
	}
});

test("AC3 — ignore un email éventuellement injecté dans la saisie", () => {
	const resultat = profilClientSchema.parse({
		...saisieValide,
		email: "pirate@example.com",
	});

	expect(resultat).toEqual(saisieValide);
	expect("email" in resultat).toBe(false);
});
