import { randomUUID } from "node:crypto";
import { setTimeout } from "node:timers/promises";
import {
	type APIRequestContext,
	expect,
	type Page,
	test,
} from "@playwright/test";
import { hashPassword } from "better-auth/crypto";
import { eq, inArray, like } from "drizzle-orm";
import { db } from "../src/db/index.ts";
import { initialiserPersonnel } from "../src/db/personnel.ts";
import { listerSallesActives } from "../src/db/salles.ts";
import { account, user } from "../src/db/schema-auth.ts";
import { salle } from "../src/db/schema-salles.ts";
import { evidence } from "./evidence.ts";

const prefixe = `S7-${randomUUID().slice(0, 8)}`;
const emailGerant = `gerant-${prefixe.toLowerCase()}@calma.test`;
const emailClient = `client-${prefixe.toLowerCase()}@calma.test`;
const motDePasse = `E2E-${randomUUID()}`;
const chemin = "/gestion/salles";
let cookiesGerant: Awaited<
	ReturnType<APIRequestContext["storageState"]>
>["cookies"];

async function ouvrirSession(
	request: APIRequestContext,
	email: string,
	origin: string,
) {
	const envoyer = () =>
		request.post("/api/auth/sign-in/email", {
			headers: { Origin: origin },
			data: { email, password: motDePasse },
		});
	let reponse = await envoyer();
	if (reponse.status() === 429) {
		const secondes = Number(reponse.headers()["x-retry-after"]);
		expect(secondes).toBeGreaterThan(0);
		await setTimeout(secondes * 1000 + 250);
		reponse = await envoyer();
	}
	expect(reponse.status()).toBe(200);
}

test.beforeAll(async ({ playwright, baseURL }) => {
	if (!baseURL) throw new Error("Configurez la baseURL Playwright.");
	await initialiserPersonnel([
		{ nom: "Gérant de test", email: emailGerant, role: "gerant", motDePasse },
	]);
	const id = randomUUID();
	const password = await hashPassword(motDePasse);
	await db.transaction(async (tx) => {
		await tx
			.insert(user)
			.values({ id, name: "Client de test", email: emailClient });
		await tx.insert(account).values({
			id: randomUUID(),
			userId: id,
			accountId: id,
			providerId: "credential",
			password,
		});
	});
	const request = await playwright.request.newContext({ baseURL });
	try {
		await ouvrirSession(request, emailGerant, baseURL);
		cookiesGerant = (await request.storageState()).cookies;
	} finally {
		await request.dispose();
	}
});

test.afterAll(async () => {
	await db.delete(salle).where(like(salle.nom, `%${prefixe}%`));
	await db.delete(user).where(inArray(user.email, [emailGerant, emailClient]));
});

async function ajouterFixture(nom: string, active = true) {
	const [resultat] = await db
		.insert(salle)
		.values({
			nom,
			type: "box-individuel",
			capacite: 1,
			equipements: ["wifi"],
			active,
		})
		.returning();
	return resultat;
}

async function ouvrirGestion(page: Page) {
	await page.context().addCookies(cookiesGerant);
	await page.goto(chemin);
	await expect(
		page.getByRole("heading", { name: "Gestion des salles" }),
	).toBeVisible();
}

function ligneSalle(page: Page, nom: string) {
	return page.getByRole("row").filter({
		has: page.getByRole("rowheader", { name: nom, exact: true }),
	});
}

test("AC1 — la liste affiche les informations et le statut des salles", async ({
	page,
}) => {
	const nom = `${prefixe} Box Jasmin`;
	const nomInactif = `${prefixe} Box Réserve`;
	await ajouterFixture(nom);
	await ajouterFixture(nomInactif, false);
	await ouvrirGestion(page);
	const ligne = ligneSalle(page, nom);
	for (const valeur of ["Box individuel", "1", "Wi-Fi", "Active"]) {
		await expect(
			ligne.getByRole("cell", { name: valeur, exact: true }),
		).toBeVisible();
	}
	await expect(
		ligneSalle(page, nomInactif).getByRole("cell", {
			name: "Inactive",
			exact: true,
		}),
	).toBeVisible();
	await evidence(page, "SCRUM-7", "AC1");
});

test("AC2 — la création conserve plusieurs équipements et refuse un nom déjà pris", async ({
	page,
}) => {
	const nom = `${prefixe} Carthage`;
	await ouvrirGestion(page);
	await page.getByRole("button", { name: "Ajouter une salle" }).click();
	await page.getByLabel("Nom", { exact: true }).fill(nom);
	await page.getByLabel("Type", { exact: true }).selectOption("salle-reunion");
	await page.getByLabel("Capacité").fill("5");
	await page.getByRole("checkbox", { name: "Wi-Fi" }).check();
	await page.getByRole("checkbox", { name: "Écran" }).check();
	await page.getByRole("button", { name: "Enregistrer" }).click();
	await expect(ligneSalle(page, nom).getByText("Wi-Fi, Écran")).toBeVisible();

	await page.getByRole("button", { name: "Ajouter une salle" }).click();
	await page.getByLabel("Nom", { exact: true }).fill(nom.toUpperCase());
	await page.getByRole("button", { name: "Enregistrer" }).click();
	await expect(page.getByRole("alert")).toHaveText(
		"Une salle porte déjà ce nom.",
	);
	await evidence(page, "SCRUM-7", "AC2");
});

test("AC3 — chaque type de salle applique sa limite de capacité", async ({
	page,
}) => {
	await ouvrirGestion(page);
	await page.getByRole("button", { name: "Ajouter une salle" }).click();
	await page.getByLabel("Nom", { exact: true }).fill(`${prefixe} Limites`);
	for (const [type, capacite, message] of [
		[
			"box-individuel",
			"2",
			"Un box individuel doit avoir une capacité de 1 place.",
		],
		[
			"salle-reunion",
			"1",
			"Une salle de réunion ou de formation doit avoir au moins 2 places.",
		],
		[
			"salle-formation",
			"1",
			"Une salle de réunion ou de formation doit avoir au moins 2 places.",
		],
	]) {
		await page.getByLabel("Type", { exact: true }).selectOption(type);
		await page.getByLabel("Capacité").fill(capacite);
		await page.getByRole("button", { name: "Enregistrer" }).click();
		await expect(page.getByRole("alert")).toHaveText(message);
	}
	await evidence(page, "SCRUM-7", "AC3");
});

test("AC4 — les modifications de la salle persistent après rechargement", async ({
	page,
}) => {
	const ancienne = await ajouterFixture(`${prefixe} Ancienne`);
	const nom = `${prefixe} Formation`;
	await ouvrirGestion(page);
	await ligneSalle(page, ancienne.nom)
		.getByRole("button", { name: "Modifier" })
		.click();
	await page.getByLabel("Nom", { exact: true }).fill(nom);
	await page
		.getByLabel("Type", { exact: true })
		.selectOption("salle-formation");
	await page.getByLabel("Capacité").fill("9");
	await page.getByRole("checkbox", { name: "Wi-Fi" }).uncheck();
	await page.getByRole("checkbox", { name: "Tableau blanc" }).check();
	await page.getByRole("button", { name: "Enregistrer" }).click();
	await expect(ligneSalle(page, nom)).toBeVisible();
	await page.reload();
	const ligne = ligneSalle(page, nom);
	for (const valeur of ["Salle de formation", "9", "Tableau blanc"]) {
		await expect(
			ligne.getByRole("cell", { name: valeur, exact: true }),
		).toBeVisible();
	}
	await expect(ligneSalle(page, ancienne.nom)).toHaveCount(0);
	await evidence(page, "SCRUM-7", "AC4");
});

test("AC5 — la recherche client exclut la salle inactive et la retrouve après réactivation", async ({
	page,
}) => {
	const fixture = await ajouterFixture(`${prefixe} Disponibilité`);
	await ouvrirGestion(page);
	const ligne = ligneSalle(page, fixture.nom);

	await ligne.getByRole("button", { name: "Désactiver", exact: true }).click();
	await expect(
		ligne.getByRole("cell", { name: "Inactive", exact: true }),
	).toBeVisible();
	expect(
		(await listerSallesActives()).some(({ id }) => id === fixture.id),
	).toBe(false);

	await ligne.getByRole("button", { name: "Réactiver", exact: true }).click();
	await expect(
		ligne.getByRole("cell", { name: "Active", exact: true }),
	).toBeVisible();
	expect(
		(await listerSallesActives()).some(({ id }) => id === fixture.id),
	).toBe(true);
	await evidence(page, "SCRUM-7", "AC5");
});

test("AC6 — la désactivation conserve la salle et son identifiant", async ({
	page,
}) => {
	const fixture = await ajouterFixture(`${prefixe} Historique`);
	await ouvrirGestion(page);
	const ligne = ligneSalle(page, fixture.nom);
	await ligne.getByRole("button", { name: "Désactiver", exact: true }).click();
	await expect(
		ligne.getByRole("cell", { name: "Inactive", exact: true }),
	).toBeVisible();
	const [resultat] = await db
		.select()
		.from(salle)
		.where(eq(salle.id, fixture.id));
	expect(resultat).toEqual({ ...fixture, active: false });
	await evidence(page, "SCRUM-7", "AC6");
});

test("AC7 — seul le gérant accède à la page et aux opérations serveur", async ({
	page,
	request,
	baseURL,
}) => {
	if (!baseURL) throw new Error("Configurez la baseURL Playwright.");
	const sansSession = await request.get(chemin, { maxRedirects: 0 });
	expect(sansSession.headers().location).toBe("/connexion");

	await ouvrirSession(request, emailClient, baseURL);
	expect((await request.get(chemin)).status()).toBe(403);

	const fixture = await ajouterFixture(`${prefixe} Accès`);
	await ouvrirGestion(page);
	await page.getByRole("button", { name: "Ajouter une salle" }).click();
	const nom = `${prefixe} Refusée`;
	await page.getByLabel("Nom", { exact: true }).fill(nom);

	await page.context().clearCookies();
	const posterSalle = () =>
		page.waitForResponse(
			(response) =>
				response.url().includes("/_serverFn/") &&
				response.request().method() === "POST",
		);
	const appelAnonyme = posterSalle();
	await page.getByRole("button", { name: "Enregistrer" }).click();
	expect((await appelAnonyme).status()).toBe(401);
	await expect(page.getByRole("alert")).toBeVisible();

	await page.context().addCookies((await request.storageState()).cookies);
	const appelClient = posterSalle();
	await page.getByRole("button", { name: "Enregistrer" }).click();
	expect((await appelClient).status()).toBe(403);
	await expect(page.getByRole("alert")).toBeVisible();
	await page.getByRole("button", { name: "Annuler" }).click();

	const changementClient = posterSalle();
	await ligneSalle(page, fixture.nom)
		.getByRole("button", { name: "Désactiver", exact: true })
		.click();
	expect((await changementClient).status()).toBe(403);
	await expect(
		ligneSalle(page, fixture.nom).getByRole("cell", {
			name: "Active",
			exact: true,
		}),
	).toBeVisible();
	expect(await db.select().from(salle).where(eq(salle.nom, nom))).toHaveLength(
		0,
	);
	const pageClient = await page.goto(chemin);
	expect(pageClient?.status()).toBe(403);
	await expect(page.getByText("Accès interdit")).toBeVisible();
	await evidence(page, "SCRUM-7", "AC7");
});
