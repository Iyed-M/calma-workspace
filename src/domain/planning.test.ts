import { calculerTauxOccupation } from "./planning.ts";

describe("calculerTauxOccupation", () => {
	it("rapporte les heures réservées aux heures d’ouverture en pourcentage", () => {
		expect(calculerTauxOccupation(3.5, 14)).toBe(25);
	});

	it("renvoie zéro pour une salle libre toute la journée", () => {
		expect(calculerTauxOccupation(0, 14)).toBe(0);
	});
});
