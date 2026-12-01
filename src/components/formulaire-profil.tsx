import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "#/components/ui/button.tsx";
import {
	Field,
	FieldDescription,
	FieldError,
	FieldGroup,
	FieldLabel,
} from "#/components/ui/field.tsx";
import { Input } from "#/components/ui/input.tsx";
import { profils } from "#/domain/connexion.ts";
import { libellesProfil } from "#/domain/inscription.ts";
import {
	type ProfilClient,
	type ProfilClientSaisie,
	profilClientSchema,
} from "#/domain/profil.ts";
import type { ResultatModificationProfil } from "#/lib/profil.ts";

interface FormulaireProfilProps {
	profilInitial: ProfilClient;
	enregistrer: (
		saisie: ProfilClientSaisie,
	) => Promise<ResultatModificationProfil>;
}

const champsTexte = [
	{
		champ: "nom",
		libelle: "Nom",
		type: "text",
		autoComplete: "family-name",
	},
	{
		champ: "prenom",
		libelle: "Prénom",
		type: "text",
		autoComplete: "given-name",
	},
	{
		champ: "telephone",
		libelle: "Téléphone",
		type: "tel",
		autoComplete: "tel",
	},
] as const;

export function FormulaireProfil({
	profilInitial,
	enregistrer,
}: FormulaireProfilProps) {
	const [confirmation, setConfirmation] = useState(false);

	const {
		register,
		handleSubmit,
		setError,
		reset,
		formState: { errors, isSubmitting },
	} = useForm<ProfilClientSaisie>({
		resolver: zodResolver(profilClientSchema),
		defaultValues: {
			nom: profilInitial.nom,
			prenom: profilInitial.prenom,
			telephone: profilInitial.telephone,
			profil: profilInitial.profil,
		},
	});

	const soumettre = handleSubmit(async (saisie) => {
		setConfirmation(false);
		try {
			const resultat = await enregistrer(saisie);
			if (resultat.statut === "invalide") {
				for (const [champ, messages] of Object.entries(resultat.erreurs)) {
					const message = messages?.[0];
					if (message) {
						setError(champ as keyof ProfilClientSaisie, { message });
					}
				}
				return;
			}

			reset({
				nom: resultat.profil.nom,
				prenom: resultat.profil.prenom,
				telephone: resultat.profil.telephone,
				profil: resultat.profil.profil,
			});
			setConfirmation(true);
		} catch {
			setError("root", {
				message: "Une erreur est survenue. Réessayez.",
			});
		}
	});

	return (
		<section className="rounded-xl border bg-card p-5 shadow-xs">
			<h2 className="mb-4 text-lg font-semibold">Mes informations</h2>
			<form onSubmit={soumettre} noValidate className="space-y-4">
				<FieldGroup>
					<Field>
						<FieldLabel htmlFor="profil-email">Email</FieldLabel>
						<Input
							id="profil-email"
							type="email"
							value={profilInitial.email}
							readOnly
							disabled
							aria-readonly="true"
						/>
						<FieldDescription>
							L’adresse email ne peut pas être modifiée.
						</FieldDescription>
					</Field>

					{champsTexte.map(({ champ, libelle, type, autoComplete }) => (
						<Field key={champ} data-invalid={Boolean(errors[champ])}>
							<FieldLabel htmlFor={`profil-${champ}`}>{libelle}</FieldLabel>
							<Input
								id={`profil-${champ}`}
								type={type}
								autoComplete={autoComplete}
								aria-invalid={Boolean(errors[champ])}
								{...register(champ)}
							/>
							<FieldError errors={[errors[champ]]} />
						</Field>
					))}

					<Field data-invalid={Boolean(errors.profil)}>
						<FieldLabel htmlFor="profil-type">Type de profil</FieldLabel>
						<select
							id="profil-type"
							aria-invalid={Boolean(errors.profil)}
							className="border-input bg-background ring-offset-background focus-visible:border-ring focus-visible:ring-ring/50 flex h-9 w-full rounded-md border px-3 py-1 text-sm shadow-xs transition-[color,box-shadow] outline-none focus-visible:ring-[3px] aria-invalid:border-destructive aria-invalid:ring-destructive/20"
							{...register("profil")}
						>
							{profils.map((valeur) => (
								<option key={valeur} value={valeur}>
									{libellesProfil[valeur]}
								</option>
							))}
						</select>
						<FieldError errors={[errors.profil]} />
					</Field>
				</FieldGroup>

				{errors.root && (
					<p role="alert" className="text-sm text-destructive">
						{errors.root.message}
					</p>
				)}

				{confirmation && (
					<output className="block rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-900 dark:text-emerald-200">
						Profil mis à jour.
					</output>
				)}

				<Button type="submit" disabled={isSubmitting}>
					{isSubmitting
						? "Enregistrement en cours..."
						: "Enregistrer les modifications"}
				</Button>
			</form>
		</section>
	);
}
