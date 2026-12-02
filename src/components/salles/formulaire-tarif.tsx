import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Button } from "#/components/ui/button.tsx";
import {
	Field,
	FieldError,
	FieldGroup,
	FieldLabel,
} from "#/components/ui/field.tsx";
import { Input } from "#/components/ui/input.tsx";
import {
	millimesEnDinars,
	type TarifSaisie,
	tarifSchema,
} from "#/domain/tarification.ts";

interface FormulaireTarifProps {
	tarifHoraireMillimes?: number | null;
	tarifJournalierMillimes?: number | null;
	enregistrer: (saisie: TarifSaisie) => Promise<void>;
	annuler: () => void;
}

export function FormulaireTarif({
	tarifHoraireMillimes,
	tarifJournalierMillimes,
	enregistrer,
	annuler,
}: FormulaireTarifProps) {
	const {
		register,
		handleSubmit,
		setError,
		formState: { errors, isSubmitting },
	} = useForm<TarifSaisie>({
		resolver: zodResolver(tarifSchema),
		defaultValues:
			tarifHoraireMillimes != null && tarifJournalierMillimes != null
				? {
						tarifHoraire: millimesEnDinars(tarifHoraireMillimes),
						tarifJournalier: millimesEnDinars(tarifJournalierMillimes),
					}
				: undefined,
	});

	const soumettre = handleSubmit(async (saisie) => {
		try {
			await enregistrer(saisie);
		} catch {
			setError("root", {
				message: "L’enregistrement du tarif a échoué. Réessayez.",
			});
		}
	});

	return (
		<form noValidate onSubmit={soumettre}>
			<FieldGroup>
				<Field data-invalid={!!errors.tarifHoraire}>
					<FieldLabel htmlFor="tarif-horaire">Tarif horaire (TND)</FieldLabel>
					<Input
						id="tarif-horaire"
						type="number"
						min={0.001}
						step={0.001}
						required
						aria-invalid={!!errors.tarifHoraire}
						aria-describedby={errors.tarifHoraire && "tarif-horaire-erreur"}
						{...register("tarifHoraire", { valueAsNumber: true })}
					/>
					<FieldError
						id="tarif-horaire-erreur"
						errors={[errors.tarifHoraire]}
					/>
				</Field>
				<Field data-invalid={!!errors.tarifJournalier}>
					<FieldLabel htmlFor="tarif-journalier">
						Tarif journalier (TND)
					</FieldLabel>
					<Input
						id="tarif-journalier"
						type="number"
						min={0.001}
						step={0.001}
						required
						aria-invalid={!!errors.tarifJournalier}
						aria-describedby={
							errors.tarifJournalier && "tarif-journalier-erreur"
						}
						{...register("tarifJournalier", { valueAsNumber: true })}
					/>
					<FieldError
						id="tarif-journalier-erreur"
						errors={[errors.tarifJournalier]}
					/>
				</Field>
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
