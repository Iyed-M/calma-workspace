import { randomUUID } from "node:crypto";
import { setTimeout } from "node:timers/promises";
import {
	type APIRequestContext,
	expect,
	type Page,
	test,
} from "@playwright/test";
import { hashPassword } from "better-auth/crypto";
import { inArray } from "drizzle-orm";
import { db } from "../src/db/index.ts";
import { initialiserPersonnel } from "../src/db/personnel.ts";
import { account, user } from "../src/db/schema-auth.ts";
import { evidence } from "./evidence.ts";

const suffixe = randomUUID();
const motDePasse = `Pw-${suffixe}`;
const personnel = [
	{
		role: "gerant",
		nom: "Gérant",
		email: `gerant-${suffixe}@calma.test`,
		chemin: "/gestion/salles",
		titre: "Gestion des salles",
	},
	{
		role: "agent-suivi",
		nom: "Agent de suivi",
		email: `suivi-${suffixe}@calma.test`,
		chemin: "/planning",
		titre: "Planning du jour",
	},
	{
		role: "agent-paiement",
		nom: "Agent de paiement",
		email: `paiement-${suffixe}@calma.test`,
		chemin: "/paiements",
		titre: "Paiements",
	},
] as const;
const client = {
	email: `client-${suffixe}@calma.test`,
	chemin: "/espace-client",
	titre: "Espace client",
};

test.describe.configure({ timeout: 60_000 });

async function avecLimiteConnexion<
	T extends {
		status(): number;
		headers(): Record<string, string>;
	},
>(envoyer: () => Promise<T>): Promise<T> {
	const reponse = await envoyer();
	if (reponse.status() !== 429) return reponse;
	const secondes = Number(reponse.headers()["x-retry-after"]);
	expect(secondes).toBeGreaterThan(0);
	await setTimeout(secondes * 1000 + 250);
	return envoyer();
}

function connexionApi(
	request: APIRequestContext,
	email: string,
	baseURL: string,
) {
	return avecLimiteConnexion(() =>
		request.post("/api/auth/sign-in/email", {
			headers: { Origin: baseURL },
			data: { email, password: motDePasse },
		}),
	);
}

test.beforeAll(async () => {
	await initialiserPersonnel(
		personnel.map(({ role, nom, email }) => ({ role, nom, email, motDePasse })),
	);
	const id = randomUUID();
	const password = await hashPassword(motDePasse);
	await db.transaction(async (tx) => {
		await tx.insert(user).values({
			id,
			name: "Client de test",
			email: client.email,
			profil: "etudiant",
		});
		await tx.insert(account).values({
			id: randomUUID(),
			userId: id,
			accountId: id,
			providerId: "credential",
			password,
		});
	});
});

test.afterAll(async () => {
	await db
		.delete(user)
		.where(
			inArray(user.email, [
				...personnel.map(({ email }) => email),
				client.email,
			]),
		);
});

async function remplirConnexion(
	page: Page,
	email: string,
	password = motDePasse,
) {
	await page.getByLabel("Email").fill(email);
	await page.getByLabel("Mot de passe").fill(password);
	return avecLimiteConnexion(async () => {
		const [reponse] = await Promise.all([
			page.waitForResponse((response) =>
				response.url().endsWith("/api/auth/sign-in/email"),
			),
			page.getByRole("button", { name: "Se connecter" }).click(),
		]);
		return reponse;
	});
}

test("AC1 — la connexion ouvre l’espace correspondant à chacun des quatre rôles", async ({
	page,
}) => {
	for (const compte of [...personnel, client]) {
		await page.context().clearCookies();
		await page.goto("/connexion");
		await remplirConnexion(page, compte.email);
		await expect(page).toHaveURL(compte.chemin);
		await expect(
			page.getByRole("heading", { name: compte.titre }),
		).toBeVisible();
	}
	await evidence(page, "SCRUM-6", "AC1");
});

test("AC2 — les identifiants invalides affichent le même message", async ({
	page,
}) => {
	await page.goto("/connexion");
	for (const email of [client.email, `inconnu-${suffixe}@calma.test`]) {
		const reponse = await remplirConnexion(
			page,
			email,
			"mot-de-passe-incorrect",
		);
		expect(reponse.status()).toBe(401);
		await expect(page.getByRole("alert")).toHaveText(
			"Email ou mot de passe incorrect",
		);
		await expect(page).toHaveURL("/connexion");
	}
	await evidence(page, "SCRUM-6", "AC2");
});

test("AC3 — un visiteur sans session est redirigé vers la connexion", async ({
	page,
}) => {
	await page.goto("/gestion/salles");
	await expect(page).toHaveURL("/connexion");
	await expect(page.getByRole("heading", { name: "Connexion" })).toBeVisible();
	await evidence(page, "SCRUM-6", "AC3");
});

test("AC4 — la page et l’API d’un autre rôle renvoient 403", async ({
	request,
	baseURL,
}) => {
	const connexion = await connexionApi(request, client.email, baseURL ?? "");
	expect(connexion.status()).toBe(200);
	expect((await request.get(client.chemin)).ok()).toBe(true);
	expect((await request.get("/api/espace/client")).ok()).toBe(true);
	for (const { chemin, role } of personnel) {
		expect((await request.get(chemin)).status()).toBe(403);
		expect((await request.get(`/api/espace/${role}`)).status()).toBe(403);
	}
});

test("AC5 — la déconnexion met fin à la session", async ({ page }) => {
	await page.goto("/connexion");
	await remplirConnexion(page, client.email);
	await expect(page).toHaveURL(client.chemin);
	const anciensCookies = await page.context().cookies();
	await page.getByRole("button", { name: "Se déconnecter" }).click();
	await expect(page).toHaveURL("/connexion");
	await page.goto(client.chemin);
	await expect(page).toHaveURL("/connexion");
	expect((await page.request.get("/api/espace/client")).status()).toBe(401);
	await page.context().addCookies(anciensCookies);
	expect((await page.request.get("/api/espace/client")).status()).toBe(401);
	await evidence(page, "SCRUM-6", "AC5");
});

test("AC6 — les comptes du personnel sont initialisés et l’inscription publique est fermée", async ({
	request,
	baseURL,
}) => {
	for (const { email, role } of personnel) {
		const connexion = await connexionApi(request, email, baseURL ?? "");
		expect(connexion.status(), role).toBe(200);
		const espace = await request.get(`/api/espace/${role}`);
		expect(espace.ok()).toBe(true);
		expect(await espace.json()).toMatchObject({ role });
	}
	const inscription = await request.post("/api/auth/sign-up/email", {
		headers: { Origin: baseURL ?? "" },
		data: {
			name: "Compte public",
			email: `public-${suffixe}@calma.test`,
			password: motDePasse,
			role: "gerant",
		},
	});
	expect(inscription.status()).toBe(400);
});
