import { useNavigate } from "@tanstack/react-router";
import { type ReactNode, useState } from "react";
import { Button } from "#/components/ui/button.tsx";
import { authClient } from "#/lib/auth-client.ts";

export function Espace({
	titre,
	actions,
	children,
}: {
	titre: string;
	actions?: ReactNode;
	children?: ReactNode;
}) {
	return (
		<main className="mx-auto max-w-5xl space-y-5 p-6 sm:p-8">
			<div className="flex flex-wrap items-center justify-between gap-4">
				<h1 className="text-3xl font-bold">{titre}</h1>
				<div className="flex flex-wrap items-center gap-2">
					{actions}
					<BoutonDeconnexion />
				</div>
			</div>
			{children}
		</main>
	);
}

export function BoutonDeconnexion() {
	const navigate = useNavigate();
	const [deconnexionEnCours, setDeconnexionEnCours] = useState(false);
	const [erreur, setErreur] = useState(false);

	async function deconnecter() {
		setDeconnexionEnCours(true);
		setErreur(false);
		try {
			const { error } = await authClient.signOut();
			if (error) {
				setErreur(true);
				return;
			}
			await navigate({ to: "/connexion", replace: true });
		} catch {
			setErreur(true);
		} finally {
			setDeconnexionEnCours(false);
		}
	}

	return (
		<div>
			<Button
				type="button"
				variant="outline"
				disabled={deconnexionEnCours}
				onClick={deconnecter}
			>
				Se déconnecter
			</Button>
			{erreur && (
				<p role="alert" className="text-destructive">
					La déconnexion a échoué. Réessayez.
				</p>
			)}
		</div>
	);
}
