import {
	determinerMontantPaiement,
	paiementSchema,
	recherchePaiementSchema,
} from "./paiement.ts";

const reservation = {
	clientId: "client",
	prixMillimes: 12500,
	statut: "confirmee",
	statutPaiement: "en_attente",
} as const;

test("AC1 — la recherche accepte un nom ou une date et exige un filtre", () => {
	expect(recherchePaiementSchema.parse({ nom: "  Amira  " }).nom).toBe("Amira");
	expect(
		recherchePaiementSchema.safeParse({ date: "2026-12-08" }).success,
	).toBe(true);
	expect(
		recherchePaiementSchema.safeParse({ date: "2026-02-30" }).success,
	).toBe(false);
	expect(recherchePaiementSchema.safeParse({ nom: "  " }).success).toBe(false);
});

test("AC2 — le paiement accepte les espèces et la carte sans montant fourni", () => {
	const reservationId = "5bd67613-2992-4544-8361-f141c226b20a";
	for (const mode of ["especes", "carte_bancaire"]) {
		expect(paiementSchema.safeParse({ reservationId, mode }).success).toBe(
			true,
		);
		expect(
			paiementSchema.safeParse({ reservationId, mode, montantMillimes: 1 })
				.success,
		).toBe(false);
	}
	expect(
		paiementSchema.safeParse({ reservationId, mode: "cheque" }).success,
	).toBe(false);
	expect(determinerMontantPaiement(reservation)).toEqual({
		ok: true,
		montantMillimes: 12500,
	});
});

test("AC2 — une réservation non confirmée ou sans client ni prix enregistré ne peut pas être encaissée", () => {
	expect(
		determinerMontantPaiement({ ...reservation, statut: "annulee" }),
	).toMatchObject({ ok: false });
	expect(
		determinerMontantPaiement({ ...reservation, clientId: null }),
	).toMatchObject({ ok: false });
	expect(
		determinerMontantPaiement({ ...reservation, prixMillimes: null }),
	).toMatchObject({ ok: false });
});

test("AC6 — une réservation payée est refusée", () => {
	expect(
		determinerMontantPaiement({ ...reservation, statutPaiement: "payee" }),
	).toEqual({ ok: false, motif: "deja-payee" });
});
