import { regrouperMesReservations } from "./mes-reservations.ts";

describe("regrouperMesReservations", () => {
	test("trie les réservations à venir par date puis par heure de début", () => {
		const matin = { date: "2026-12-03", debut: "09:00", fin: "10:00" };
		const apresMidi = { date: "2026-12-03", debut: "14:00", fin: "15:00" };
		const surlendemain = { date: "2026-12-04", debut: "08:00", fin: "09:00" };
		expect(
			regrouperMesReservations(
				[surlendemain, apresMidi, matin],
				new Date("2026-12-02T10:00:00Z"),
			),
		).toEqual({ aVenir: [matin, apresMidi, surlendemain], passees: [] });
	});

	test("classe les créneaux terminés et garde celui en cours jusqu’à sa fin", () => {
		const terminee = { date: "2026-12-02", debut: "09:00", fin: "10:00" };
		const enCours = { date: "2026-12-02", debut: "09:30", fin: "10:00:01" };
		const ancienne = { date: "2026-12-01", debut: "14:00", fin: "15:00" };
		expect(
			regrouperMesReservations(
				[ancienne, enCours, terminee],
				new Date("2026-12-02T09:00:00Z"),
			),
		).toEqual({ aVenir: [enCours], passees: [terminee, ancienne] });
	});

	test("applique le changement de jour dans le fuseau du centre", () => {
		const veille = { date: "2026-12-02", debut: "21:00", fin: "22:00" };
		const jourCourant = { date: "2026-12-03", debut: "08:00", fin: "09:00" };
		expect(
			regrouperMesReservations(
				[veille, jourCourant],
				new Date("2026-12-02T23:00:00Z"),
			),
		).toEqual({ aVenir: [jourCourant], passees: [veille] });
	});
});
