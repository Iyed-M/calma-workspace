import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import {
	FormulaireReservation,
	type ReservationConfirmee,
	type SalleDisponible,
} from "#/components/formulaire-reservation.tsx";
import { Button } from "#/components/ui/button.tsx";
import {
	Field,
	FieldError,
	FieldGroup,
	FieldLabel,
} from "#/components/ui/field.tsx";
import { Input } from "#/components/ui/input.tsx";
import {
	ajouterJours,
	creerRechercheSallesSchema,
	horairesDisponibles,
	type RechercheSalles,
} from "#/domain/disponibilites.ts";
import { horizonRechercheJours } from "#/domain/parametres-centre.ts";
import { libellesEquipement, libellesTypeSalle } from "#/domain/salle.ts";
import { rechercherSalles } from "#/lib/recherche-salles.ts";

const champsHoraires = [
	{ champ: "debut", libelle: "Heure de début" },
	{ champ: "fin", libelle: "Heure de fin" },
] as const;

export function RechercheDisponibilites({
	aujourdhui,
}: {
	aujourdhui: string;
}) {
	const [salles, setSalles] = useState<SalleDisponible[]>();
	const [criteres, setCriteres] = useState<RechercheSalles>();
	const [salleSelectionnee, setSalleSelectionnee] = useState<SalleDisponible>();
	const [confirmation, setConfirmation] = useState<ReservationConfirmee>();
	const {
		register,
		handleSubmit,
		setError,
		formState: { errors, isSubmitting },
	} = useForm<RechercheSalles>({
		resolver: zodResolver(creerRechercheSallesSchema(aujourdhui)),
		defaultValues: { date: aujourdhui, nombrePersonnes: 1 },
	});

	async function lancerRecherche(saisie: RechercheSalles) {
		const resultat = await rechercherSalles({ data: saisie });
		if (resultat.salles) {
			setSalles(resultat.salles);
			setCriteres(saisie);
			return true;
		}
		for (const [champ, messages] of Object.entries(resultat.erreurs)) {
			setError(champ as keyof RechercheSalles, { message: messages[0] });
		}
		return false;
	}

	const soumettre = handleSubmit(async (saisie) => {
		setSalles(undefined);
		setSalleSelectionnee(undefined);
		setConfirmation(undefined);
		try {
			await lancerRecherche(saisie);
		} catch {
			setError("root", { message: "La recherche a échoué. Réessayez." });
		}
	});

	async function apresConfirmation(details: ReservationConfirmee) {
		setSalleSelectionnee(undefined);
		setConfirmation(details);
		if (criteres) {
			try {
				await lancerRecherche(criteres);
			} catch {
				// La confirmation reste affichée même si le rafraîchissement échoue.
			}
		}
	}

	return (
		<section aria-labelledby="recherche-titre" className="space-y-5">
			<h2 id="recherche-titre" className="text-2xl font-semibold">
				Rechercher une salle disponible
			</h2>
			<form
				noValidate
				onSubmit={soumettre}
				onChange={() => {
					setSalles(undefined);
					setSalleSelectionnee(undefined);
					setConfirmation(undefined);
				}}
				className="rounded-lg border bg-card p-5"
			>
				<fieldset disabled={isSubmitting} className="space-y-4">
					<FieldGroup className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
						<Field data-invalid={!!errors.date}>
							<FieldLabel htmlFor="recherche-date">Date</FieldLabel>
							<Input
								id="recherche-date"
								type="date"
								min={aujourdhui}
								max={ajouterJours(aujourdhui, horizonRechercheJours)}
								required
								aria-invalid={!!errors.date}
								aria-describedby="recherche-date-erreur"
								{...register("date")}
							/>
							<FieldError id="recherche-date-erreur" errors={[errors.date]} />
						</Field>
						{champsHoraires.map(({ champ, libelle }) => (
							<Field key={champ} data-invalid={!!errors[champ]}>
								<FieldLabel htmlFor={`recherche-${champ}`}>
									{libelle}
								</FieldLabel>
								<select
									id={`recherche-${champ}`}
									required
									aria-invalid={!!errors[champ]}
									aria-describedby={`recherche-${champ}-erreur`}
									className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm focus-visible:ring-2 focus-visible:ring-ring"
									defaultValue=""
									{...register(champ)}
								>
									<option value="" disabled>
										Choisir une heure
									</option>
									{horairesDisponibles.map((heure) => (
										<option key={heure} value={heure}>
											{heure}
										</option>
									))}
								</select>
								<FieldError
									id={`recherche-${champ}-erreur`}
									errors={[errors[champ]]}
								/>
							</Field>
						))}
						<Field data-invalid={!!errors.nombrePersonnes}>
							<FieldLabel htmlFor="recherche-personnes">
								Nombre de personnes
							</FieldLabel>
							<Input
								id="recherche-personnes"
								type="number"
								min={1}
								step={1}
								required
								aria-invalid={!!errors.nombrePersonnes}
								aria-describedby="recherche-personnes-erreur"
								{...register("nombrePersonnes", { valueAsNumber: true })}
							/>
							<FieldError
								id="recherche-personnes-erreur"
								errors={[errors.nombrePersonnes]}
							/>
						</Field>
					</FieldGroup>
					<FieldError errors={[errors.root]} />
					<Button type="submit">
						{isSubmitting ? "Recherche en cours…" : "Rechercher"}
					</Button>
				</fieldset>
			</form>
			{confirmation && (
				<output className="block rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-4 text-sm text-emerald-900 dark:text-emerald-200">
					Réservation confirmée (statut : Confirmée) pour{" "}
					<strong>{confirmation.salle.nom}</strong> le{" "}
					<strong>{confirmation.date}</strong> de{" "}
					<strong>{confirmation.debut}</strong> à{" "}
					<strong>{confirmation.fin}</strong>.
				</output>
			)}
			<div aria-live="polite">
				{salles && (
					<Resultats
						salles={salles}
						onChoisirSalle={(salle) => {
							setConfirmation(undefined);
							setSalleSelectionnee(salle);
						}}
					/>
				)}
			</div>
			{salleSelectionnee && criteres && (
				<FormulaireReservation
					aujourdhui={aujourdhui}
					salle={salleSelectionnee}
					criteres={criteres}
					onAnnuler={() => setSalleSelectionnee(undefined)}
					onConfirmee={apresConfirmation}
				/>
			)}
		</section>
	);
}

function Resultats({
	salles,
	onChoisirSalle,
}: {
	salles: SalleDisponible[];
	onChoisirSalle: (salle: SalleDisponible) => void;
}) {
	if (salles.length === 0)
		return <p>Aucune salle disponible pour ce créneau</p>;

	return (
		<ul
			aria-label="Salles disponibles"
			className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
		>
			{salles.map((salle) => (
				<li key={salle.id} className="space-y-2 rounded-lg border bg-card p-5">
					<h3 className="font-semibold">{salle.nom}</h3>
					<p>{libellesTypeSalle[salle.type]}</p>
					<p className="text-sm text-muted-foreground">
						{salle.capacite} {salle.capacite === 1 ? "personne" : "personnes"}
					</p>
					<p className="text-sm text-muted-foreground">
						{salle.equipements.length > 0
							? salle.equipements
									.map((equipement) => libellesEquipement[equipement])
									.join(", ")
							: "Sans équipement"}
					</p>
					<Button
						type="button"
						variant="secondary"
						size="sm"
						onClick={() => onChoisirSalle(salle)}
					>
						Réserver
					</Button>
				</li>
			))}
		</ul>
	);
}
