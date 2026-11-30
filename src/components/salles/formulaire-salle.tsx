import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Button } from "#/components/ui/button.tsx";
import {
	Field,
	FieldError,
	FieldGroup,
	FieldLabel,
	FieldLegend,
	FieldSet,
} from "#/components/ui/field.tsx";
import { Input } from "#/components/ui/input.tsx";
import {
	capaciteBoxIndividuel,
	libellesEquipement,
	libellesTypeSalle,
	type SalleSaisie,
	salleSchema,
} from "#/domain/salle.ts";

const nouvelleSalle: SalleSaisie = {
	nom: "",
	type: "box-individuel",
	capacite: capaciteBoxIndividuel,
	equipements: [],
};

interface FormulaireSalleProps {
	salle?: SalleSaisie;
	enregistrer: (saisie: SalleSaisie) => Promise<"nom-existant" | "ok">;
	annuler: () => void;
}

export function FormulaireSalle({
	salle,
	enregistrer,
	annuler,
}: FormulaireSalleProps) {
	const {
		register,
		handleSubmit,
		setError,
		formState: { errors, isSubmitting },
	} = useForm<SalleSaisie>({
		resolver: zodResolver(salleSchema),
		defaultValues: salle ?? nouvelleSalle,
	});

	const soumettre = handleSubmit(async (saisie) => {
		try {
			if ((await enregistrer(saisie)) === "nom-existant") {
				setError(
					"nom",
					{ message: "Une salle porte déjà ce nom." },
					{ shouldFocus: true },
				);
			}
		} catch {
			setError("root", {
				message: "L’enregistrement a échoué. Réessayez.",
			});
		}
	});

	return (
		<form noValidate onSubmit={soumettre}>
			<FieldGroup>
				<Field data-invalid={!!errors.nom}>
					<FieldLabel htmlFor="salle-nom">Nom</FieldLabel>
					<Input
						id="salle-nom"
						required
						aria-invalid={!!errors.nom}
						aria-describedby={errors.nom && "salle-nom-erreur"}
						{...register("nom")}
					/>
					<FieldError id="salle-nom-erreur" errors={[errors.nom]} />
				</Field>
				<Field data-invalid={!!errors.type}>
					<FieldLabel htmlFor="salle-type">Type</FieldLabel>
					<select
						id="salle-type"
						className="h-9 rounded-md border bg-background px-3 text-sm"
						aria-invalid={!!errors.type}
						aria-describedby={errors.type && "salle-type-erreur"}
						{...register("type")}
					>
						{Object.entries(libellesTypeSalle).map(([value, libelle]) => (
							<option key={value} value={value}>
								{libelle}
							</option>
						))}
					</select>
					<FieldError id="salle-type-erreur" errors={[errors.type]} />
				</Field>
				<Field data-invalid={!!errors.capacite}>
					<FieldLabel htmlFor="salle-capacite">Capacité</FieldLabel>
					<Input
						id="salle-capacite"
						type="number"
						min={capaciteBoxIndividuel}
						step={1}
						required
						aria-invalid={!!errors.capacite}
						aria-describedby={errors.capacite && "salle-capacite-erreur"}
						{...register("capacite", { valueAsNumber: true })}
					/>
					<FieldError id="salle-capacite-erreur" errors={[errors.capacite]} />
				</Field>
				<FieldSet className="gap-3">
					<FieldLegend>Équipements</FieldLegend>
					<div className="grid gap-3 sm:grid-cols-2">
						{Object.entries(libellesEquipement).map(([value, libelle]) => (
							<Field key={value} orientation="horizontal">
								<input
									id={`salle-equipement-${value}`}
									type="checkbox"
									value={value}
									{...register("equipements")}
								/>
								<FieldLabel htmlFor={`salle-equipement-${value}`}>
									{libelle}
								</FieldLabel>
							</Field>
						))}
					</div>
				</FieldSet>
				<FieldError errors={[errors.root]} />
				<div className="flex flex-wrap gap-2">
					<Button type="submit" disabled={isSubmitting}>
						{isSubmitting ? "Enregistrement…" : "Enregistrer"}
					</Button>
					<Button
						type="button"
						variant="outline"
						onClick={annuler}
						disabled={isSubmitting}
					>
						Annuler
					</Button>
				</div>
			</FieldGroup>
		</form>
	);
}
