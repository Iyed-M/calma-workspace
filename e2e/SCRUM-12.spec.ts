import { randomUUID } from "node:crypto";
import { setTimeout } from "node:timers/promises";
import {
	type APIRequestContext,
	type BrowserContext,
	expect,
	type Page,
	test,
} from "@playwright/test";
import { hashPassword } from "better-auth/crypto";
import { eq, inArray } from "drizzle-orm";
import { db } from "../src/db/index.ts";
import { initialiserPersonnel } from "../src/db/personnel.ts";
import { account, user } from "../src/db/schema-auth.ts";
import { paiement } from "../src/db/schema-paiements.ts";
import { reservation } from "../src/db/schema-reservations.ts";
import { salle } from "../src/db/schema-salles.ts";
import { ajouterJours, dateDuCentre } from "../src/domain/disponibilites.ts";
import { formaterDateReservation } from "../src/domain/recu.ts";
import { evidence } from "./evidence.ts";

const prefixe = randomUUID().slice(0, 8);
const motDePasse = `E2E-${randomUUID()}`;
const agent = { nom: "Nadia Chaïbi", email: `s12-agent-${prefixe}@calma.test` };
const proprietaire = {
	id: randomUUID(),
	nom: "Amira بن عمر",
	email: `s12-client-${prefixe}@calma.test`,
};
const autreClient = {
	id: randomUUID(),
	nom: "Karim Ben Amor",
	email: `s12-autre-${prefixe}@calma.test`,
};
const salleIds: string[] = [];
const reservationIds: string[] = [];
type Cookies = Awaited<ReturnType<BrowserContext["cookies"]>>;
let cookiesAgent: Cookies;
let cookiesClient: Cookies;
let cookiesAutre: Cookies;

async function connexion(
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

test.beforeAll(async ({ playwright, baseURL }) => {
	if (!baseURL) throw new Error("Configurez la baseURL Playwright.");
	await initialiserPersonnel([
		{ ...agent, role: "agent-paiement", motDePasse },
	]);
	const password = await hashPassword(motDePasse);
	for (const client of [proprietaire, autreClient]) {
		await db.transaction(async (tx) => {
			await tx.insert(user).values({
				id: client.id,
				name: client.nom,
				email: client.email,
				profil: "etudiant",
			});
			await tx.insert(account).values({
				id: randomUUID(),
				userId: client.id,
				accountId: client.id,
				providerId: "credential",
				password,
			});
		});
	}

	const request = await playwright.request.newContext({ baseURL });
	try {
		cookiesAgent = await connexion(request, agent.email, baseURL);
		cookiesClient = await connexion(request, proprietaire.email, baseURL);
		cookiesAutre = await connexion(request, autreClient.email, baseURL);
	} finally {
		await request.dispose();
	}
});

test.afterAll(async () => {
	await db.transaction(async (tx) => {
		await tx
			.delete(paiement)
			.where(inArray(paiement.reservationId, reservationIds));
		await tx.delete(reservation).where(inArray(reservation.id, reservationIds));
		await tx.delete(salle).where(inArray(salle.id, salleIds));
		await tx
			.delete(user)
			.where(
				inArray(user.email, [
					agent.email,
					proprietaire.email,
					autreClient.email,
				]),
			);
	});
});

async function ajouterReservation(
	cas: string,
	jours: number,
	client = proprietaire,
) {
	const salleId = randomUUID();
	const id = randomUUID();
	const nomSalle = `Salle ${cas} · ${prefixe}`;
	const date = ajouterJours(dateDuCentre(), jours);
	salleIds.push(salleId);
	reservationIds.push(id);
	await db.transaction(async (tx) => {
		await tx.insert(salle).values({
			id: salleId,
			nom: nomSalle,
			type: "salle-reunion",
			capacite: 6,
			tarifHoraireMillimes: 8000,
			tarifJournalierMillimes: 50000,
		});
		await tx.insert(reservation).values({
			id,
			salleId,
			date,
			clientId: client.id,
			debut: "09:00",
			fin: "10:30",
			prixMillimes: 12500,
		});
	});
	return { id, nomSalle, date };
}

async function ouvrirPaiements(page: Page) {
	await page.context().addCookies(cookiesAgent);
	await page.goto("/paiements");
}

async function filtrerParDate(page: Page, date: string) {
	await page.getByLabel("Date de réservation").fill(date);
	await page.getByRole("button", { name: "Rechercher" }).click();
}

function carteReservation(page: Page, nomSalle: string) {
	return page.getByRole("listitem").filter({ hasText: nomSalle });
}

async function trouverReservation(
	page: Page,
	demande: { date: string; nomSalle: string },
) {
	await ouvrirPaiements(page);
	await filtrerParDate(page, demande.date);
	const carte = carteReservation(page, demande.nomSalle);
	await expect(
		carte.getByRole("button", { name: "Enregistrer le paiement" }),
	).toBeVisible();
	return carte;
}

test("AC1 — L’agent recherche les réservations par nom du client ou par date", async ({
	page,
}) => {
	const premiere = await ajouterReservation("Atlas", 1);
	const seconde = await ajouterReservation("Carthage", 2, autreClient);
	await ouvrirPaiements(page);

	await page.getByLabel("Nom du client").fill("amira");
	await page.getByRole("button", { name: "Rechercher" }).click();
	await expect(carteReservation(page, premiere.nomSalle)).toContainText(
		proprietaire.nom,
	);
	await expect(carteReservation(page, seconde.nomSalle)).toHaveCount(0);

	await page.getByLabel("Nom du client").clear();
	await filtrerParDate(page, seconde.date);
	await expect(carteReservation(page, seconde.nomSalle)).toContainText(
		autreClient.nom,
	);
	await expect(carteReservation(page, premiere.nomSalle)).toHaveCount(0);
	await evidence(page, "SCRUM-12", "AC1");
});

test("AC2 — L’agent choisit espèces ou carte et le montant enregistré reste celui de la réservation", async ({
	page,
}) => {
	const demande = await ajouterReservation("Jasmin", 3);
	const carte = await trouverReservation(page, demande);
	await expect(carte).toContainText("12,500 TND");
	await expect(carte.getByRole("spinbutton")).toHaveCount(0);
	await expect(carte.getByRole("option", { name: "Espèces" })).toHaveCount(1);
	await carte.getByLabel("Mode de paiement").selectOption("carte_bancaire");
	await carte.getByRole("button", { name: "Enregistrer le paiement" }).click();
	await expect(
		carte.getByRole("link", { name: "Consulter le reçu" }),
	).toBeVisible();
	const [paiementCarte] = await db
		.select()
		.from(paiement)
		.where(eq(paiement.reservationId, demande.id));
	expect(paiementCarte).toMatchObject({
		montantMillimes: 12500,
		mode: "carte_bancaire",
	});
	await carte.getByRole("link", { name: "Consulter le reçu" }).click();
	await expect(page.getByText("Carte bancaire", { exact: true })).toBeVisible();
	await expect(page.getByText("12,500 TND", { exact: true })).toBeVisible();
	await evidence(page, "SCRUM-12", "AC2");
});

test("AC3 — La réservation apparaît comme payée après l’enregistrement", async ({
	page,
}) => {
	const demande = await ajouterReservation("Olivier", 4);
	const carte = await trouverReservation(page, demande);
	await expect(carte).toContainText("En attente");
	await carte.getByRole("button", { name: "Enregistrer le paiement" }).click();
	await expect(carte).toContainText("Payée");
	await page.reload();
	await filtrerParDate(page, demande.date);
	await expect(carteReservation(page, demande.nomSalle)).toContainText("Payée");
	await evidence(page, "SCRUM-12", "AC3");
});

test("AC4 — Le reçu contient un numéro unique et les détails du paiement et de la réservation", async ({
	page,
}) => {
	const demande = await ajouterReservation("Palmier", 5);
	const autre = await ajouterReservation("Pin", 5);
	const carte = await trouverReservation(page, demande);
	const carteAutre = carteReservation(page, autre.nomSalle);
	await carte.getByRole("button", { name: "Enregistrer le paiement" }).click();
	await expect(
		carte.getByRole("link", { name: "Consulter le reçu" }),
	).toBeVisible();
	await carteAutre
		.getByRole("button", { name: "Enregistrer le paiement" })
		.click();
	await expect(
		carteAutre.getByRole("link", { name: "Consulter le reçu" }),
	).toBeVisible();

	const recus = await db
		.select()
		.from(paiement)
		.where(inArray(paiement.reservationId, [demande.id, autre.id]));
	expect(new Set(recus.map((recu) => recu.numeroRecu)).size).toBe(2);
	const numero = recus.find(
		(recu) => recu.reservationId === demande.id,
	)?.numeroRecu;
	expect(numero).toMatch(/^RECU-/);
	await carte.getByRole("link", { name: "Consulter le reçu" }).click();

	const article = page.getByRole("article");
	await expect(
		article
			.getByText("Date du paiement", { exact: true })
			.locator("..")
			.locator("dd"),
	).toHaveText(/\d.*\d/);
	for (const valeur of [
		numero ?? "",
		proprietaire.nom,
		demande.nomSalle,
		formaterDateReservation(demande.date),
		"09:00 – 10:30",
		"12,500 TND",
		"Espèces",
		agent.nom,
	]) {
		await expect(article.getByText(valeur, { exact: true })).toBeVisible();
	}
	await evidence(page, "SCRUM-12", "AC4");
});

test("AC5 — L’agent imprime et télécharge le PDF, et seul le client propriétaire retrouve le reçu", async ({
	page,
	browser,
	request,
}) => {
	const demande = await ajouterReservation("Mimosa", 6);
	const carte = await trouverReservation(page, demande);
	await carte.getByRole("button", { name: "Enregistrer le paiement" }).click();
	await carte.getByRole("link", { name: "Consulter le reçu" }).click();

	await page.evaluate(() => {
		window.print = () => {
			document.documentElement.dataset.impression = "lancée";
		};
	});
	await page.getByRole("button", { name: "Imprimer", exact: true }).click();
	await expect(page.locator("html")).toHaveAttribute(
		"data-impression",
		"lancée",
	);

	const lienPdf = page.getByRole("link", { name: "Télécharger le PDF" });
	const chemin = await lienPdf.getAttribute("href");
	if (!chemin) throw new Error("Le lien PDF doit contenir une adresse.");
	expect(chemin).toMatch(/^\/api\/recus\//);
	const [telechargement] = await Promise.all([
		page.waitForEvent("download"),
		lienPdf.click(),
	]);
	expect(telechargement.suggestedFilename()).toMatch(/^RECU-.*\.pdf$/);
	const pdf = await page.request.get(chemin);
	expect(pdf.status()).toBe(200);
	expect(pdf.headers()["content-type"]).toBe("application/pdf");
	expect((await pdf.body()).subarray(0, 5).toString()).toBe("%PDF-");
	if (process.env.CALMA_SCRUM12_PDF_EVIDENCE) {
		await telechargement.saveAs(process.env.CALMA_SCRUM12_PDF_EVIDENCE);
	}

	expect((await request.get(chemin)).status()).toBe(401);
	const autreContexte = await browser.newContext();
	try {
		await autreContexte.addCookies(cookiesAutre);
		expect((await autreContexte.request.get(chemin)).status()).toBe(404);
		expect((await autreContexte.request.get(page.url())).status()).toBe(404);
	} finally {
		await autreContexte.close();
	}

	await page.context().clearCookies();
	await page.context().addCookies(cookiesClient);
	await page.goto("/espace-client");
	await page.getByRole("link", { name: "Mes réservations" }).click();
	const reservationClient = page
		.getByRole("listitem")
		.filter({ hasText: demande.nomSalle });
	await expect(
		reservationClient.getByRole("link", { name: "Consulter le reçu" }),
	).toBeVisible();
	await evidence(page, "SCRUM-12", "AC5");
	await reservationClient
		.getByRole("link", { name: "Consulter le reçu" })
		.click();
	await expect(
		page.getByRole("heading", { name: "Reçu de paiement" }),
	).toBeVisible();
	expect((await page.request.get(chemin)).status()).toBe(200);
});

test("AC6 — Deux encaissements concurrents de la même réservation ne produisent qu’un paiement", async ({
	page,
	context,
}) => {
	const demande = await ajouterReservation("Figuier", 7);
	const autrePage = await context.newPage();
	const [premiere, seconde] = await Promise.all([
		trouverReservation(page, demande),
		trouverReservation(autrePage, demande),
	]);
	await Promise.all(
		[premiere, seconde].map((carte) =>
			carte.getByRole("button", { name: "Enregistrer le paiement" }).click(),
		),
	);
	await expect
		.poll(async () => {
			const payees = await Promise.all(
				[premiere, seconde].map((carte) =>
					carte.getByRole("link", { name: "Consulter le reçu" }).count(),
				),
			);
			const refusees = await Promise.all(
				[premiere, seconde].map((carte) =>
					carte.getByRole("alert").filter({ hasText: "déjà payée" }).count(),
				),
			);
			return [payees[0] + payees[1], refusees[0] + refusees[1]];
		})
		.toEqual([1, 1]);

	const enregistrements = await db
		.select()
		.from(paiement)
		.where(eq(paiement.reservationId, demande.id));
	expect(enregistrements).toHaveLength(1);
	const refus = (await premiere.getByRole("alert").count()) ? page : autrePage;
	await evidence(refus, "SCRUM-12", "AC6");
});
