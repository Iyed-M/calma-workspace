import { expect, test } from "@playwright/test";

test("AC7 — la gestion des salles refuse les visiteurs sans session", async ({
	request,
}) => {
	const reponse = await request.get("/gestion/salles");

	expect(reponse.status()).toBe(404);
	expect(await reponse.text()).toContain("Accès réservé au gérant");
});
