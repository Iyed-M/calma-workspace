import { zodResolver } from "@hookform/resolvers/zod";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { Button } from "#/components/ui/button.tsx";
import {
	Field,
	FieldError,
	FieldGroup,
	FieldLabel,
} from "#/components/ui/field.tsx";
import { Input } from "#/components/ui/input.tsx";
import {
	connexionSchema,
	espaceDuRole,
	messageIdentifiantsInvalides,
	roleSchema,
} from "#/domain/connexion.ts";
import { authClient } from "#/lib/auth-client.ts";

export const Route = createFileRoute("/connexion")({ component: Connexion });

function Connexion() {
	const {
		register,
		handleSubmit,
		setError,
		formState: { errors, isSubmitting },
	} = useForm<z.infer<typeof connexionSchema>>({
		resolver: zodResolver(connexionSchema),
		defaultValues: { email: "", password: "" },
	});

	const soumettre = handleSubmit(
		async (saisie) => {
			try {
				const { data, error } = await authClient.signIn.email(saisie);
				if (error?.status === 429) {
					setError("root", {
						message: "Trop de tentatives. Réessayez dans quelques instants.",
					});
					return;
				}
				if (error || !data) {
					setError("root", { message: messageIdentifiantsInvalides });
					return;
				}
				const role = roleSchema.parse(data.user.role);
				window.location.assign(espaceDuRole[role]);
			} catch {
				setError("root", { message: "La connexion a échoué. Réessayez." });
			}
		},
		() => setError("root", { message: messageIdentifiantsInvalides }),
	);

	return (
		<main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 p-6">
			<Link to="/" className="w-fit text-sm font-semibold underline">
				Calma WorkSpace
			</Link>
			<h1 className="text-3xl font-bold">Connexion</h1>
			<form noValidate onSubmit={soumettre}>
				<FieldGroup>
					<Field data-invalid={!!errors.email}>
						<FieldLabel htmlFor="connexion-email">Email</FieldLabel>
						<Input
							id="connexion-email"
							type="email"
							autoComplete="username"
							required
							aria-invalid={!!errors.email}
							{...register("email")}
						/>
					</Field>
					<Field data-invalid={!!errors.password}>
						<FieldLabel htmlFor="connexion-password">Mot de passe</FieldLabel>
						<Input
							id="connexion-password"
							type="password"
							autoComplete="current-password"
							required
							aria-invalid={!!errors.password}
							{...register("password")}
						/>
					</Field>
					<FieldError errors={[errors.root]} />
					<Button type="submit" disabled={isSubmitting}>
						Se connecter
					</Button>
				</FieldGroup>
			</form>
			<p className="text-sm text-muted-foreground">
				Nouveau client ?{" "}
				<Link
					to="/inscription"
					className="font-medium text-foreground underline"
				>
					Créer un compte
				</Link>
			</p>
		</main>
	);
}
