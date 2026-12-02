import { type Creneau, dateDuCentre } from "./disponibilites.ts";
import { fuseauHoraireCentre } from "./parametres-centre.ts";

const formatHeureCentre = new Intl.DateTimeFormat("en-GB", {
	timeStyle: "medium",
	hourCycle: "h23",
	timeZone: fuseauHoraireCentre,
});

export function regrouperMesReservations<T extends Creneau>(
	reservations: readonly T[],
	instant: Date,
) {
	const maintenant = `${dateDuCentre(instant)}T${formatHeureCentre.format(instant)}`;
	const triees = [...reservations].sort(
		(a, b) => a.date.localeCompare(b.date) || a.debut.localeCompare(b.debut),
	);
	const aVenir: T[] = [];
	const passees: T[] = [];
	for (const reservation of triees) {
		const fin =
			reservation.fin.length === 5 ? `${reservation.fin}:00` : reservation.fin;
		const groupe = `${reservation.date}T${fin}` > maintenant ? aVenir : passees;
		groupe.push(reservation);
	}
	return { aVenir, passees: passees.reverse() };
}
