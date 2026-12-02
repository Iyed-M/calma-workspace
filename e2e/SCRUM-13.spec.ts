import { randomUUID } from "node:crypto";
import { setTimeout } from "node:timers/promises";
import { type APIRequestContext, expect, test } from "@playwright/test";
import { inArray } from "drizzle-orm";
import { db } from "../src/db/index.ts";
import { initialiserPersonnel } from "../src/db/personnel.ts";
import { user } from "../src/db/schema-auth.ts";
import { reservation } from "../src/db/schema-reservations.ts";
import { salle } from "../src/db/schema-salles.ts";
import { ajouterJours, dateDuCentre } from "../src/domain/disponibilites.ts";
import { evidence } from "./evidence.ts";

const suffixe = randomUUID().slice(0, 8);
const emailAgent = `planning-${suffixe}@calma.test`;
const emailClient = `client-planning-${suffixe}@calma.test`;
const motDePasse = `E2E-${randomUUID()}`;
const clientId = randomUUID();
const aujourdHui = dateDuCentre();
const demain = ajouterJours(aujourdHui, 1);
const salleAtlas = { id: randomUUID(), nom: `Salle Atlas · ${suffixe}` };
const salleJasmin = { id: randomUUID(), nom: `Salle Jasmin · ${suffixe}` };
const salleOlivier = { id: randomUUID(), nom: `Salle Olivier · ${suffixe}` };
const salleDesactivee = {
	id: randomUUID(),
	nom: `Salle désactivée · ${suffixe}`,
};
const salles = [salleAtlas, salleJasmin, salleOlivier, salleDesactivee];
let cookies: Awaited<ReturnType<APIRequestContext["storageState"]>>["cookies"];

test.beforeAll(async ({ request, baseURL }) => {
	await initialiserPersonnel([
		{
			nom: "Agent Planning",
			email: emailAgent,
			role: "agent-suivi",
			motDePasse,
		},
	]);
	await db.transaction(async (tx) => {
		await tx
			.insert(user)
			.values({ id: clientId, name: "Salma Ben Ali", email: emailClient });
		await tx.insert(salle).values(
			salles.map((salle) => ({
				...salle,
				type: "salle-reunion" as const,
				capacite: 8,
				equipements: [],
				active: salle.id !== salleDesactivee.id,
			})),
		);
		await tx.insert(reservation).values([
			{
				salleId: salleAtlas.id,
				date: aujourdHui,
				debut: "13:00",
				fin: "15:00",
				clientId,
				nature: "reunion",
				nombrePersonnes: 4,
				statutPaiement: "payee",
			},
			{
				salleId: salleAtlas.id,
				date: aujourdHui,
				debut: "09:00",
				fin: "10:30",
				clientId,
				nature: "reunion",
				nombrePersonnes: 3,
			},
			{
				salleId: salleAtlas.id,
				date: demain,
				debut: "16:30",
				fin: "17:30",
				clientId,
				nature: "reunion",
				nombrePersonnes: 2,
			},
			{
				salleId: salleJasmin.id,
				date: aujourdHui,
				debut: "11:00",
				fin: "11:30",
			},
		]);
	});
	if (!baseURL) throw new Error("Configurez la baseURL Playwright.");
	const connecter = () =>
		request.post("/api/auth/sign-in/email", {
			headers: { Origin: baseURL },
			data: { email: emailAgent, password: motDePasse },
		});
	let reponse = await connecter();
	if (reponse.status() === 429) {
		await setTimeout(Number(reponse.headers()["x-retry-after"]) * 1000 + 250);
		reponse = await connecter();
	}
	expect(reponse.status()).toBe(200);
	cookies = (await request.storageState()).cookies;
});

test.afterAll(async () => {
	const salleIds = salles.map(({ id }) => id);
	await db.transaction(async (tx) => {
		await tx.delete(reservation).where(inArray(reservation.salleId, salleIds));
		await tx.delete(salle).where(inArray(salle.id, salleIds));
		await tx.delete(user).where(inArray(user.email, [emailAgent, emailClient]));
	});
});

test.beforeEach(async ({ page }) => {
	await page.context().addCookies(cookies);
	await page.goto("/planning");
});

test("AC1 — Affiche les réservations du jour regroupées par salle et triées par heure", async ({
	page,
}) => {
	await expect(page.getByLabel("Date du planning")).toHaveValue(aujourdHui);
	const atlas = page.getByRole("region", { name: salleAtlas.nom });
	const jasmin = page.getByRole("region", { name: salleJasmin.nom });
	await expect(atlas.getByRole("row")).toHaveText([
		/Créneau/,
		/09:00 – 10:30/,
		/13:00 – 15:00/,
	]);
	await expect(
		jasmin.getByRole("row", { name: /11:00 – 11:30/ }),
	).toBeVisible();
	await expect(
		jasmin.getByText("Non renseignée", { exact: true }),
	).toBeVisible();
	await expect(
		page.getByRole("region", { name: salleDesactivee.nom }),
	).toHaveCount(0);
	await evidence(page, "SCRUM-13", "AC1");
});

test("AC2 — Affiche le créneau, le client, la nature, le nombre de personnes et le statut de paiement", async ({
	page,
}) => {
	const atlas = page.getByRole("region", { name: salleAtlas.nom });
	const ligne = atlas.getByRole("row", { name: /09:00 – 10:30/ });
	await expect(
		ligne.getByRole("cell", { name: "Salma Ben Ali" }),
	).toBeVisible();
	await expect(ligne.getByRole("cell", { name: "Réunion" })).toBeVisible();
	await expect(
		ligne.getByRole("cell", { name: "3", exact: true }),
	).toBeVisible();
	await expect(
		ligne.getByRole("cell", { name: "En attente", exact: true }),
	).toBeVisible();
	await expect(
		atlas
			.getByRole("row", { name: /13:00 – 15:00/ })
			.getByRole("cell", { name: "Payée", exact: true }),
	).toBeVisible();
	await evidence(page, "SCRUM-13", "AC2");
});

test("AC3 — Permet de choisir une autre date", async ({ page }) => {
	await page.getByLabel("Date du planning").fill(demain);
	await page.getByRole("button", { name: "Afficher" }).click();
	await expect(page).toHaveURL(new RegExp(`date=${demain}$`));
	await expect(
		page.getByRole("region", { name: salleAtlas.nom }).getByRole("row"),
	).toHaveText([/Créneau/, /16:30 – 17:30/]);
	await evidence(page, "SCRUM-13", "AC3");
});

test("AC4 — Signale les salles libres toute la journée", async ({ page }) => {
	const olivier = page.getByRole("region", { name: salleOlivier.nom });
	await expect(olivier.getByText("Libre toute la journée")).toBeVisible();
	await expect(olivier.getByRole("table")).toHaveCount(0);
	await evidence(page, "SCRUM-13", "AC4");
});

test("AC5 — Affiche le taux d’occupation du jour par salle", async ({
	page,
}) => {
	await expect(
		page.getByRole("region", { name: salleAtlas.nom }),
	).toContainText(/Occupation\s*:\s*25\s*%/);
	await expect(
		page.getByRole("region", { name: salleJasmin.nom }),
	).toContainText(/Occupation\s*:\s*3,6\s*%/);
	await expect(
		page.getByRole("region", { name: salleOlivier.nom }),
	).toContainText(/Occupation\s*:\s*0\s*%/);
	await evidence(page, "SCRUM-13", "AC5");
});
