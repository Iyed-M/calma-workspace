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
	creerInscriptionSchema,
	type InscriptionSaisie,
	libellesProfil,
	messageEmailDejaUtilise,
} from "#/domain/inscription.ts";

export type ResultatInscription =
	| { statut: "ok" }
	| { statut: "email-utilise" }
	| {
			statut: "invalide";
			erreurs: Partial<Record<keyof InscriptionSaisie, string[]>>;
	  };

interface FormulaireInscriptionProps {
	aujourdhui: string;
	inscrire: (saisie: InscriptionSaisie) => Promise<ResultatInscription>;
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
		champ: "email",
		libelle: "Email",
		type: "email",
		autoComplete: "email",
	},
	{
		champ: "telephone",
		libelle: "Téléphone",
		type: "tel",
		autoComplete: "tel",
	},
	{
		champ: "dateNaissance",
		libelle: "Date de naissance",
		type: "date",
		autoComplete: "bday",
	},
	{
		champ: "motDePasse",
		libelle: "Mot de passe",
		type: "password",
		autoComplete: "new-password",
	},
	{
		champ: "confirmationMotDePasse",
		libelle: "Confirmation du mot de passe",
		type: "password",
		autoComplete: "new-password",
	},
] as const;

export function FormulaireInscription({
	aujourdhui,
	inscrire,
}: FormulaireInscriptionProps) {
	const {
		register,
		handleSubmit,
		setError,
		formState: { errors, isSubmitting },
	} = useForm<InscriptionSaisie>({
		resolver: zodResolver(creerInscriptionSchema(aujourdhui)),
		defaultValues: {
			nom: "",
			prenom: "",
			email: "",
			telephone: "",
			dateNaissance: "",
			motDePasse: "",
			confirmationMotDePasse: "",
		},
	});

	const soumettre = handleSubmit(async (saisie) => {
		try {
			const resultat = await inscrire(saisie);
			if (resultat.statut === "ok") {
				window.location.assign("/espace-client");
				return;
			}
			if (resultat.statut === "email-utilise") {
				setError(
					"email",
					{ message: messageEmailDejaUtilise },
					{ shouldFocus: true },
				);
				return;
			}
			for (const [champ, messages] of Object.entries(resultat.erreurs)) {
				if (messages?.[0]) {
					setError(champ as keyof InscriptionSaisie, { message: messages[0] });
				}
			}
		} catch {
			setError("root", {
				message: "L’inscription a échoué. Réessayez.",
			});
		}
	});

	return (
		<form noValidate onSubmit={soumettre}>
			<FieldGroup>
				{champsTexte.map(({ champ, libelle, type, autoComplete }) => (
					<Field key={champ} data-invalid={!!errors[champ]}>
						<FieldLabel htmlFor={`inscription-${champ}`}>{libelle}</FieldLabel>
						<Input
							id={`inscription-${champ}`}
							type={type}
							autoComplete={autoComplete}
							max={champ === "dateNaissance" ? aujourdhui : undefined}
							required
							aria-invalid={!!errors[champ]}
							aria-describedby={
								errors[champ] ? `inscription-${champ}-erreur` : undefined
							}
							{...register(champ)}
						/>
						<FieldError
							id={`inscription-${champ}-erreur`}
							errors={[errors[champ]]}
						/>
					</Field>
				))}
				<Field data-invalid={!!errors.profil}>
					<FieldLabel htmlFor="inscription-profil">Type de profil</FieldLabel>
					<select
						id="inscription-profil"
						required
						defaultValue=""
						aria-invalid={!!errors.profil}
						aria-describedby={
							errors.profil ? "inscription-profil-erreur" : undefined
						}
						className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm focus-visible:ring-2 focus-visible:ring-ring"
						{...register("profil")}
					>
						<option value="" disabled>
							Choisir un profil
						</option>
						{Object.entries(libellesProfil).map(([valeur, libelle]) => (
							<option key={valeur} value={valeur}>
								{libelle}
							</option>
						))}
					</select>
					<FieldError id="inscription-profil-erreur" errors={[errors.profil]} />
				</Field>
				<FieldError errors={[errors.root]} />
				<Button type="submit" disabled={isSubmitting}>
					{isSubmitting ? "Création du compte…" : "Créer un compte"}
				</Button>
			</FieldGroup>
		</form>
	);
}
