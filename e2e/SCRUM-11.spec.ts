import { randomUUID } from "node:crypto";
import { setTimeout } from "node:timers/promises";
import { type APIRequestContext, expect, test } from "@playwright/test";
import { hashPassword } from "better-auth/crypto";
import { eq, inArray, like } from "drizzle-orm";
import { db } from "../src/db/index.ts";
import { account, user } from "../src/db/schema-auth.ts";
import { reservation } from "../src/db/schema-reservations.ts";
import { salle } from "../src/db/schema-salles.ts";
import { ajouterJours, dateDuCentre } from "../src/domain/disponibilites.ts";
import { evidence } from "./evidence.ts";

const prefixe = `S11-${randomUUID().slice(0, 8)}`;
const emailClient = `client-${prefixe.toLowerCase()}@calma.test`;
const clientId = randomUUID();
const motDePasse = `E2E-${randomUUID()}`;
const salleIds: string[] = [];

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

async function ajouterSalleTarifee(nom: string) {
	const id = randomUUID();
	salleIds.push(id);
	await db.insert(salle).values({
		id,
		nom: `${nom} · ${prefixe}`,
		type: "salle-reunion",
		capacite: 6,
		equipements: ["wifi"],
		active: true,
		tarifHoraireMillimes: 5000,
		tarifJournalierMillimes: 30000,
	});
	return id;
}

async function ouvrirRecapitulatif(
	page: import("@playwright/test").Page,
	nomSalle: string,
	date: string,
	debut: string,
	fin: string,
) {
	await page.getByLabel("Date").fill(date);
	await page.getByLabel("Début").selectOption(debut);
	await page.getByLabel("Fin").selectOption(fin);
	await page.getByLabel("Nombre de personnes").fill("2");
	await page.getByRole("button", { name: "Rechercher" }).click();

	const carte = page.locator("li", { hasText: nomSalle });
	await expect(carte).toBeVisible();
	await carte.getByRole("button", { name: "Réserver" }).click();
	const recap = page.getByRole("region", {
		name: "Récapitulatif de la réservation",
	});
	await expect(recap).toBeVisible();
	return recap;
}

test.beforeAll(async ({ playwright, baseURL }) => {
	if (!baseURL) throw new Error("Configurez la baseURL Playwright.");
	const password = await hashPassword(motDePasse);
	await db.transaction(async (tx) => {
		await tx.insert(user).values({
			id: clientId,
			name: "Client Prix",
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
		await tx.delete(user).where(eq(user.email, emailClient));
	});
});

test("AC1 — Le prix est calculé selon min(durée × tarif horaire, tarif journalier) par tranches de 30 minutes", async ({
	page,
}) => {
	const nom = `Salle AC1 · ${prefixe}`;
	await ajouterSalleTarifee("Salle AC1");

	await page.context().addCookies(cookiesClient);
	await page.goto("/espace-client");

	const recap = await ouvrirRecapitulatif(
		page,
		nom,
		ajouterJours(dateDuCentre(), 1),
		"10:00",
		"11:30",
	);
	await expect(recap).toContainText("7,500 TND");
	await evidence(page, "SCRUM-11", "AC1");
});

test("AC2 — Le récapitulatif avant validation affiche le prix et précise tarif horaire ou journalier", async ({
	page,
}) => {
	const nom = `Salle AC2 · ${prefixe}`;
	await ajouterSalleTarifee("Salle AC2");

	await page.context().addCookies(cookiesClient);
	await page.goto("/espace-client");

	const recap = await ouvrirRecapitulatif(
		page,
		nom,
		ajouterJours(dateDuCentre(), 2),
		"09:00",
		"16:00",
	);
	await expect(recap).toContainText("30,000 TND (tarif journalier)");
	await evidence(page, "SCRUM-11", "AC2");
});

test("AC3 — Le prix est enregistré avec la réservation au moment de la validation", async ({
	page,
}) => {
	const nom = `Salle AC3 · ${prefixe}`;
	const idSalle = await ajouterSalleTarifee("Salle AC3");

	await page.context().addCookies(cookiesClient);
	await page.goto("/espace-client");

	const recap = await ouvrirRecapitulatif(
		page,
		nom,
		ajouterJours(dateDuCentre(), 3),
		"10:00",
		"11:30",
	);
	await expect(recap).toContainText("7,500 TND (tarif horaire)");

	await page.getByLabel("Nature de la réservation").selectOption("reunion");
	await page.getByRole("button", { name: "Confirmer la réservation" }).click();
	await expect(page.getByText("Réservation confirmée")).toBeVisible();
	await evidence(page, "SCRUM-11", "AC3");

	const [enregistree] = await db
		.select({
			prixMillimes: reservation.prixMillimes,
			typeTarif: reservation.typeTarif,
		})
		.from(reservation)
		.where(eq(reservation.salleId, idSalle));
	expect(enregistree).toEqual({ prixMillimes: 7500, typeTarif: "horaire" });
});

test("AC4 — Le prix est affiché dans « Mes réservations »", async ({
	page,
}) => {
	const nom = `Salle AC4 · ${prefixe}`;
	await ajouterSalleTarifee("Salle AC4");

	await page.context().addCookies(cookiesClient);
	await page.goto("/espace-client");

	await ouvrirRecapitulatif(
		page,
		nom,
		ajouterJours(dateDuCentre(), 4),
		"09:00",
		"13:00",
	);
	await page.getByLabel("Nature de la réservation").selectOption("reunion");
	await page.getByRole("button", { name: "Confirmer la réservation" }).click();
	await expect(page.getByText("Réservation confirmée")).toBeVisible();

	await page.getByRole("link", { name: "Mes réservations" }).click();
	const fiche = page.locator("li", { hasText: nom });
	await expect(fiche).toBeVisible();
	await expect(fiche).toContainText("20,000 TND");
	await evidence(page, "SCRUM-11", "AC4");
});

test("AC5 — Exemples chiffrés (5 TND/h, 30 TND/j) : 1 h 30 → 7,500 TND ; 4 h → 20,000 TND ; 7 h → 30,000 TND", async ({
	page,
}) => {
	const nom = `Salle AC5 · ${prefixe}`;
	await ajouterSalleTarifee("Salle AC5");

	await page.context().addCookies(cookiesClient);
	await page.goto("/espace-client");
	const jour = ajouterJours(dateDuCentre(), 5);

	const recap1h30 = await ouvrirRecapitulatif(
		page,
		nom,
		jour,
		"10:00",
		"11:30",
	);
	await expect(recap1h30).toContainText("7,500 TND (tarif horaire)");

	const recap4h = await ouvrirRecapitulatif(page, nom, jour, "09:00", "13:00");
	await expect(recap4h).toContainText("20,000 TND (tarif horaire)");

	const recap7h = await ouvrirRecapitulatif(page, nom, jour, "09:00", "16:00");
	await expect(recap7h).toContainText("30,000 TND (tarif journalier)");
	await evidence(page, "SCRUM-11", "AC5");
});

test("Un changement de prix ou de type de tarif exige une nouvelle confirmation", async ({
	page,
}) => {
	const nom = `Salle tarif modifié · ${prefixe}`;
	const idSalle = await ajouterSalleTarifee("Salle tarif modifié");
	await page.context().addCookies(cookiesClient);
	await page.goto("/espace-client");
	const recap = await ouvrirRecapitulatif(
		page,
		nom,
		ajouterJours(dateDuCentre(), 3),
		"10:00",
		"11:30",
	);
	await expect(recap).toContainText("7,500 TND (tarif horaire)");
	await page.getByLabel("Nature de la réservation").selectOption("reunion");
	const confirmer = page.getByRole("button", {
		name: "Confirmer la réservation",
	});

	await db
		.update(salle)
		.set({ tarifHoraireMillimes: 10000 })
		.where(eq(salle.id, idSalle));
	await confirmer.click();
	await expect(recap).toContainText("15,000 TND (tarif horaire)");
	await expect(
		page.getByText("Le tarif a changé.", { exact: false }),
	).toBeVisible();

	await db
		.update(salle)
		.set({ tarifJournalierMillimes: 15000 })
		.where(eq(salle.id, idSalle));
	await confirmer.click();
	await expect(recap).toContainText("15,000 TND (tarif journalier)");
	await evidence(page, "SCRUM-11", "AC2-tarif-modifie");

	await confirmer.click();
	await expect(page.getByText("Réservation confirmée")).toBeVisible();
	await page.getByRole("link", { name: "Mes réservations" }).click();
	await expect(page.locator("li", { hasText: nom })).toContainText(
		"15,000 TND",
	);
});
