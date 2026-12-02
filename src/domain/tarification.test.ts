import {
	calculerDetailPrixReservation,
	calculerPrixReservation,
	dinarsEnMillimes,
	formaterMontantTnd,
	libellesTypeTarif,
	millimesEnDinars,
	tarifSchema,
} from "./tarification.ts";

describe("US14 — tarification des salles", () => {
	test("AC1 — accepte un tarif horaire et un tarif journalier strictement positifs en TND", () => {
		expect(
			tarifSchema.safeParse({ tarifHoraire: 5, tarifJournalier: 30 }).success,
		).toBe(true);
		expect(
			tarifSchema.safeParse({ tarifHoraire: 7.5, tarifJournalier: 50 }).success,
		).toBe(true);
		expect(
			tarifSchema.safeParse({ tarifHoraire: 2.255, tarifJournalier: 18 })
				.success,
		).toBe(true);
	});

	test.each([
		{ tarifHoraire: 0, tarifJournalier: 30 },
		{ tarifHoraire: -5, tarifJournalier: 30 },
		{ tarifHoraire: 5, tarifJournalier: 0 },
		{ tarifHoraire: 5, tarifJournalier: -10 },
		{ tarifHoraire: Number.NaN, tarifJournalier: 30 },
		{ tarifHoraire: 5, tarifJournalier: 30.1234 },
	])("AC1 — refuse les tarifs invalides %j", (saisie) => {
		expect(tarifSchema.safeParse(saisie).success).toBe(false);
	});

	test("AC2 — le tarif journalier doit être strictement inférieur à 8 × le tarif horaire", () => {
		expect(
			tarifSchema.safeParse({ tarifHoraire: 5, tarifJournalier: 39.999 })
				.success,
		).toBe(true);

		for (const tarifJournalier of [40, 45]) {
			const resultat = tarifSchema.safeParse({
				tarifHoraire: 5,
				tarifJournalier,
			});
			expect(resultat.success).toBe(false);
			if (!resultat.success) {
				expect(resultat.error.issues).toContainEqual(
					expect.objectContaining({
						path: ["tarifJournalier"],
						message:
							"Le tarif journalier doit être inférieur à 8 fois le tarif horaire.",
					}),
				);
			}
		}
	});

	test("conversion dinars <-> millimes et formatage TND", () => {
		expect(dinarsEnMillimes(5)).toBe(5000);
		expect(dinarsEnMillimes(7.5)).toBe(7500);
		expect(millimesEnDinars(7500)).toBe(7.5);
		expect(formaterMontantTnd(7500)).toBe("7,500 TND");
		expect(formaterMontantTnd(30000)).toBe("30,000 TND");
	});

	test.each([
		["10:00", "11:30", 7500],
		["09:00", "13:00", 20000],
		["09:00", "16:00", 30000],
	])("calcul du prix pour %s–%s -> %i millimes", (debut, fin, attendu) => {
		expect(
			calculerPrixReservation({
				debut,
				fin,
				tarifHoraireMillimes: 5000,
				tarifJournalierMillimes: 30000,
			}),
		).toBe(attendu);
	});
});

describe("US07 — prix de la réservation et type de tarif", () => {
	test.each([
		["10:00", "11:30", 7500, "horaire", "tarif horaire"],
		["09:00", "13:00", 20000, "horaire", "tarif horaire"],
		["09:00", "16:00", 30000, "journalier", "tarif journalier"],
		["09:00", "15:00", 30000, "journalier", "tarif journalier"],
		["08:30", "09:00", 2500, "horaire", "tarif horaire"],
	] as const)("AC1 & AC5 — %s–%s (5 TND/h, 30 TND/j) -> %i millimes (%s)", (debut, fin, prixMillimes, typeTarif, libelle) => {
		const detail = calculerDetailPrixReservation({
			debut,
			fin,
			tarifHoraireMillimes: 5000,
			tarifJournalierMillimes: 30000,
		});
		expect(detail).toEqual({ prixMillimes, typeTarif });
		expect(libellesTypeTarif[detail.typeTarif]).toBe(libelle);
	});
});
