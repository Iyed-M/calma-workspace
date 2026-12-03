import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "#/components/ui/button.tsx";
import {
	Field,
	FieldError,
	FieldGroup,
	FieldLabel,
} from "#/components/ui/field.tsx";
import { Input } from "#/components/ui/input.tsx";
import type { RechercheSalles } from "#/domain/disponibilites.ts";
import {
	creerReservationSchema,
	estNatureIndividuelle,
	libellesNatureReservation,
	type NatureReservation,
	naturesReservation,
	type ReservationSaisie,
} from "#/domain/reservation.ts";
import { libellesTypeSalle, type SalleSaisie } from "#/domain/salle.ts";
import {
	aUnTarif,
	calculerDetailPrixReservation,
	type DetailPrixReservation,
	formaterMontantTnd,
	libellesTypeTarif,
} from "#/domain/tarification.ts";
import { confirmerReservation } from "#/lib/reservations.ts";

export type SalleDisponible = SalleSaisie & {
	id: string;
	tarifHoraireMillimes?: number | null;
	tarifJournalierMillimes?: number | null;
};

export type ReservationConfirmee = {
	reservationId: string;
	salle: SalleDisponible;
	date: string;
	debut: string;
	fin: string;
};

export function FormulaireReservation({
	aujourdhui,
	salle,
	criteres,
	onAnnuler,
	onConfirmee,
}: {
	aujourdhui: string;
	salle: SalleDisponible;
	criteres: RechercheSalles;
	onAnnuler: () => void;
	onConfirmee: (confirmation: ReservationConfirmee) => void;
}) {
	const {
		register,
		handleSubmit,
		watch,
		setValue,
		setError,
		reset,
		formState: { errors, isSubmitting },
	} = useForm<ReservationSaisie>({
		resolver: zodResolver(creerReservationSchema(aujourdhui, salle.capacite)),
		defaultValues: {
			salleId: salle.id,
			date: criteres.date,
			debut: criteres.debut,
			fin: criteres.fin,
			nombrePersonnes: criteres.nombrePersonnes,
		},
	});

	const [nouveauPrix, setNouveauPrix] = useState<DetailPrixReservation>();

	useEffect(() => {
		setNouveauPrix(undefined);
		reset({
			salleId: salle.id,
			date: criteres.date,
			debut: criteres.debut,
			fin: criteres.fin,
			nombrePersonnes: criteres.nombrePersonnes,
		});
	}, [salle.id, criteres, reset]);

	const natureSelectionnee = watch("nature");
	const nombrePersonnes = watch("nombrePersonnes");
	const estIndividuelle =
		natureSelectionnee !== undefined &&
		naturesReservation.includes(natureSelectionnee) &&
		estNatureIndividuelle(natureSelectionnee);
	const detailPrixInitial = aUnTarif(salle)
		? calculerDetailPrixReservation({
				debut: criteres.debut,
				fin: criteres.fin,
				tarifHoraireMillimes: salle.tarifHoraireMillimes,
				tarifJournalierMillimes: salle.tarifJournalierMillimes,
			})
		: null;
	const detailPrix = nouveauPrix ?? detailPrixInitial;

	const champNature = register("nature", {
		onChange: (evenement) => {
			const valeur = evenement.target.value as NatureReservation;
			if (estNatureIndividuelle(valeur)) {
				setValue("nombrePersonnes", 1, { shouldValidate: true });
			} else if (criteres.nombrePersonnes >= 2) {
				setValue("nombrePersonnes", criteres.nombrePersonnes, {
					shouldValidate: true,
				});
			}
		},
	});

	const soumettre = handleSubmit(async (saisie) => {
		try {
			const resultat = await confirmerReservation({
				data: { ...saisie, prixAccepte: detailPrix },
			});
			if (resultat.ok) {
				onConfirmee({
					reservationId: resultat.reservationId,
					salle,
					date: saisie.date,
					debut: saisie.debut,
					fin: saisie.fin,
				});
				return;
			}
			if ("nouveauPrix" in resultat) {
				setNouveauPrix(resultat.nouveauPrix);
				setError("root", {
					message:
						"Le tarif a changé. Vérifiez le récapitulatif et confirmez à nouveau.",
				});
				return;
			}
			for (const erreur of resultat.erreurs) {
				setError(erreur.champ ?? "root", { message: erreur.message });
			}
		} catch {
			setError("root", {
				message: "La confirmation de la réservation a échoué. Réessayez.",
			});
		}
	});

	return (
		<section
			aria-labelledby="reservation-titre"
			className="space-y-4 rounded-lg border bg-card p-5"
		>
			<div className="flex flex-wrap items-center justify-between gap-2">
				<div>
					<h3 id="reservation-titre" className="text-xl font-semibold">
						Réserver {salle.nom}
					</h3>
					<p className="text-sm text-muted-foreground">
						{libellesTypeSalle[salle.type]} · Capacité {salle.capacite}{" "}
						{salle.capacite === 1 ? "personne" : "personnes"}
					</p>
				</div>
				<Button type="button" variant="outline" onClick={onAnnuler}>
					Annuler
				</Button>
			</div>

			<form noValidate onSubmit={soumettre} className="space-y-4">
				<fieldset disabled={isSubmitting} className="space-y-4">
					<FieldGroup className="grid gap-4 sm:grid-cols-2">
						<Field data-invalid={!!errors.nature}>
							<FieldLabel htmlFor="reservation-nature">
								Nature de la réservation
							</FieldLabel>
							<select
								id="reservation-nature"
								required
								aria-invalid={!!errors.nature}
								aria-describedby="reservation-nature-erreur"
								className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm focus-visible:ring-2 focus-visible:ring-ring"
								defaultValue=""
								{...champNature}
							>
								<option value="" disabled>
									Choisir une nature
								</option>
								{naturesReservation.map((nature) => (
									<option key={nature} value={nature}>
										{libellesNatureReservation[nature]}
									</option>
								))}
							</select>
							<FieldError
								id="reservation-nature-erreur"
								errors={[errors.nature]}
							/>
						</Field>

						<Field data-invalid={!!errors.nombrePersonnes}>
							<FieldLabel htmlFor="reservation-personnes">
								Nombre de personnes
							</FieldLabel>
							<Input
								id="reservation-personnes"
								type="number"
								min={1}
								step={1}
								readOnly={estIndividuelle}
								aria-invalid={!!errors.nombrePersonnes}
								aria-describedby="reservation-personnes-erreur"
								{...register("nombrePersonnes", { valueAsNumber: true })}
							/>
							<FieldError
								id="reservation-personnes-erreur"
								errors={[errors.nombrePersonnes]}
							/>
						</Field>
					</FieldGroup>

					<section
						aria-labelledby="recapitulatif-titre"
						className="rounded-md border bg-muted/40 p-4"
					>
						<h4 id="recapitulatif-titre" className="mb-2 text-sm font-semibold">
							Récapitulatif de la réservation
						</h4>
						<dl className="grid gap-1 text-sm sm:grid-cols-2">
							<div>
								<dt className="inline font-medium">Salle : </dt>
								<dd className="inline">{salle.nom}</dd>
							</div>
							<div>
								<dt className="inline font-medium">Date : </dt>
								<dd className="inline">{criteres.date}</dd>
							</div>
							<div>
								<dt className="inline font-medium">Créneau : </dt>
								<dd className="inline">
									{criteres.debut} – {criteres.fin}
								</dd>
							</div>
							<div>
								<dt className="inline font-medium">Nature : </dt>
								<dd className="inline">
									{natureSelectionnee &&
									naturesReservation.includes(natureSelectionnee)
										? libellesNatureReservation[natureSelectionnee]
										: "Non sélectionnée"}
								</dd>
							</div>
							<div>
								<dt className="inline font-medium">Nombre de personnes : </dt>
								<dd className="inline">
									{Number.isFinite(nombrePersonnes) ? nombrePersonnes : "—"}
								</dd>
							</div>
							<div>
								<dt className="inline font-medium">Prix : </dt>
								<dd className="inline">
									{detailPrix
										? `${formaterMontantTnd(detailPrix.prixMillimes)} (${libellesTypeTarif[detailPrix.typeTarif]})`
										: "—"}
								</dd>
							</div>
						</dl>
					</section>

					<FieldError errors={[errors.root, errors.fin]} />

					<Button type="submit">
						{isSubmitting
							? "Confirmation en cours…"
							: "Confirmer la réservation"}
					</Button>
				</fieldset>
			</form>
		</section>
	);
}
