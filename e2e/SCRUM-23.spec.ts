import { randomUUID } from "node:crypto";
import { setTimeout } from "node:timers/promises";
import { type BrowserContext, expect, test } from "@playwright/test";
import { hashPassword } from "better-auth/crypto";
import { inArray } from "drizzle-orm";
import { db } from "../src/db/index.ts";
import { account, user } from "../src/db/schema-auth.ts";
import { reservation } from "../src/db/schema-reservations.ts";
import { salle } from "../src/db/schema-salles.ts";
import { ajouterJours, dateDuCentre } from "../src/domain/disponibilites.ts";
import { formaterDateReservation } from "../src/domain/recu.ts";
import { evidence } from "./evidence.ts";

const suffixe = randomUUID().slice(0, 8);
const motDePasse = `E2E-${randomUUID()}`;
const client = {
	id: randomUUID(),
	email: `mes-reservations-${suffixe}@calma.test`,
};
const autreClient = {
	id: randomUUID(),
	email: `autre-reservations-${suffixe}@calma.test`,
};
const aujourdHui = dateDuCentre();
const demain = ajouterJours(aujourdHui, 1);
const salles = [
	{
		nom: "Salle Atlas",
		date: ajouterJours(aujourdHui, 3),
		debut: "09:00",
		fin: "10:00",
	},
	{ nom: "Salle Jasmin", date: demain, debut: "14:00", fin: "15:00" },
	{ nom: "Salle Olivier", date: demain, debut: "09:00", fin: "10:30" },
	{
		nom: "Salle Mimosa",
		date: ajouterJours(aujourdHui, -2),
		debut: "10:00",
		fin: "11:00",
	},
	{ nom: "Salle Dune", date: demain, debut: "10:00", fin: "11:00" },
].map((creneau) => ({
	...creneau,
	id: randomUUID(),
	nom: `${creneau.nom} · ${suffixe}`,
}));

const [atlas, jasmin, olivier, mimosa, dune] = salles;
const salleIds = salles.map(({ id }) => id);
const clientIds = [client.id, autreClient.id];
type Cookies = Awaited<ReturnType<BrowserContext["cookies"]>>;
let cookies: Cookies;

test.beforeAll(async ({ request, baseURL }) => {
	if (!baseURL) throw new Error("Configurez la baseURL Playwright.");
	const password = await hashPassword(motDePasse);
	await db.transaction(async (tx) => {
		await tx.insert(user).values([
			{ ...client, name: "Amira Ben Ali" },
			{ ...autreClient, name: "Karim Ben Amor" },
		]);
		await tx.insert(account).values({
			id: randomUUID(),
			userId: client.id,
			accountId: client.id,
			providerId: "credential",
			password,
		});
		await tx.insert(salle).values(
			salles.map(({ id, nom }) => ({
				id,
				nom,
				type: "salle-reunion" as const,
				capacite: 8,
				active: id !== mimosa.id,
			})),
		);
		await tx.insert(reservation).values(
			salles.map(({ id, date, debut, fin }) => ({
				salleId: id,
				clientId: id === dune.id ? autreClient.id : client.id,
				date,
				debut,
				fin,
				nature: id === mimosa.id ? null : ("reunion" as const),
				nombrePersonnes: id === mimosa.id ? null : 3,
				prixMillimes: id === mimosa.id ? null : 12500,
			})),
		);
	});
	const seConnecter = () =>
		request.post("/api/auth/sign-in/email", {
			headers: { Origin: baseURL },
			data: { email: client.email, password: motDePasse },
		});
	let reponse = await seConnecter();
	if (reponse.status() === 429) {
		await setTimeout(Number(reponse.headers()["x-retry-after"]) * 1000 + 250);
		reponse = await seConnecter();
	}
	expect(reponse.status()).toBe(200);
	cookies = (await request.storageState()).cookies;
});

test.afterAll(async () => {
	await db.transaction(async (tx) => {
		await tx.delete(reservation).where(inArray(reservation.salleId, salleIds));
		await tx.delete(salle).where(inArray(salle.id, salleIds));
		await tx.delete(user).where(inArray(user.id, clientIds));
	});
});

test.beforeEach(async ({ page }) => {
	await page.context().addCookies(cookies);
	await page.goto("/espace-client");
	await page
		.getByRole("link", { name: "Mes réservations", exact: true })
		.click();
});

test("AC1 — Le client voit uniquement ses propres réservations", async ({
	page,
}) => {
	await expect(page.getByRole("listitem")).toHaveCount(4);
	await expect(page.getByRole("heading", { name: olivier.nom })).toBeVisible();
	await expect(page.getByText(dune.nom, { exact: true })).toHaveCount(0);
	await evidence(page, "SCRUM-23", "AC1");
});

test("AC2 — Les réservations à venir sont triées et les réservations passées sont séparées", async ({
	page,
}) => {
	const aVenir = page.getByRole("region", { name: "À venir", exact: true });
	const passees = page.getByRole("region", { name: "Passées", exact: true });
	await expect(aVenir.getByRole("heading", { level: 3 })).toHaveText([
		olivier.nom,
		jasmin.nom,
		atlas.nom,
	]);
	await expect(passees.getByRole("heading", { level: 3 })).toHaveText([
		mimosa.nom,
	]);
	await evidence(page, "SCRUM-23", "AC2");
});

test("AC3 — Chaque réservation affiche ses détails, son prix et ses statuts", async ({
	page,
}) => {
	const fiche = page.getByRole("listitem").filter({ hasText: olivier.nom });
	for (const valeur of [
		olivier.nom,
		formaterDateReservation(olivier.date),
		"09:00 – 10:30",
		"Réunion",
		"3",
		"Confirmée",
		"12,500 TND",
		"En attente",
	]) {
		await expect(fiche.getByText(valeur, { exact: true })).toBeVisible();
	}
	const ancienne = page.getByRole("listitem").filter({ hasText: mimosa.nom });
	await expect(
		ancienne.getByText("Prix non enregistré", { exact: true }),
	).toBeVisible();
	await evidence(page, "SCRUM-23", "AC3");
});
