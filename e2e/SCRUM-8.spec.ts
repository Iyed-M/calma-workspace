import { randomUUID } from "node:crypto";
import { setTimeout } from "node:timers/promises";
import {
	type APIRequestContext,
	expect,
	type Page,
	test,
} from "@playwright/test";
import { hashPassword } from "better-auth/crypto";
import { eq, inArray, max } from "drizzle-orm";
import { db } from "../src/db/index.ts";
import { account, user } from "../src/db/schema-auth.ts";
import { reservation } from "../src/db/schema-reservations.ts";
import { salle } from "../src/db/schema-salles.ts";
import { ajouterJours, dateDuCentre } from "../src/domain/disponibilites.ts";
import { horizonRechercheJours } from "../src/domain/parametres-centre.ts";
import { evidence } from "./evidence.ts";

const identifiant = randomUUID();
const email = `client-${identifiant}@calma.test`;
const motDePasse = `Test-${identifiant}`;
const salleIds: string[] = [];
let cookies: Awaited<ReturnType<APIRequestContext["storageState"]>>["cookies"];

test.beforeAll(async ({ playwright, baseURL }) => {
	if (!baseURL) throw new Error("Configurez la baseURL Playwright.");
	const password = await hashPassword(motDePasse);
	await db.transaction(async (tx) => {
		await tx.insert(user).values({
			id: identifiant,
			name: "Client de test",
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

async function ajouterSalle(nom: string, capacite = 8, active = true) {
	const id = randomUUID();
	salleIds.push(id);
	await db.insert(salle).values({
		id,
		nom: `${nom} · ${identifiant.slice(0, 8)}`,
		type: "salle-reunion",
		capacite,
		equipements: ["wifi", "videoprojecteur"],
		active,
		tarifHoraireMillimes: 5000,
		tarifJournalierMillimes: 30000,
	});
	return id;
}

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
		date = ajouterJours(dateDuCentre(), 1),
		debut = "10:00",
		fin = "11:00",
		personnes = "8",
	} = {},
) {
	await page.getByLabel("Date", { exact: true }).fill(date);
	await page.getByLabel("Heure de début").selectOption(debut);
	await page.getByLabel("Heure de fin").selectOption(fin);
	await page.getByLabel("Nombre de personnes").fill(personnes);
	await page.getByRole("button", { name: "Rechercher", exact: true }).click();
}

function titreSalle(page: Page, nom: string) {
	return page.getByRole("heading", {
		name: `${nom} · ${identifiant.slice(0, 8)}`,
		exact: true,
	});
}

test("AC1 — le client recherche avec la date, les deux heures et le nombre de personnes", async ({
	page,
}) => {
	const salleId = await ajouterSalle("Atlas");
	const date = ajouterJours(dateDuCentre(), 2);
	await db
		.insert(reservation)
		.values({ salleId, date, debut: "10:30", fin: "11:30" });
	await chercher(page, { date, debut: "09:00", fin: "10:00", personnes: "8" });
	await expect(titreSalle(page, "Atlas")).toBeVisible();
	await evidence(page, "SCRUM-8", "AC1");
});

test("AC2 — seules les salles actives, assez grandes et libres avec le tampon sont retenues", async ({
	page,
}) => {
	await ajouterSalle("Réserve", 8, false);
	await ajouterSalle("Petit salon", 7);
	const occupee = await ajouterSalle("Horizon");
	const tamponInsuffisant = await ajouterSalle("Cèdre");
	const tamponExact = await ajouterSalle("Jasmin");
	const date = ajouterJours(dateDuCentre(), 1);
	await db.insert(reservation).values([
		{ salleId: occupee, date, debut: "10:30", fin: "11:30" },
		{ salleId: tamponInsuffisant, date, debut: "11:00", fin: "12:00" },
		{ salleId: tamponExact, date, debut: "09:00", fin: "09:45" },
		{
			salleId: tamponExact,
			date: ajouterJours(date, 1),
			debut: "10:00",
			fin: "11:00",
		},
	]);
	await chercher(page, { date });
	await expect(titreSalle(page, "Jasmin")).toBeVisible();
	for (const nom of ["Réserve", "Petit salon", "Horizon", "Cèdre"]) {
		await expect(titreSalle(page, nom)).toHaveCount(0);
	}
	await evidence(page, "SCRUM-8", "AC2");
});

test("AC3 — chaque résultat affiche le nom, le type, la capacité et les équipements", async ({
	page,
}) => {
	await ajouterSalle("Carthage", 12);
	await chercher(page, { personnes: "12" });
	const resultat = page
		.getByRole("listitem")
		.filter({ has: titreSalle(page, "Carthage") });
	await expect(resultat).toContainText("Salle de réunion");
	await expect(resultat).toContainText("12 personnes");
	await expect(resultat).toContainText("Wi-Fi, Vidéoprojecteur");
	await evidence(page, "SCRUM-8", "AC3");
});

test("AC4 — les dates et les heures invalides donnent des messages explicites", async ({
	page,
}) => {
	const aujourdhui = dateDuCentre();
	await chercher(page, { date: ajouterJours(aujourdhui, -1) });
	await expect(page.getByRole("alert")).toHaveText(
		"La date ne peut pas être passée.",
	);

	await chercher(page, {
		date: ajouterJours(aujourdhui, horizonRechercheJours + 1),
	});
	await expect(page.getByRole("alert")).toHaveText(
		"La date doit être dans les 30 prochains jours.",
	);

	// Le menu omet les heures hors ouverture. Injecter une option vérifie le refus de la saisie.
	await page
		.getByLabel("Heure de début")
		.evaluate((select: HTMLSelectElement) => {
			select.add(new Option("07:30", "07:30"));
		});
	await chercher(page, { debut: "07:30" });
	await expect(page.getByRole("alert")).toHaveText(
		"Le centre est ouvert de 08:00 à 22:00.",
	);

	await chercher(page, { date: ajouterJours(aujourdhui, -1), fin: "10:00" });
	await expect(
		page
			.getByRole("alert")
			.filter({ hasText: "L’heure de fin doit être après l’heure de début." }),
	).toBeVisible();
	await evidence(page, "SCRUM-8", "AC4");
});

test("AC5 — les heures proposées sont espacées de 30 minutes", async ({
	page,
}) => {
	for (const nom of ["Heure de début", "Heure de fin"]) {
		const horaires = await page
			.getByLabel(nom)
			.getByRole("option")
			.allTextContents();
		expect(horaires).toHaveLength(30);
		expect(horaires.slice(1, 4)).toEqual(["08:00", "08:30", "09:00"]);
		expect(horaires.at(-1)).toBe("22:00");
		expect(horaires.slice(1).every((heure) => /:(00|30)$/.test(heure))).toBe(
			true,
		);
	}
	await page.getByLabel("Heure de début").selectOption("08:00");
	await page.getByLabel("Heure de fin").selectOption("08:30");
	await evidence(page, "SCRUM-8", "AC5");
});

test("AC6 — la recherche affiche un message quand aucune salle ne correspond", async ({
	page,
}) => {
	const [resultat] = await db
		.select({ capacite: max(salle.capacite) })
		.from(salle);
	await chercher(page, { personnes: String((resultat.capacite ?? 0) + 1) });
	await expect(
		page.getByText("Aucune salle disponible pour ce créneau", { exact: true }),
	).toBeVisible();
	await evidence(page, "SCRUM-8", "AC6");
});
