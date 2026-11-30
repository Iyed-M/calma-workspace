import { randomUUID } from "node:crypto";
import { expect, type Page, test } from "@playwright/test";
import { verifyPassword } from "better-auth/crypto";
import { eq, like } from "drizzle-orm";
import { db } from "../src/db/index.ts";
import { account, user } from "../src/db/schema-auth.ts";
import { evidence } from "./evidence.ts";

const prefixe = `s5-${randomUUID().slice(0, 8)}`;
const motDePasseValide = "Calma2026";

test.afterAll(async () => {
	await db.delete(user).where(like(user.email, `${prefixe}%`));
});

async function remplirInscription(
	page: Page,
	{
		nom = "Ben Ali",
		prenom = "Sami",
		email = `${prefixe}-client@calma.test`,
		telephone = "+216 20 123 456",
		dateNaissance = "2002-05-14",
		motDePasse = motDePasseValide,
		confirmationMotDePasse = motDePasseValide,
		profil = "etudiant",
	} = {},
) {
	await page.getByLabel("Nom", { exact: true }).fill(nom);
	await page.getByLabel("Prénom", { exact: true }).fill(prenom);
	await page.getByLabel("Email", { exact: true }).fill(email);
	await page.getByLabel("Téléphone", { exact: true }).fill(telephone);
	await page
		.getByLabel("Date de naissance", { exact: true })
		.fill(dateNaissance);
	await page.getByLabel("Mot de passe", { exact: true }).fill(motDePasse);
	await page
		.getByLabel("Confirmation du mot de passe", { exact: true })
		.fill(confirmationMotDePasse);
	await page.getByLabel("Type de profil", { exact: true }).selectOption(profil);
}

test("AC1 — le formulaire demande les huit champs et les quatre profils", async ({
	page,
}) => {
	await page.goto("/inscription");
	for (const libelle of [
		"Nom",
		"Prénom",
		"Email",
		"Téléphone",
		"Date de naissance",
		"Mot de passe",
		"Confirmation du mot de passe",
		"Type de profil",
	]) {
		await expect(page.getByLabel(libelle, { exact: true })).toBeVisible();
	}
	const options = await page
		.getByLabel("Type de profil", { exact: true })
		.getByRole("option")
		.allTextContents();
	expect(options.slice(1)).toEqual([
		"Étudiant",
		"Élève",
		"Développeur",
		"Entrepreneur",
	]);
	await evidence(page, "SCRUM-5", "AC1");
});

test("AC2 — un champ manquant ou invalide affiche un message sous le champ et ne crée pas le compte", async ({
	page,
}) => {
	const email = `${prefixe}-invalide@calma.test`;
	await page.goto("/inscription");
	await remplirInscription(page, { nom: "", email });
	await page.getByRole("button", { name: "Créer un compte" }).click();
	await expect(page.getByText("Saisissez votre nom.")).toBeVisible();
	expect(
		await db.select({ id: user.id }).from(user).where(eq(user.email, email)),
	).toHaveLength(0);
	await evidence(page, "SCRUM-5", "AC2");
});

test("AC3 — le mot de passe exige 8 caractères, lettre, chiffre et confirmation identique", async ({
	page,
}) => {
	await page.goto("/inscription");
	await remplirInscription(page, {
		email: `${prefixe}-mdp@calma.test`,
		motDePasse: "abcdefgh",
		confirmationMotDePasse: "Autre2026",
	});
	await page.getByRole("button", { name: "Créer un compte" }).click();
	await expect(
		page.getByText(
			"Le mot de passe doit contenir au moins une lettre et un chiffre.",
		),
	).toBeVisible();
	await expect(
		page.getByText("Les deux mots de passe doivent être identiques."),
	).toBeVisible();
	await evidence(page, "SCRUM-5", "AC3");
});

test("AC4 — un email déjà utilisé est refusé avec le message attendu", async ({
	page,
}) => {
	const email = `${prefixe}-doublon@calma.test`;
	await page.goto("/inscription");
	await remplirInscription(page, { email });
	await page.getByRole("button", { name: "Créer un compte" }).click();
	await expect(page).toHaveURL("/espace-client");

	await page.context().clearCookies();
	await page.goto("/inscription");
	await remplirInscription(page, { email: email.toUpperCase() });
	await page.getByRole("button", { name: "Créer un compte" }).click();
	await expect(page.getByRole("alert")).toHaveText(
		"Cet email est déjà utilisé",
	);
	await evidence(page, "SCRUM-5", "AC4");
});

test("AC5 — le mot de passe est stocké haché et jamais en clair", async ({
	page,
}) => {
	const email = `${prefixe}-hash@calma.test`;
	await page.goto("/inscription");
	await remplirInscription(page, { email, profil: "developpeur" });
	await page.getByRole("button", { name: "Créer un compte" }).click();
	await expect(page).toHaveURL("/espace-client");

	const [utilisateur] = await db
		.select({ id: user.id })
		.from(user)
		.where(eq(user.email, email));
	expect(utilisateur).toBeDefined();
	const [compte] = await db
		.select({ password: account.password })
		.from(account)
		.where(eq(account.userId, utilisateur.id));
	expect(compte?.password).toBeTruthy();
	expect(compte?.password).not.toBe(motDePasseValide);
	expect(
		await verifyPassword({
			hash: compte.password ?? "",
			password: motDePasseValide,
		}),
	).toBe(true);
});

test("AC6 — après une inscription réussie, le client est connecté et redirigé vers son espace client", async ({
	page,
}) => {
	const email = `${prefixe}-succes@calma.test`;
	await page.goto("/inscription");
	await remplirInscription(page, { email, profil: "entrepreneur" });
	await page.getByRole("button", { name: "Créer un compte" }).click();
	await expect(page).toHaveURL("/espace-client");
	await expect(
		page.getByRole("heading", { name: "Espace client" }),
	).toBeVisible();
	expect((await page.request.get("/api/espace/client")).status()).toBe(200);
	await evidence(page, "SCRUM-5", "AC6");
});
