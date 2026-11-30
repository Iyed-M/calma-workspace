import { creerInscriptionSchema, libellesProfil } from "./inscription.ts";

const aujourdhui = "2026-11-30";
const schema = creerInscriptionSchema(aujourdhui);

const valide = {
	nom: "Ben Ali",
	prenom: "Sami",
	email: "Sami.BenAli@Example.com",
	telephone: "+216 20 123 456",
	dateNaissance: "2002-05-14",
	motDePasse: "Calma2026",
	confirmationMotDePasse: "Calma2026",
	profil: "etudiant" as const,
};

test("AC1 — le formulaire accepte les huit champs et les quatre profils", () => {
	expect(Object.keys(libellesProfil)).toEqual([
		"etudiant",
		"eleve",
		"developpeur",
		"entrepreneur",
	]);
	const resultat = schema.parse({
		...valide,
		nom: " Ben Ali ",
		prenom: " Sami ",
		email: " Sami@Example.com ",
	});
	expect(resultat.nom).toBe("Ben Ali");
	expect(resultat.prenom).toBe("Sami");
	expect(resultat.email).toBe("sami@example.com");
});

test.each([
	["nom", ""],
	["prenom", "   "],
	["email", "pas-un-email"],
	["telephone", "abc"],
	["dateNaissance", "2026-11-30"],
	["dateNaissance", "2027-01-01"],
	["motDePasse", ""],
	["confirmationMotDePasse", ""],
	["profil", "visiteur"],
])("AC2 — le champ %s invalide (%s) échoue avec une erreur sur ce champ", (champ, valeur) => {
	const resultat = schema.safeParse({ ...valide, [champ]: valeur });
	expect(resultat.success).toBe(false);
	if (!resultat.success) {
		expect(resultat.error.issues.some((issue) => issue.path[0] === champ)).toBe(
			true,
		);
	}
});

test.each([
	"Abc1234",
	"abcdefgh",
	"12345678",
])("AC3 — le mot de passe %s ne respecte pas la complexité requise", (motDePasse) => {
	const resultat = schema.safeParse({
		...valide,
		motDePasse,
		confirmationMotDePasse: motDePasse,
	});
	expect(resultat.success).toBe(false);
	if (!resultat.success) {
		expect(
			resultat.error.issues.some((issue) => issue.path[0] === "motDePasse"),
		).toBe(true);
	}
});

test("AC3 — une confirmation différente du mot de passe est refusée", () => {
	const resultat = schema.safeParse({
		...valide,
		confirmationMotDePasse: "Autre2026",
	});
	expect(resultat.success).toBe(false);
	if (!resultat.success) {
		expect(
			resultat.error.issues.some(
				(issue) => issue.path[0] === "confirmationMotDePasse",
			),
		).toBe(true);
	}
});
