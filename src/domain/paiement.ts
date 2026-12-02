import { z } from "zod";

export const modesPaiement = ["especes", "carte_bancaire"] as const;
export const statutsPaiement = ["en_attente", "payee"] as const;

export type ModePaiement = (typeof modesPaiement)[number];
export type StatutPaiement = (typeof statutsPaiement)[number];

export const libellesModePaiement = {
	especes: "Espèces",
	carte_bancaire: "Carte bancaire",
} satisfies Record<ModePaiement, string>;

export const libellesStatutPaiement = {
	en_attente: "En attente",
	payee: "Payée",
} satisfies Record<StatutPaiement, string>;

export const recherchePaiementSchema = z
	.object({
		nom: z.string().trim().max(250).optional(),
		date: z.union([z.iso.date(), z.literal("")]).optional(),
	})
	.refine(({ nom, date }) => Boolean(nom || date), {
		message: "Saisissez un nom de client ou une date.",
		path: ["nom"],
	});

export const paiementSchema = z.strictObject({
	reservationId: z.uuid(),
	mode: z.enum(modesPaiement),
});

export function determinerMontantPaiement(reservation: {
	clientId: string | null;
	prixMillimes: number | null;
	statut: string;
	statutPaiement: StatutPaiement;
}) {
	if (reservation.statutPaiement === "payee") {
		return { ok: false, motif: "deja-payee" } as const;
	}
	if (
		reservation.statut !== "confirmee" ||
		!reservation.clientId ||
		reservation.prixMillimes === null
	) {
		return { ok: false, motif: "non-encaissable" } as const;
	}
	return { ok: true, montantMillimes: reservation.prixMillimes } as const;
}
