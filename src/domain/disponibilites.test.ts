import {
	creerRechercheSallesSchema,
	dateDuCentre,
	filtrerSallesDisponibles,
	horairesDisponibles,
} from "./disponibilites.ts";

const aujourdhui = "2026-11-30";
const recherche = {
	date: aujourdhui,
	debut: "10:00",
	fin: "11:00",
	nombrePersonnes: 3,
};
const schema = creerRechercheSallesSchema(aujourdhui);
const salle = {
	id: "salle-a",
	active: true,
	capacite: 3,
	tarifHoraireMillimes: 5000,
	tarifJournalierMillimes: 30000,
};

test("la date de référence est celle du centre à Tunis", () => {
	expect(dateDuCentre(new Date("2026-11-29T23:30:00Z"))).toBe(aujourdhui);
});

test.each([
	[{ date: "2026-11-29" }, "La date ne peut pas être passée."],
	[{ date: "2026-12-31" }, "La date doit être dans les 30 prochains jours."],
	[{ date: "2026-11-31" }, "Saisissez une date valide."],
	[{ fin: "10:00" }, "L’heure de fin doit être après l’heure de début."],
	[{ fin: "09:30" }, "L’heure de fin doit être après l’heure de début."],
	[{ debut: "07:30" }, "Le centre est ouvert de 08:00 à 22:00."],
	[{ fin: "22:30" }, "Le centre est ouvert de 08:00 à 22:00."],
	[{ debut: "10:15" }, "Choisissez une heure par pas de 30 minutes."],
	[{ nombrePersonnes: 0 }, "Saisissez un nombre entier d’au moins 1 personne."],
])("la recherche refuse %j", (modification, message) => {
	const resultat = schema.safeParse({ ...recherche, ...modification });
	expect(resultat.success).toBe(false);
	if (!resultat.success) {
		expect(resultat.error.issues.map((erreur) => erreur.message)).toContain(
			message,
		);
	}
});

test("le 30e jour et les bornes d’ouverture sont inclus", () => {
	expect(
		schema.safeParse({
			...recherche,
			date: "2026-12-30",
			debut: "08:00",
			fin: "16:00",
		}).success,
	).toBe(true);
	expect(
		schema.safeParse({ ...recherche, debut: "14:00", fin: "22:00" }).success,
	).toBe(true);
});

test("les horaires sont proposés toutes les 30 minutes entre 08:00 et 22:00", () => {
	expect(horairesDisponibles).toHaveLength(29);
	expect(horairesDisponibles.slice(0, 3)).toEqual(["08:00", "08:30", "09:00"]);
	expect(horairesDisponibles.at(-1)).toBe("22:00");
});

test("le filtre retient les salles actives dont la capacité est suffisante et qui ont un tarif", () => {
	expect(
		filtrerSallesDisponibles(
			[
				salle,
				{ ...salle, id: "salle-b", active: false },
				{ ...salle, id: "salle-c", capacite: 2 },
				{
					...salle,
					id: "salle-sans-tarif",
					tarifHoraireMillimes: null,
					tarifJournalierMillimes: null,
				},
			],
			[],
			recherche,
		),
	).toEqual([salle]);
});

test.each([
	["09:45", "10:15"],
	["09:00", "09:46"],
	["11:14", "12:00"],
])("un conflit ou un tampon incomplet (%s–%s) exclut la salle", (debut, fin) => {
	expect(
		filtrerSallesDisponibles(
			[salle],
			[{ salleId: salle.id, date: aujourdhui, debut, fin }],
			recherche,
		),
	).toEqual([]);
});

test.each([
	["09:00", "09:45", aujourdhui, salle.id],
	["11:15", "12:00", aujourdhui, salle.id],
	["10:00", "11:00", "2026-12-01", salle.id],
	["10:00", "11:00", aujourdhui, "autre-salle"],
])("un tampon exact ou une réservation indépendante conserve la salle", (debut, fin, date, salleId) => {
	expect(
		filtrerSallesDisponibles(
			[salle],
			[{ salleId, date, debut, fin }],
			recherche,
		),
	).toEqual([salle]);
});
