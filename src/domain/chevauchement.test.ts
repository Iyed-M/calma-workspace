import { creneauxSeChevauchent } from "./disponibilites.ts";

const reservation = { date: "2026-12-01", debut: "10:00", fin: "11:00" };

test.each([
	["09:30", "10:30"],
	["10:30", "11:30"],
	["10:00", "11:00"],
	["10:15", "10:45"],
	["09:30", "11:30"],
	["09:30:00", "10:00:00.500000"],
])("les créneaux %s–%s et 10:00–11:00 se chevauchent", (debut, fin) => {
	expect(
		creneauxSeChevauchent(reservation, { ...reservation, debut, fin }),
	).toBe(true);
});

test.each([
	["09:30", "10:00:00", reservation.date],
	["11:00:00", "11:30", reservation.date],
	["11:10", "11:40", reservation.date],
	["10:00", "11:00", "2026-12-02"],
])("le créneau %s–%s du %s ne chevauche pas la réservation", (debut, fin, date) => {
	expect(creneauxSeChevauchent(reservation, { date, debut, fin })).toBe(false);
});
