import { zodResolver } from "@hookform/resolvers/zod";
import { Link } from "@tanstack/react-router";
import { useId, useState } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { Button, buttonVariants } from "#/components/ui/button.tsx";
import { Field, FieldError, FieldLabel } from "#/components/ui/field.tsx";
import { Input } from "#/components/ui/input.tsx";
import {
	libellesModePaiement,
	libellesStatutPaiement,
	modesPaiement,
	paiementSchema,
	recherchePaiementSchema,
} from "#/domain/paiement.ts";
import { formaterCreneau, formaterDateReservation } from "#/domain/recu.ts";
import { formaterMontantTnd } from "#/domain/tarification.ts";
import { enregistrerPaiement, rechercherPaiements } from "#/lib/paiements.ts";

type ReservationPaiement = Awaited<
	ReturnType<typeof rechercherPaiements>
>[number];
type Filtres = z.input<typeof recherchePaiementSchema>;
type PaiementSaisie = z.input<typeof paiementSchema>;

export function RecherchePaiements() {
	const [reservations, setReservations] = useState<
		ReservationPaiement[] | null
	>(null);
	const [encaissements, setEncaissements] = useState<Record<string, string>>(
		{},
	);
	const recherche = useForm<Filtres>({
		resolver: zodResolver(recherchePaiementSchema),
		defaultValues: { nom: "", date: "" },
	});

	const erreurs = recherche.formState.errors;
	return (
		<>
			<form
				className="rounded-lg border p-4"
				onSubmit={recherche.handleSubmit(async (data) => {
					try {
						setReservations(await rechercherPaiements({ data }));
					} catch {
						recherche.setError("root", {
							message: "La recherche a échoué. Réessayez.",
						});
					}
				})}
			>
				<div className="grid items-start gap-3 sm:grid-cols-[1fr_1fr_auto]">
					<Field>
						<FieldLabel htmlFor="nom-client">Nom du client</FieldLabel>
						<Input
							id="nom-client"
							type="search"
							{...recherche.register("nom")}
						/>
						<FieldError errors={[erreurs.nom]} />
					</Field>
					<Field>
						<FieldLabel htmlFor="date-reservation">
							Date de réservation
						</FieldLabel>
						<Input
							id="date-reservation"
							type="date"
							{...recherche.register("date")}
						/>
						<FieldError errors={[erreurs.date]} />
					</Field>
					<Button
						className="sm:mt-6"
						type="submit"
						disabled={recherche.formState.isSubmitting}
					>
						Rechercher
					</Button>
				</div>
				<FieldError errors={[erreurs.root]} />
			</form>

			{reservations?.length === 0 && (
				<output>Aucune réservation trouvée.</output>
			)}
			{reservations && reservations.length > 0 && (
				<ul className="grid gap-4 sm:grid-cols-2">
					{reservations.map((reservation) => {
						const paiementId =
							reservation.paiementId ?? encaissements[reservation.id];
						return (
							<li
								key={reservation.id}
								className="space-y-3 rounded-lg border p-4"
							>
								<div className="space-y-1">
									<h2 className="font-semibold">
										{reservation.nomClient ?? "Client non renseigné"}
									</h2>
									<p>
										{reservation.nomSalle} ·{" "}
										{formaterDateReservation(reservation.date)}
									</p>
									<p>{formaterCreneau(reservation.debut, reservation.fin)}</p>
									<p>
										<span className="font-medium">Montant</span>{" "}
										{reservation.prixMillimes === null
											? "Non renseigné"
											: formaterMontantTnd(reservation.prixMillimes)}
									</p>
									<p>
										<span className="font-medium">Statut</span>{" "}
										{
											libellesStatutPaiement[
												paiementId ? "payee" : reservation.statutPaiement
											]
										}
									</p>
								</div>
								{paiementId ? (
									<Link
										to="/recus/$paiementId"
										params={{ paiementId }}
										className={buttonVariants({ variant: "outline" })}
									>
										Consulter le reçu
									</Link>
								) : (
									reservation.statutPaiement === "en_attente" &&
									(reservation.clientId && reservation.prixMillimes !== null ? (
										<FormulairePaiement
											reservationId={reservation.id}
											onPaiement={(id) =>
												setEncaissements((actuels) => ({
													...actuels,
													[reservation.id]: id,
												}))
											}
										/>
									) : (
										<p className="text-sm">
											Le client et le montant doivent être renseignés pour
											enregistrer un paiement.
										</p>
									))
								)}
							</li>
						);
					})}
				</ul>
			)}
		</>
	);
}

const erreursPaiement = {
	"deja-payee":
		"Cette réservation est déjà payée. Relancez la recherche pour consulter son reçu.",
	"non-encaissable": "Cette réservation ne peut pas être encaissée.",
	introuvable: "Cette réservation est introuvable.",
};

function FormulairePaiement({
	reservationId,
	onPaiement,
}: {
	reservationId: string;
	onPaiement: (id: string) => void;
}) {
	const selectId = useId();
	const formulaire = useForm<PaiementSaisie>({
		resolver: zodResolver(paiementSchema),
		defaultValues: { reservationId, mode: "especes" },
	});
	return (
		<form
			className="space-y-3 border-t pt-3"
			onSubmit={formulaire.handleSubmit(async (data) => {
				try {
					const resultat = await enregistrerPaiement({ data });
					if (resultat.ok) {
						onPaiement(resultat.paiementId);
					} else {
						formulaire.setError("root", {
							message: erreursPaiement[resultat.motif],
						});
					}
				} catch {
					formulaire.setError("root", {
						message:
							"L’enregistrement a échoué. Relancez la recherche pour vérifier le statut.",
					});
				}
			})}
		>
			<Field>
				<FieldLabel htmlFor={selectId}>Mode de paiement</FieldLabel>
				<select
					id={selectId}
					className="border-input h-9 rounded-md border bg-background px-2 text-sm"
					{...formulaire.register("mode")}
				>
					{modesPaiement.map((mode) => (
						<option value={mode} key={mode}>
							{libellesModePaiement[mode]}
						</option>
					))}
				</select>
				<FieldError errors={[formulaire.formState.errors.mode]} />
			</Field>
			<Button type="submit" disabled={formulaire.formState.isSubmitting}>
				Enregistrer le paiement
			</Button>
			<FieldError errors={[formulaire.formState.errors.root]} />
		</form>
	);
}
