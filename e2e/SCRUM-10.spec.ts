import { randomUUID } from "node:crypto";
import { setTimeout } from "node:timers/promises";
import {
	type APIRequestContext,
	expect,
	type Page,
	type Request,
	test,
} from "@playwright/test";
import { hashPassword } from "better-auth/crypto";
import { and, asc, eq, inArray } from "drizzle-orm";
import { db } from "../src/db/index.ts";
import { account, user } from "../src/db/schema-auth.ts";
import { reservation } from "../src/db/schema-reservations.ts";
import { salle } from "../src/db/schema-salles.ts";
import { ajouterJours, dateDuCentre } from "../src/domain/disponibilites.ts";
import { evidence } from "./evidence.ts";

const salleIds = [randomUUID(), randomUUID()] as const;
const clientIds = [randomUUID(), randomUUID()];
const suffixe = salleIds[0].slice(0, 8);
const nomSalle = `Box Révision · ${suffixe}`;
const date = ajouterJours(dateDuCentre(), 2);
const messageConflit = "Cette salle est déjà réservée sur ce créneau";
const cheminFonction = "**/_serverFn/**";
const sessions: APIRequestContext[] = [];
let confirmation: Request;

async function ouvrirFormulaire(page: Page) {
	await page.context().addCookies((await sessions[0].storageState()).cookies);
	await page.goto("/espace-client");
	await page.getByLabel("Date", { exact: true }).fill(date);
	await page.getByLabel("Heure de début").selectOption("10:00");
	await page.getByLabel("Heure de fin").selectOption("11:00");
	await page.getByLabel("Nombre de personnes").fill("1");
	await page.getByRole("button", { name: "Rechercher", exact: true }).click();
	const carte = page.getByRole("listitem").filter({
		has: page.getByRole("heading", { name: nomSalle, exact: true }),
	});
	await carte.getByRole("button", { name: "Réserver", exact: true }).click();
	await page
		.getByLabel("Nature de la réservation")
		.selectOption("etude-personnelle");
}

function boutonConfirmation(page: Page) {
	return page.getByRole("button", {
		name: "Confirmer la réservation",
		exact: true,
	});
}

async function soumettre(session = sessions[0], salleId = salleIds[0]) {
	// Réutilise le protocole de la requête émise par TanStack Start après chaque build.
	const donnees = confirmation.postData();
	if (!donnees?.includes(JSON.stringify(salleIds[0]))) {
		throw new Error("La requête de confirmation ne contient pas la salle.");
	}
	const headers = confirmation.headers();
	const reponse = await session.post(confirmation.url(), {
		headers: {
			"content-type": headers["content-type"],
			"x-tsr-serverfn": headers["x-tsr-serverfn"],
			accept: headers.accept,
			origin: new URL(confirmation.url()).origin,
		},
		data: donnees.replace(JSON.stringify(salleIds[0]), JSON.stringify(salleId)),
	});
	expect(reponse.status()).toBe(200);
	return reponse.text();
}

function reservationsDuTest() {
	return db
		.select({
			id: reservation.id,
			salleId: reservation.salleId,
			clientId: reservation.clientId,
		})
		.from(reservation)
		.where(
			and(inArray(reservation.salleId, salleIds), eq(reservation.date, date)),
		)
		.orderBy(asc(reservation.id));
}

async function ajouterReservation(debut: string, fin: string) {
	const id = randomUUID();
	await db
		.insert(reservation)
		.values({ id, salleId: salleIds[0], date, debut, fin });
	return id;
}

test.beforeAll(async ({ browser, playwright, baseURL }) => {
	if (!baseURL) throw new Error("Configurez la baseURL Playwright.");
	await db.insert(salle).values(
		salleIds.map((id, index) => ({
			id,
			nom: index === 0 ? nomSalle : `Box Lecture · ${suffixe}`,
			type: "box-individuel" as const,
			capacite: 1,
			active: true,
			tarifHoraireMillimes: 5000,
			tarifJournalierMillimes: 30000,
		})),
	);
	for (const id of clientIds) {
		const email = `client-chevauchement-${id}@calma.test`;
		const motDePasse = `Test-${id}`;
		const password = await hashPassword(motDePasse);
		await db.transaction(async (tx) => {
			await tx
				.insert(user)
				.values({ id, name: "Client Révision", email, profil: "etudiant" });
			await tx.insert(account).values({
				id: randomUUID(),
				userId: id,
				accountId: id,
				providerId: "credential",
				password,
			});
		});
		const session = await playwright.request.newContext({ baseURL });
		sessions.push(session);
		const connecter = () =>
			session.post("/api/auth/sign-in/email", {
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
	}

	const page = await browser.newPage({ baseURL });
	try {
		await ouvrirFormulaire(page);
		await page.route(cheminFonction, (route) => route.abort());
		[confirmation] = await Promise.all([
			page.waitForRequest(
				(request) =>
					new URL(request.url()).pathname.startsWith("/_serverFn/") &&
					request.method() === "POST",
			),
			boutonConfirmation(page).click(),
		]);
	} finally {
		await page.close();
	}
});

test.beforeEach(async () => {
	await db.delete(reservation).where(inArray(reservation.salleId, salleIds));
});

test.afterAll(async () => {
	await Promise.all(sessions.map((session) => session.dispose()));
	await db.transaction(async (tx) => {
		await tx.delete(reservation).where(inArray(reservation.salleId, salleIds));
		await tx.delete(salle).where(inArray(salle.id, salleIds));
		await tx.delete(user).where(inArray(user.id, clientIds));
	});
});

test("AC1 — un chevauchement partiel dans la même salle est refusé", async () => {
	const id = await ajouterReservation("09:30", "10:30");
	expect(await soumettre()).toContain("chevauchement");
	expect(await reservationsDuTest()).toEqual([expect.objectContaining({ id })]);
});

test("AC2 — le formulaire affiche le refus et aucune réservation n’est créée", async ({
	page,
}) => {
	await ouvrirFormulaire(page);
	const id = await ajouterReservation("10:00", "11:00");
	await boutonConfirmation(page).click();
	await expect(page.getByText(messageConflit, { exact: true })).toBeVisible();
	expect(await reservationsDuTest()).toEqual([expect.objectContaining({ id })]);
	await evidence(page, "SCRUM-10", "AC2");
});

test("AC3 — deux salles différentes acceptent le même créneau", async () => {
	expect(await soumettre()).toContain("reservationId");
	expect(await soumettre(sessions[1], salleIds[1])).toContain("reservationId");
	expect(
		(await reservationsDuTest()).map(({ salleId }) => salleId).sort(),
	).toEqual([...salleIds].sort());
});

test("AC4 — deux confirmations simultanées produisent une seule réservation", async () => {
	const reponses = await Promise.all(
		sessions.map((session) => soumettre(session)),
	);
	expect(
		reponses.filter((reponse) => reponse.includes("reservationId")),
	).toHaveLength(1);
	expect(
		reponses.filter((reponse) => reponse.includes("chevauchement")),
	).toHaveLength(1);
	const enregistrements = await reservationsDuTest();
	expect(enregistrements).toHaveLength(1);
	expect(enregistrements[0].clientId).toBe(
		clientIds[
			reponses.findIndex((reponse) => reponse.includes("reservationId"))
		],
	);
});

test("AC5 — un POST direct ne contourne pas la vérification serveur", async () => {
	expect(await soumettre()).toContain("reservationId");
	const enregistrements = await reservationsDuTest();
	expect(enregistrements).toHaveLength(1);
	expect(await soumettre(sessions[1])).toContain(messageConflit);
	expect(await reservationsDuTest()).toEqual(enregistrements);
});
