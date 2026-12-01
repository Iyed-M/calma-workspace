import { randomUUID } from "node:crypto";
import { setTimeout } from "node:timers/promises";
import {
	type APIRequestContext,
	expect,
	type Page,
	test,
} from "@playwright/test";
import { hashPassword } from "better-auth/crypto";
import { eq } from "drizzle-orm";
import { db } from "../src/db/index.ts";
import { account, user } from "../src/db/schema-auth.ts";
import { evidence } from "./evidence.ts";

const identifiant = randomUUID();
const emailInitial = `client-profil-${identifiant}@calma.test`;
const motDePasse = `Test-${identifiant}`;
const profilInitial = {
	nom: "Ben Ali",
	prenom: "Sami",
	telephone: "+216 20 123 456",
	profil: "etudiant" as const,
};

let cookies: Awaited<ReturnType<APIRequestContext["storageState"]>>["cookies"];

async function ouvrirProfil(page: Page) {
	await page.context().addCookies(cookies);
	await page.goto("/espace-client");
	await page.getByRole("link", { name: "Mon profil", exact: true }).click();
	await expect(page).toHaveURL(/\/espace-client\/profil$/);
}

test.beforeAll(async ({ playwright, baseURL }) => {
	if (!baseURL) throw new Error("Configurez la baseURL Playwright.");
	const password = await hashPassword(motDePasse);
	await db.transaction(async (tx) => {
		await tx.insert(user).values({
			id: identifiant,
			name: `${profilInitial.prenom} ${profilInitial.nom}`,
			nom: profilInitial.nom,
			prenom: profilInitial.prenom,
			email: emailInitial,
			telephone: profilInitial.telephone,
			profil: profilInitial.profil,
		});
		await tx.insert(account).values({
			id: randomUUID(),
			userId: identifiant,
			accountId: identifiant,
			providerId: "credential",
			password,
		});
	});

	const session = await playwright.request.newContext({ baseURL });
	try {
		const connecter = () =>
			session.post("/api/auth/sign-in/email", {
				headers: { Origin: baseURL },
				data: { email: emailInitial, password: motDePasse },
			});
		let reponse = await connecter();
		if (reponse.status() === 429) {
			const secondes = Number(reponse.headers()["x-retry-after"]);
			expect(secondes).toBeGreaterThan(0);
			await setTimeout(secondes * 1000 + 250);
			reponse = await connecter();
		}
		expect(reponse.status()).toBe(200);
		cookies = (await session.storageState()).cookies;
	} finally {
		await session.dispose();
	}
});

test.afterAll(async () => {
	await db.delete(user).where(eq(user.id, identifiant));
});

test("AC1 — le client voit ses informations actuelles pré-remplies", async ({
	page,
}) => {
	await ouvrirProfil(page);
	await expect(page.getByLabel("Email", { exact: true })).toHaveValue(
		emailInitial,
	);
	await expect(page.getByLabel("Nom", { exact: true })).toHaveValue(
		profilInitial.nom,
	);
	await expect(page.getByLabel("Prénom", { exact: true })).toHaveValue(
		profilInitial.prenom,
	);
	await expect(page.getByLabel("Téléphone", { exact: true })).toHaveValue(
		profilInitial.telephone,
	);
	await expect(page.getByLabel("Type de profil", { exact: true })).toHaveValue(
		profilInitial.profil,
	);
	await evidence(page, "SCRUM-21", "AC1");
});

test("AC2 — les règles de validation de l’inscription s’appliquent aux champs modifiables", async ({
	page,
}) => {
	await ouvrirProfil(page);
	await page.getByLabel("Nom", { exact: true }).fill("   ");
	await page.getByLabel("Téléphone", { exact: true }).fill("123");
	await page
		.getByRole("button", { name: "Enregistrer les modifications", exact: true })
		.click();

	await expect(page.getByText("Saisissez votre nom.")).toBeVisible();
	await expect(
		page.getByText("Saisissez un numéro de téléphone valide."),
	).toBeVisible();

	const [enBase] = await db
		.select({ nom: user.nom, telephone: user.telephone })
		.from(user)
		.where(eq(user.id, identifiant));
	expect(enBase).toEqual({
		nom: profilInitial.nom,
		telephone: profilInitial.telephone,
	});
	await evidence(page, "SCRUM-21", "AC2");
});

test("AC3 — l’email n’est pas modifiable ni par l’interface ni côté serveur", async ({
	page,
	request,
}) => {
	await ouvrirProfil(page);
	const champEmail = page.getByLabel("Email", { exact: true });
	await expect(champEmail).toBeDisabled();
	await expect(champEmail).toHaveAttribute("readonly", "");
	await evidence(page, "SCRUM-21", "AC3");

	await page.route("**/_serverFn/**", (route) => route.abort());
	const [requete] = await Promise.all([
		page.waitForRequest(
			(req) =>
				new URL(req.url()).pathname.startsWith("/_serverFn/") &&
				req.method() === "POST",
		),
		page
			.getByRole("button", {
				name: "Enregistrer les modifications",
				exact: true,
			})
			.click(),
	]);

	const corps = requete.postData();
	if (!corps) throw new Error("Corps de requête manquant.");
	const payload = JSON.parse(corps);
	payload.data = { ...payload.data, email: "pirate@example.com" };

	const headers = requete.headers();
	const cookieHeader = cookies
		.map(({ name, value }) => `${name}=${value}`)
		.join("; ");
	const reponse = await request.post(requete.url(), {
		headers: {
			"content-type": headers["content-type"],
			"x-tsr-serverfn": headers["x-tsr-serverfn"],
			accept: headers.accept,
			origin: new URL(requete.url()).origin,
			cookie: cookieHeader,
		},
		data: JSON.stringify(payload),
	});
	expect(reponse.status()).toBe(200);

	const [enBase] = await db
		.select({ email: user.email })
		.from(user)
		.where(eq(user.id, identifiant));
	expect(enBase.email).toBe(emailInitial);
});

test("AC4 — la confirmation s’affiche et les nouvelles valeurs persistent après rechargement", async ({
	page,
}) => {
	await ouvrirProfil(page);
	await page.getByLabel("Nom", { exact: true }).fill("Trabelsi");
	await page.getByLabel("Prénom", { exact: true }).fill("Amira");
	await page.getByLabel("Téléphone", { exact: true }).fill("+216 55 987 654");
	await page
		.getByLabel("Type de profil", { exact: true })
		.selectOption("developpeur");

	await page
		.getByRole("button", { name: "Enregistrer les modifications", exact: true })
		.click();

	await expect(
		page.getByRole("status").filter({ hasText: "Profil mis à jour." }),
	).toBeVisible();
	await evidence(page, "SCRUM-21", "AC4");

	await page.reload();
	await expect(page.getByLabel("Nom", { exact: true })).toHaveValue("Trabelsi");
	await expect(page.getByLabel("Prénom", { exact: true })).toHaveValue("Amira");
	await expect(page.getByLabel("Téléphone", { exact: true })).toHaveValue(
		"+216 55 987 654",
	);
	await expect(page.getByLabel("Type de profil", { exact: true })).toHaveValue(
		"developpeur",
	);

	const [enBase] = await db
		.select({
			name: user.name,
			nom: user.nom,
			prenom: user.prenom,
			telephone: user.telephone,
			profil: user.profil,
		})
		.from(user)
		.where(eq(user.id, identifiant));
	expect(enBase).toEqual({
		name: "Amira Trabelsi",
		nom: "Trabelsi",
		prenom: "Amira",
		telephone: "+216 55 987 654",
		profil: "developpeur",
	});
});
