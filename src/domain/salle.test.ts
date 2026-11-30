import { salleSchema } from "./salle.ts";

const box = {
	nom: "Box Jasmin",
	type: "box-individuel",
	capacite: 1,
	equipements: ["wifi", "prises-electriques"],
};

test("AC2 — le nom est obligatoire et les espaces autour du nom sont retirés", () => {
	expect(salleSchema.parse({ ...box, nom: " Box Jasmin " }).nom).toBe(
		"Box Jasmin",
	);
	expect(salleSchema.safeParse({ ...box, nom: "  " }).success).toBe(false);
});

test("AC2 — le type de salle doit être proposé par le centre", () => {
	expect(salleSchema.safeParse({ ...box, type: "terrasse" }).success).toBe(
		false,
	);
});

test("AC2 — plusieurs équipements autorisés peuvent être sélectionnés", () => {
	expect(salleSchema.parse(box).equipements).toEqual(box.equipements);
	expect(
		salleSchema.safeParse({ ...box, equipements: ["cuisine"] }).success,
	).toBe(false);
});

test.each([0, -1, 1.5])("AC2 — la capacité %s est refusée", (capacite) => {
	expect(salleSchema.safeParse({ ...box, capacite }).success).toBe(false);
});

test("AC3 — un box individuel a une capacité de 1", () => {
	expect(salleSchema.safeParse(box).success).toBe(true);
	expect(salleSchema.safeParse({ ...box, capacite: 2 }).success).toBe(false);
});

test.each([
	"salle-reunion",
	"salle-formation",
])("AC3 — le type %s exige au moins 2 places", (type) => {
	expect(salleSchema.safeParse({ ...box, type }).success).toBe(false);
	expect(salleSchema.safeParse({ ...box, type, capacite: 2 }).success).toBe(
		true,
	);
});
