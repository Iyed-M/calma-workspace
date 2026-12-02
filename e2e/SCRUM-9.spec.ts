import { randomUUID } from "node:crypto";
import { setTimeout } from "node:timers/promises";
import {
	type APIRequestContext,
	expect,
	type Page,
	test,
} from "@playwright/test";
import { hashPassword } from "better-auth/crypto";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "../src/db/index.ts";
import { account, user } from "../src/db/schema-auth.ts";
import { reservation } from "../src/db/schema-reservations.ts";
import { salle } from "../src/db/schema-salles.ts";
import { ajouterJours, dateDuCentre } from "../src/domain/disponibilites.ts";
import type { typesSalle } from "../src/domain/salle.ts";
import { evidence } from "./evidence.ts";

const identifiant = randomUUID();
const suffixe = identifiant.slice(0, 8);
const email = `client-res-${identifiant}@calma.test`;
const motDePasse = `Test-${identifiant}`;
const salleIds: string[] = [];
let boxId = "";
let reunionId = "";
let cookies: Awaited<ReturnType<APIRequestContext["storageState"]>>["cookies"];

async function ajouterSalle(
	nom: string,
	type: (typeof typesSalle)[number],
	capacite: number,
) {
	const id = randomUUID();
	salleIds.push(id);
	await db.insert(salle).values({
		id,
		nom: `${nom} · ${suffixe}`,
		type,
		capacite,
		equipements: ["wifi"],
		active: true,
		tarifHoraireMillimes: 5000,
		tarifJournalierMillimes: 30000,
	});
	return id;
}

test.beforeAll(async ({ playwright, baseURL }) => {
	if (!baseURL) throw new Error("Configurez la baseURL Playwright.");
	const password = await hashPassword(motDePasse);
	await db.transaction(async (tx) => {
		await tx.insert(user).values({
			id: identifiant,
			name: "Client Réservation",
			email,
			profil: "etudiant",
		});
		await tx.insert(account).values({
			id: randomUUID(),
			userId: identifiant,
			accountId: identifiant,
			providerId: "credential",
			password,
		});
	});

	boxId = await ajouterSalle("Box Calme", "box-individuel", 1);
	reunionId = await ajouterSalle("Salle Horizon", "salle-reunion", 6);

	const request = await playwright.request.newContext({ baseURL });
	try {
		const connecter = () =>
			request.post("/api/auth/sign-in/email", {
				headers: { Origin: baseURL },
				data: { email, password: motDePasse },
			});
		let reponse = await connecter();
		if (reponse.status() === 429) {
			const secondes = Number(reponse.headers()["x-retry-after"]);
			expect(secondes).toBeGreaterThan(0);
			await setTimeout(secondes * 1000 + 250);
			reponse = await connecter();
		}
		expect(reponse.status()).toBe(200);
		cookies = (await request.storageState()).cookies;
	} finally {
		await request.dispose();
	}
});

test.afterAll(async () => {
	await db.transaction(async (tx) => {
		await tx.delete(reservation).where(inArray(reservation.salleId, salleIds));
		await tx.delete(salle).where(inArray(salle.id, salleIds));
		await tx.delete(user).where(eq(user.id, identifiant));
	});
});

test.beforeEach(async ({ page }) => {
	await page.context().addCookies(cookies);
	await page.goto("/espace-client");
	await expect(
		page.getByRole("heading", { name: "Rechercher une salle disponible" }),
	).toBeVisible();
});

async function chercher(
	page: Page,
	{
		date = ajouterJours(dateDuCentre(), 2),
		debut = "10:00",
		fin = "12:00",
		personnes = "3",
	} = {},
) {
	await page.getByLabel("Date", { exact: true }).fill(date);
	await page.getByLabel("Heure de début").selectOption(debut);
	await page.getByLabel("Heure de fin").selectOption(fin);
	await page.getByLabel("Nombre de personnes").fill(personnes);
	await page.getByRole("button", { name: "Rechercher", exact: true }).click();
}

async function ouvrirReservationSalle(page: Page, nomBase: string) {
	const carte = page.locator("li", {
		has: page.getByRole("heading", {
			name: `${nomBase} · ${suffixe}`,
			exact: true,
		}),
	});
	await expect(carte).toBeVisible();
	await carte.getByRole("button", { name: "Réserver", exact: true }).click();
	await expect(
		page.getByRole("heading", {
			name: `Réserver ${nomBase} · ${suffixe}`,
			exact: true,
		}),
	).toBeVisible();
}

test("AC1 — depuis un résultat de recherche, le client choisit la nature et retrouve date, créneau et nombre de personnes", async ({
	page,
}) => {
	const date = ajouterJours(dateDuCentre(), 2);
	await chercher(page, { date, debut: "09:00", fin: "11:00", personnes: "3" });
	await ouvrirReservationSalle(page, "Salle Horizon");

	const champNature = page.getByLabel("Nature de la réservation");
	await expect(champNature.locator("option")).toHaveText([
		"Choisir une nature",
		"Étude personnelle",
		"Tâche personnelle",
		"Réunion",
		"Formation de groupe",
	]);
	await champNature.selectOption("reunion");

	const recap = page.getByRole("region", {
		name: "Récapitulatif de la réservation",
	});
	await expect(recap).toContainText(date);
	await expect(recap).toContainText("09:00 – 11:00");
	await expect(recap).toContainText("3");
	await expect(page.getByLabel("Nombre de personnes").nth(1)).toHaveValue("3");

	await evidence(page, "SCRUM-9", "AC1");
});

test("AC2 — une nature individuelle fixe le nombre de personnes à 1 et une nature de groupe exige au moins 2 personnes", async ({
	page,
}) => {
	const date = ajouterJours(dateDuCentre(), 2);
	await chercher(page, { date, debut: "09:00", fin: "10:00", personnes: "1" });
	await ouvrirReservationSalle(page, "Box Calme");

	const champNature = page.getByLabel("Nature de la réservation");
	const champPersonnes = page.getByLabel("Nombre de personnes").nth(1);

	await champNature.selectOption("etude-personnelle");
	await expect(champPersonnes).toHaveValue("1");
	await expect(champPersonnes).toHaveAttribute("readonly", "");

	await champNature.selectOption("reunion");
	await expect(champPersonnes).not.toHaveAttribute("readonly", "");
	await page
		.getByRole("button", { name: "Confirmer la réservation", exact: true })
		.click();

	await expect(
		page.getByText("Une réservation de groupe nécessite au moins 2 personnes."),
	).toBeVisible();

	await evidence(page, "SCRUM-9", "AC2");
});

test("AC3 — une nature incompatible avec le type de salle est refusée avec un message explicite", async ({
	page,
}) => {
	const date = ajouterJours(dateDuCentre(), 2);
	await chercher(page, { date, debut: "10:00", fin: "12:00", personnes: "3" });
	await ouvrirReservationSalle(page, "Salle Horizon");

	await page
		.getByLabel("Nature de la réservation")
		.selectOption("formation-groupe");
	await page
		.getByRole("button", { name: "Confirmer la réservation", exact: true })
		.click();

	await expect(
		page.getByText(
			"La nature « Formation de groupe » n’est pas compatible avec une salle de type « Salle de réunion ».",
		),
	).toBeVisible();

	await evidence(page, "SCRUM-9", "AC3");
});

test("AC4 — avant validation, le récapitulatif affiche salle, date, créneau, nature et nombre de personnes", async ({
	page,
}) => {
	const date = ajouterJours(dateDuCentre(), 3);
	await chercher(page, { date, debut: "14:00", fin: "16:00", personnes: "4" });
	await ouvrirReservationSalle(page, "Salle Horizon");
	await page.getByLabel("Nature de la réservation").selectOption("reunion");

	const recap = page.getByRole("region", {
		name: "Récapitulatif de la réservation",
	});
	await expect(recap).toContainText(`Salle Horizon · ${suffixe}`);
	await expect(recap).toContainText(date);
	await expect(recap).toContainText("14:00 – 16:00");
	await expect(recap).toContainText("Réunion");
	await expect(recap).toContainText("4");

	await evidence(page, "SCRUM-9", "AC4");
});

test("AC5 — après validation, la réservation est enregistrée avec le statut Confirmée et un message de confirmation s’affiche", async ({
	page,
}) => {
	const date = ajouterJours(dateDuCentre(), 4);
	await chercher(page, { date, debut: "09:00", fin: "10:30", personnes: "1" });
	await ouvrirReservationSalle(page, "Box Calme");
	await page
		.getByLabel("Nature de la réservation")
		.selectOption("etude-personnelle");
	await page
		.getByRole("button", { name: "Confirmer la réservation", exact: true })
		.click();

	await expect(
		page.getByText(
			`Réservation confirmée (statut : Confirmée) pour Box Calme · ${suffixe} le ${date} de 09:00 à 10:30.`,
		),
	).toBeVisible();

	const [enregistree] = await db
		.select()
		.from(reservation)
		.where(and(eq(reservation.salleId, boxId), eq(reservation.date, date)));
	expect(enregistree).toBeDefined();
	expect(enregistree.clientId).toBe(identifiant);
	expect(enregistree.nature).toBe("etude-personnelle");
	expect(enregistree.nombrePersonnes).toBe(1);
	expect(enregistree.statut).toBe("confirmee");

	await evidence(page, "SCRUM-9", "AC5");
});

test("AC6 — le créneau réservé n’apparaît plus comme libre dans la recherche", async ({
	page,
}) => {
	const date = ajouterJours(dateDuCentre(), 5);
	await chercher(page, { date, debut: "15:00", fin: "17:00", personnes: "3" });
	await ouvrirReservationSalle(page, "Salle Horizon");
	await page.getByLabel("Nature de la réservation").selectOption("reunion");
	await page
		.getByRole("button", { name: "Confirmer la réservation", exact: true })
		.click();

	await expect(
		page.getByText(
			`Réservation confirmée (statut : Confirmée) pour Salle Horizon · ${suffixe} le ${date} de 15:00 à 17:00.`,
		),
	).toBeVisible();

	await expect(
		page.getByRole("heading", {
			name: `Salle Horizon · ${suffixe}`,
			exact: true,
		}),
	).toHaveCount(0);

	// Vérifier qu'une nouvelle recherche sur le même créneau ne la propose plus
	await chercher(page, { date, debut: "15:00", fin: "17:00", personnes: "3" });
	await expect(
		page.getByRole("heading", {
			name: `Salle Horizon · ${suffixe}`,
			exact: true,
		}),
	).toHaveCount(0);

	// Vérifier aussi que reunionId a bien été enregistré
	const [enregistree] = await db
		.select()
		.from(reservation)
		.where(and(eq(reservation.salleId, reunionId), eq(reservation.date, date)));
	expect(enregistree).toBeDefined();

	await evidence(page, "SCRUM-9", "AC6");
});
