import { libellesModePaiement, type ModePaiement } from "./paiement.ts";
import { fuseauHoraireCentre } from "./parametres-centre.ts";
import { formaterMontantTnd } from "./tarification.ts";

export type RecuPaiement = {
	numeroRecu: string;
	payeLe: Date;
	nomClient: string;
	nomSalle: string;
	date: string;
	debut: string;
	fin: string;
	montantMillimes: number;
	mode: ModePaiement;
	nomAgent: string;
};

export function formaterDateReservation(date: string) {
	const [annee, mois, jour] = date.split("-");
	return `${jour}/${mois}/${annee}`;
}

export function formaterCreneau(debut: string, fin: string) {
	return `${debut.slice(0, 5)} – ${fin.slice(0, 5)}`;
}

const formatDatePaiement = new Intl.DateTimeFormat("fr-TN", {
	dateStyle: "short",
	timeStyle: "short",
	hourCycle: "h23",
	timeZone: fuseauHoraireCentre,
});

export function lignesRecu(recu: RecuPaiement) {
	return [
		["Numéro du reçu", recu.numeroRecu],
		["Date du paiement", formatDatePaiement.format(recu.payeLe)],
		["Client", recu.nomClient],
		["Salle", recu.nomSalle],
		["Date de réservation", formaterDateReservation(recu.date)],
		["Créneau", formaterCreneau(recu.debut, recu.fin)],
		["Montant", formaterMontantTnd(recu.montantMillimes)],
		["Mode de paiement", libellesModePaiement[recu.mode]],
		["Agent de paiement", recu.nomAgent],
	] as const;
}
