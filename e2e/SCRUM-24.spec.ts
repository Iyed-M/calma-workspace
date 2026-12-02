import { randomUUID } from "node:crypto";
import { setTimeout } from "node:timers/promises";
import { type APIRequestContext, expect, test } from "@playwright/test";
import { hashPassword } from "better-auth/crypto";
import { eq, inArray, like } from "drizzle-orm";
import { db } from "../src/db/index.ts";
import { initialiserPersonnel } from "../src/db/personnel.ts";
import { account, user } from "../src/db/schema-auth.ts";
import { reservation } from "../src/db/schema-reservations.ts";
import { salle } from "../src/db/schema-salles.ts";
import { ajouterJours, dateDuCentre } from "../src/domain/disponibilites.ts";
import { evidence } from "./evidence.ts";

const prefixe = `S24-${randomUUID().slice(0, 8)}`;
const emailGerant = `gerant-${prefixe.toLowerCase()}@calma.test`;
const emailClient = `client-${prefixe.toLowerCase()}@calma.test`;
const clientId = randomUUID();
const motDePasse = `E2E-${randomUUID()}`;
const salleIds: string[] = [];

let cookiesGerant: Awaited<
	ReturnType<APIRequestContext["storageState"]>
>["cookies"];
let cookiesClient: Awaited<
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
	return (await request.storageState()).cookies;
}

async function ajouterSalle(
	nom: string,
	tarifs?: { horaireMillimes: number; journalierMillimes: number },
) {
	const id = randomUUID();
	salleIds.push(id);
	await db.insert(salle).values({
		id,
		nom: `${nom} · ${prefixe}`,
		type: "salle-reunion",
		capacite: 6,
		equipements: ["wifi"],
		active: true,
		tarifHoraireMillimes: tarifs?.horaireMillimes ?? null,
		tarifJournalierMillimes: tarifs?.journalierMillimes ?? null,
	});
	return id;
}

test.beforeAll(async ({ playwright, baseURL }) => {
	if (!baseURL) throw new Error("Configurez la baseURL Playwright.");
	await initialiserPersonnel([
		{ nom: "Gérant Tarifs", email: emailGerant, role: "gerant", motDePasse },
	]);
	const password = await hashPassword(motDePasse);
	await db.transaction(async (tx) => {
		await tx.insert(user).values({
			id: clientId,
			name: "Client Tarifs",
			email: emailClient,
			profil: "etudiant",
		});
		await tx.insert(account).values({
			id: randomUUID(),
			userId: clientId,
			accountId: clientId,
			providerId: "credential",
			password,
		});
	});

	const reqGerant = await playwright.request.newContext({ baseURL });
	try {
		cookiesGerant = await ouvrirSession(reqGerant, emailGerant, baseURL);
	} finally {
		await reqGerant.dispose();
	}

	const reqClient = await playwright.request.newContext({ baseURL });
	try {
		cookiesClient = await ouvrirSession(reqClient, emailClient, baseURL);
	} finally {
		await reqClient.dispose();
	}
});

test.afterAll(async () => {
	await db.transaction(async (tx) => {
		if (salleIds.length > 0) {
			await tx
				.delete(reservation)
				.where(inArray(reservation.salleId, salleIds));
		}
		await tx.delete(salle).where(like(salle.nom, `%${prefixe}%`));
		await tx
			.delete(user)
			.where(inArray(user.email, [emailGerant, emailClient]));
	});
});

test("AC1 — Le gérant définit un tarif horaire et un tarif journalier strictement positifs en TND", async ({
	page,
}) => {
	const nom = `Salle AC1 · ${prefixe}`;
	await ajouterSalle("Salle AC1");

	await page.context().addCookies(cookiesGerant);
	await page.goto("/gestion/salles");

	const ligne = page.getByRole("row", { name: new RegExp(nom) });
	await expect(ligne).toContainText("Non défini");
	await ligne.getByRole("button", { name: "Tarifs" }).click();

	await page.getByLabel("Tarif horaire (TND)").fill("0");
	await page.getByLabel("Tarif journalier (TND)").fill("30");
	await page.getByRole("button", { name: "Enregistrer" }).click();
	await expect(
		page.getByText("Le tarif doit être strictement positif."),
	).toBeVisible();

	await page.getByLabel("Tarif horaire (TND)").fill("5");
	await page.getByLabel("Tarif journalier (TND)").fill("30");
	await page.getByRole("button", { name: "Enregistrer" }).click();

	await expect(ligne).toContainText("5,000 TND / h · 30,000 TND / j");
	await evidence(page, "SCRUM-24", "AC1");
});

test("AC2 — Le tarif journalier doit être inférieur à 8 × le tarif horaire", async ({
	page,
}) => {
	const nom = `Salle AC2 · ${prefixe}`;
	await ajouterSalle("Salle AC2");

	await page.context().addCookies(cookiesGerant);
	await page.goto("/gestion/salles");

	const ligne = page.getByRole("row", { name: new RegExp(nom) });
	await ligne.getByRole("button", { name: "Tarifs" }).click();

	await page.getByLabel("Tarif horaire (TND)").fill("5");
	await page.getByLabel("Tarif journalier (TND)").fill("40");
	await page.getByRole("button", { name: "Enregistrer" }).click();

	await expect(
		page.getByText(
			"Le tarif journalier doit être inférieur à 8 fois le tarif horaire.",
		),
	).toBeVisible();
	await evidence(page, "SCRUM-24", "AC2");
});

test("AC3 — Une salle sans tarif ne peut pas être réservée", async ({
	page,
}) => {
	const nomSansTarif = `Salle Sans Tarif · ${prefixe}`;
	const nomAvecTarif = `Salle Avec Tarif · ${prefixe}`;
	await ajouterSalle("Salle Sans Tarif");
	await ajouterSalle("Salle Avec Tarif", {
		horaireMillimes: 5000,
		journalierMillimes: 30000,
	});

	await page.context().addCookies(cookiesClient);
	await page.goto("/espace-client");

	const demain = ajouterJours(dateDuCentre(), 1);
	await page.getByLabel("Date").fill(demain);
	await page.getByLabel("Début").selectOption("10:00");
	await page.getByLabel("Fin").selectOption("11:00");
	await page.getByLabel("Nombre de personnes").fill("2");
	await page.getByRole("button", { name: "Rechercher" }).click();

	await expect(page.getByText(nomAvecTarif)).toBeVisible();
	await expect(page.getByText(nomSansTarif)).toHaveCount(0);
	await evidence(page, "SCRUM-24", "AC3");
});

test("AC4 — Un changement de tarif ne modifie pas le prix des réservations déjà enregistrées", async ({
	page,
}) => {
	const nom = `Salle AC4 · ${prefixe}`;
	const idSalle = await ajouterSalle("Salle AC4", {
		horaireMillimes: 5000,
		journalierMillimes: 30000,
	});

	await page.context().addCookies(cookiesClient);
	await page.goto("/espace-client");

	const demain = ajouterJours(dateDuCentre(), 2);
	await page.getByLabel("Date").fill(demain);
	await page.getByLabel("Début").selectOption("09:00");
	await page.getByLabel("Fin").selectOption("11:00");
	await page.getByLabel("Nombre de personnes").fill("2");
	await page.getByRole("button", { name: "Rechercher" }).click();

	const carte = page.locator("li", { hasText: nom });
	await expect(carte).toBeVisible();
	await carte.getByRole("button", { name: "Réserver" }).click();
	await page.getByLabel("Nature de la réservation").selectOption("reunion");
	await page.getByRole("button", { name: "Confirmer la réservation" }).click();
	await expect(page.getByText("Réservation confirmée")).toBeVisible();

	const [avant] = await db
		.select({ id: reservation.id, prixMillimes: reservation.prixMillimes })
		.from(reservation)
		.where(eq(reservation.salleId, idSalle));
	expect(avant?.prixMillimes).toBe(10000);

	await page.context().clearCookies();
	await page.context().addCookies(cookiesGerant);
	await page.goto("/gestion/salles");

	const ligne = page.getByRole("row", { name: new RegExp(nom) });
	await ligne.getByRole("button", { name: "Tarifs" }).click();
	await page.getByLabel("Tarif horaire (TND)").fill("8");
	await page.getByLabel("Tarif journalier (TND)").fill("50");
	await page.getByRole("button", { name: "Enregistrer" }).click();

	await expect(ligne).toContainText("8,000 TND / h · 50,000 TND / j");
	await evidence(page, "SCRUM-24", "AC4");

	const [apres] = await db
		.select({ prixMillimes: reservation.prixMillimes })
		.from(reservation)
		.where(eq(reservation.id, avant.id));
	expect(apres?.prixMillimes).toBe(10000);
});
