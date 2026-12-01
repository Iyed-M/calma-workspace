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
