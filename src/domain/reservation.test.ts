import {
	creerReservationSchema,
	estNatureIndividuelle,
	libellesNatureReservation,
	naturesReservation,
	validateReservation,
	verifierCompatibiliteNatureSalle,
} from "./reservation.ts";

const aujourdhui = "2026-12-01";
const salleId = "11111111-1111-4111-8111-111111111111";
const schema = creerReservationSchema(aujourdhui);

const demandeBase = {
	salleId,
	date: aujourdhui,
	debut: "10:00",
	fin: "11:00",
	nature: "reunion" as const,
	nombrePersonnes: 3,
};

test("les quatre natures de réservation sont définies avec leurs libellés", () => {
	expect(naturesReservation).toEqual([
		"etude-personnelle",
		"tache-personnelle",
		"reunion",
		"formation-groupe",
	]);
	expect(libellesNatureReservation["etude-personnelle"]).toBe(
		"Étude personnelle",
	);
	expect(libellesNatureReservation["tache-personnelle"]).toBe(
		"Tâche personnelle",
	);
	expect(libellesNatureReservation.reunion).toBe("Réunion");
	expect(libellesNatureReservation["formation-groupe"]).toBe(
		"Formation de groupe",
	);
});

test("AC2 — une nature individuelle exige exactement 1 personne", () => {
	expect(estNatureIndividuelle("etude-personnelle")).toBe(true);
	expect(estNatureIndividuelle("tache-personnelle")).toBe(true);

	expect(
		schema.safeParse({
			...demandeBase,
			nature: "etude-personnelle",
			nombrePersonnes: 1,
		}).success,
	).toBe(true);

	const refus = schema.safeParse({
		...demandeBase,
		nature: "tache-personnelle",
		nombrePersonnes: 2,
	});
	expect(refus.success).toBe(false);
	if (!refus.success) {
		expect(refus.error.issues[0]?.path).toEqual(["nombrePersonnes"]);
		expect(refus.error.issues[0]?.message).toBe(
			"Une réservation individuelle est limitée à 1 personne.",
		);
	}
});

test("AC2 — une nature de groupe exige au moins 2 personnes", () => {
	expect(estNatureIndividuelle("reunion")).toBe(false);
	expect(estNatureIndividuelle("formation-groupe")).toBe(false);

	expect(
		schema.safeParse({
			...demandeBase,
			nature: "formation-groupe",
			nombrePersonnes: 2,
		}).success,
	).toBe(true);

	const refus = schema.safeParse({
		...demandeBase,
		nature: "reunion",
		nombrePersonnes: 1,
	});
	expect(refus.success).toBe(false);
	if (!refus.success) {
		expect(refus.error.issues[0]?.path).toEqual(["nombrePersonnes"]);
		expect(refus.error.issues[0]?.message).toBe(
			"Une réservation de groupe nécessite au moins 2 personnes.",
		);
	}
});

test.each([
	["etude-personnelle", "box-individuel", true],
	["tache-personnelle", "box-individuel", true],
	["reunion", "salle-reunion", true],
	["formation-groupe", "salle-formation", true],
	["etude-personnelle", "salle-reunion", false],
	["tache-personnelle", "salle-formation", false],
	["reunion", "box-individuel", false],
	["reunion", "salle-formation", false],
	["formation-groupe", "salle-reunion", false],
	["formation-groupe", "box-individuel", false],
] as const)("AC3 — compatibilité %s avec %s -> %s", (nature, typeSalle, attendu) => {
	const erreur = verifierCompatibiliteNatureSalle(nature, typeSalle);
	if (attendu) {
		expect(erreur).toBeNull();
	} else {
		expect(erreur).not.toBeNull();
		expect(erreur?.code).toBe("incompatibilite-salle");
		expect(erreur?.champ).toBe("nature");
		expect(erreur?.message).toContain(libellesNatureReservation[nature]);
	}
});

test("le schéma refuse un créneau invalide ou une salle invalide", () => {
	expect(
		schema.safeParse({ ...demandeBase, salleId: "pas-un-uuid" }).success,
	).toBe(false);
	expect(schema.safeParse({ ...demandeBase, date: "2026-11-30" }).success).toBe(
		false,
	);
	expect(schema.safeParse({ ...demandeBase, fin: "09:30" }).success).toBe(
		false,
	);
});

test("US06 — la validation refuse le chevauchement avec un créneau confirmé", () => {
	const salle = {
		id: salleId,
		type: "salle-reunion" as const,
		active: true,
		capacite: 6,
		tarifHoraireMillimes: 5000,
		tarifJournalierMillimes: 30000,
	};
	const creneauConfirme = {
		date: aujourdhui,
		debut: "09:30:00",
		fin: "10:30:00",
	};

	expect(validateReservation(demandeBase, salle, [creneauConfirme])).toEqual([
		{
			code: "chevauchement",
			message: "Cette salle est déjà réservée sur ce créneau",
		},
	]);
	expect(validateReservation(demandeBase, salle, [])).toEqual([]);
});
describe("US12 — règles de réservation", () => {
	const salle = {
		id: salleId,
		type: "salle-reunion" as const,
		active: true,
		capacite: 3,
		tarifHoraireMillimes: 5000,
		tarifJournalierMillimes: 30000,
	};

	test("AC1 — la capacité est inclusive côté formulaire et côté serveur", () => {
		const demande = { ...demandeBase, nombrePersonnes: 4 };
		const formulaire = creerReservationSchema(aujourdhui, salle.capacite);
		expect(formulaire.safeParse(demandeBase).success).toBe(true);
		expect(formulaire.safeParse(demande).success).toBe(false);
		expect(validateReservation(demande, salle, [])).toEqual([
			expect.objectContaining({ code: "capacite", champ: "nombrePersonnes" }),
		]);
		expect(validateReservation(demandeBase, salle, [])).toEqual([]);
	});

	test.each([
		["10:15", false],
		["10:30", true],
		["18:00", true],
		["18:30", false],
	])("AC2 — un créneau de 10:00 à %s respecte les bornes : %s", (fin, accepte) => {
		const resultat = schema.safeParse({ ...demandeBase, fin });
		expect(resultat.success).toBe(accepte);
		if (!resultat.success) {
			expect(resultat.error.issues).toContainEqual(
				expect.objectContaining({
					path: ["fin"],
					message:
						"La durée de réservation doit être comprise entre 30 minutes et 8 heures.",
				}),
			);
		}
	});

	test.each([
		["09:00:00", "10:00:00"],
		["09:00:00", "09:45:01"],
		["11:14:59", "12:00:00"],
	])("AC3 — un écart trop court avec %s – %s est refusé", (debut, fin) => {
		expect(
			validateReservation(demandeBase, salle, [
				{ date: aujourdhui, debut, fin },
			]),
		).toEqual([expect.objectContaining({ code: "tampon" })]);
	});

	test.each([
		["09:00:00", "09:45:00"],
		["11:15:00", "12:00:00"],
	])("AC4 — un écart exact de 15 minutes avec %s – %s est accepté", (debut, fin) => {
		expect(
			validateReservation(demandeBase, salle, [
				{ date: aujourdhui, debut, fin },
			]),
		).toEqual([]);
	});
});

test("US14 AC3 — une salle sans tarif ne peut pas être réservée", () => {
	const salleSansTarif = {
		id: salleId,
		type: "salle-reunion" as const,
		active: true,
		capacite: 6,
		tarifHoraireMillimes: null,
		tarifJournalierMillimes: null,
	};
	expect(validateReservation(demandeBase, salleSansTarif, [])).toEqual([
		expect.objectContaining({
			code: "tarif-manquant",
			champ: "salleId",
		}),
	]);
});
