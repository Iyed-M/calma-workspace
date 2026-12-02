import { randomUUID } from "node:crypto";
import { type BrowserContext, expect, type Page, test } from "@playwright/test";
import { hashPassword } from "better-auth/crypto";
import { eq } from "drizzle-orm";
import { db } from "../src/db/index.ts";
import { account, user } from "../src/db/schema-auth.ts";
import { reservation } from "../src/db/schema-reservations.ts";
import { salle } from "../src/db/schema-salles.ts";
import { ajouterJours, dateDuCentre } from "../src/domain/disponibilites.ts";
import { evidence } from "./evidence.ts";

const salleId = randomUUID();
const clientId = randomUUID();
const nomSalle = `Salle de réunion · ${salleId.slice(0, 8)}`;
const date = ajouterJours(dateDuCentre(), 2);
const email = `client-regles-${clientId}@calma.test`;
const motDePasse = `Test-${clientId}`;
const messageCapacite =
	"La capacité maximale de cette salle est de 3 personnes.";
const messageDuree =
	"La durée de réservation doit être comprise entre 30 minutes et 8 heures.";
const messageTampon =
	"Respectez un temps tampon de 15 minutes entre deux réservations de cette salle.";
const cheminFonction = "**/_serverFn/**";
let cookies: Awaited<ReturnType<BrowserContext["storageState"]>>["cookies"];

test.beforeAll(async ({ request, baseURL }) => {
	if (!baseURL) throw new Error("Configurez la baseURL Playwright.");
	const password = await hashPassword(motDePasse);
	await db.transaction(async (tx) => {
		await tx.insert(salle).values({
			id: salleId,
			nom: nomSalle,
			type: "salle-reunion",
			capacite: 3,
			active: true,
			tarifHoraireMillimes: 5000,
			tarifJournalierMillimes: 30000,
		});
		await tx.insert(user).values({
			id: clientId,
			name: "Client Réunion",
			email,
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
	const connecter = () =>
		request.post("/api/auth/sign-in/email", {
			headers: { Origin: baseURL },
			data: { email, password: motDePasse },
		});
	let reponse = await connecter();
	if (reponse.status() === 429) {
		const secondes = Number(reponse.headers()["x-retry-after"]);
		expect(secondes).toBeGreaterThan(0);
		await new Promise((resolve) => setTimeout(resolve, secondes * 1000 + 250));
		reponse = await connecter();
	}
	expect(reponse.ok()).toBe(true);
	cookies = (await request.storageState()).cookies;
});

test.beforeEach(async ({ page }) => {
	await db.delete(reservation).where(eq(reservation.salleId, salleId));
	await page.context().addCookies(cookies);
});

test.afterAll(async () => {
	await db.transaction(async (tx) => {
		await tx.delete(reservation).where(eq(reservation.salleId, salleId));
		await tx.delete(salle).where(eq(salle.id, salleId));
		await tx.delete(user).where(eq(user.id, clientId));
	});
});

async function rechercher(page: Page, debut = "10:00", fin = "11:00") {
	await page.goto("/espace-client");
	await page.getByLabel("Date", { exact: true }).fill(date);
	await page.getByLabel("Heure de début").selectOption(debut);
	await page.getByLabel("Heure de fin").selectOption(fin);
	await page.getByLabel("Nombre de personnes").fill("2");
	await page.getByRole("button", { name: "Rechercher", exact: true }).click();
}

function carteSalle(page: Page) {
	return page.getByRole("listitem").filter({
		has: page.getByRole("heading", { name: nomSalle, exact: true }),
	});
}

async function ouvrirFormulaire(page: Page) {
	await rechercher(page);
	await carteSalle(page)
		.getByRole("button", { name: "Réserver", exact: true })
		.click();
	await page.getByLabel("Nature de la réservation").selectOption("reunion");
}

function formulaire(page: Page) {
	return page.getByRole("region", {
		name: `Réserver ${nomSalle}`,
		exact: true,
	});
}

function confirmation(page: Page) {
	return formulaire(page).getByRole("button", {
		name: "Confirmer la réservation",
		exact: true,
	});
}

async function reserver(debut: string, fin: string) {
	const id = randomUUID();
	await db.insert(reservation).values({ id, salleId, date, debut, fin });
	return id;
}

function reservationsDeLaSalle() {
	return db
		.select({ id: reservation.id, clientId: reservation.clientId })
		.from(reservation)
		.where(eq(reservation.salleId, salleId));
}

test("AC1 — le nombre de personnes ne peut pas dépasser la capacité", async ({
	page,
}) => {
	await ouvrirFormulaire(page);
	await formulaire(page).getByLabel("Nombre de personnes").fill("4");
	await page.route(cheminFonction, () => {
		throw new Error("La capacité doit être vérifiée dans le formulaire.");
	});
	await confirmation(page).click();
	await expect(
		formulaire(page).getByText(messageCapacite, { exact: true }),
	).toBeVisible();
	expect(await reservationsDeLaSalle()).toEqual([]);
	await evidence(page, "SCRUM-22", "AC1");
});

test("AC2 — le créneau doit durer entre 30 minutes et 8 heures", async ({
	page,
}) => {
	await rechercher(page, "08:00", "16:30");
	await expect(page.getByText(messageDuree, { exact: true })).toBeVisible();
	await expect(carteSalle(page)).toHaveCount(0);
	await expect(
		page.getByLabel("Heure de fin").locator('option[value="08:15"]'),
	).toHaveCount(0);
	await evidence(page, "SCRUM-22", "AC2");
});

test("AC3 — le temps tampon s’applique avant et après le créneau", async ({
	page,
}) => {
	for (const [debut, fin] of [
		["09:00", "09:46"],
		["11:14", "12:00"],
	]) {
		await ouvrirFormulaire(page);
		const id = await reserver(debut, fin);
		await confirmation(page).click();
		await expect(
			formulaire(page).getByText(messageTampon, { exact: true }),
		).toBeVisible();
		expect(await reservationsDeLaSalle()).toEqual([{ id, clientId: null }]);
		await db.delete(reservation).where(eq(reservation.id, id));
	}
	await evidence(page, "SCRUM-22", "AC3");
});

test("AC4 — un écart exact de 15 minutes permet la confirmation", async ({
	page,
}) => {
	await reserver("09:00", "09:45");
	await reserver("11:15", "12:00");
	await ouvrirFormulaire(page);
	await confirmation(page).click();
	await expect(
		page.getByRole("status").filter({ hasText: "Réservation confirmée" }),
	).toBeVisible();
	expect(await reservationsDeLaSalle()).toEqual(
		expect.arrayContaining([expect.objectContaining({ clientId })]),
	);
	expect(await reservationsDeLaSalle()).toHaveLength(3);
	await evidence(page, "SCRUM-22", "AC4");
});

test("AC5 — les refus indiquent la règle qui a échoué", async ({ page }) => {
	await rechercher(page, "08:00", "16:30");
	await expect(page.getByText(messageDuree, { exact: true })).toBeVisible();
	await ouvrirFormulaire(page);
	await formulaire(page).getByLabel("Nombre de personnes").fill("4");
	await confirmation(page).click();
	await expect(
		formulaire(page).getByText(messageCapacite, { exact: true }),
	).toBeVisible();
	await formulaire(page).getByLabel("Nombre de personnes").fill("3");
	await reserver("09:30", "10:00");
	await confirmation(page).click();
	await expect(
		formulaire(page).getByText(messageTampon, { exact: true }),
	).toBeVisible();
	await evidence(page, "SCRUM-22", "AC5");
});

test("AC6 — le serveur refuse les violations sans le formulaire", async ({
	page,
	request,
}) => {
	await ouvrirFormulaire(page);
	await page.route(cheminFonction, (route) => route.abort());
	const [envoi] = await Promise.all([
		page.waitForRequest(
			(requete) =>
				new URL(requete.url()).pathname.startsWith("/_serverFn/") &&
				requete.method() === "POST",
		),
		confirmation(page).click(),
	]);
	const donnees = envoi.postData();
	if (!donnees?.includes('"11:00"'))
		throw new Error("Requête de réservation introuvable.");
	const headers = envoi.headers();
	const cookie = cookies
		.map(({ name, value }) => `${name}=${value}`)
		.join("; ");
	const soumettre = async (data: string, code: string, message: string) => {
		const reponse = await request.post(envoi.url(), {
			headers: {
				"content-type": headers["content-type"],
				"x-tsr-serverfn": headers["x-tsr-serverfn"],
				accept: headers.accept,
				origin: new URL(envoi.url()).origin,
				cookie,
			},
			data,
		});
		expect(reponse.ok()).toBe(true);
		const texte = await reponse.text();
		expect(texte).toContain(`"${code}"`);
		expect(texte).toContain(message);
	};

	await soumettre(donnees.replace('"11:00"', '"10:15"'), "duree", messageDuree);
	await soumettre(donnees.replace('"11:00"', '"18:30"'), "duree", messageDuree);
	await db.update(salle).set({ capacite: 1 }).where(eq(salle.id, salleId));
	try {
		await soumettre(
			donnees,
			"capacite",
			"La capacité maximale de cette salle est de 1 personne.",
		);
	} finally {
		await db.update(salle).set({ capacite: 3 }).where(eq(salle.id, salleId));
	}
	expect(await reservationsDeLaSalle()).toEqual([]);
	const id = await reserver("09:30", "10:00");
	await soumettre(donnees, "tampon", messageTampon);
	expect(await reservationsDeLaSalle()).toEqual([{ id, clientId: null }]);
});
