import { createFileRoute, Link } from "@tanstack/react-router";
import { FormulaireInscription } from "#/components/formulaire-inscription.tsx";
import { chargerDateInscription, inscrireClient } from "#/lib/inscription.ts";

export const Route = createFileRoute("/inscription")({
	loader: () => chargerDateInscription(),
	component: PageInscription,
});

function PageInscription() {
	const aujourdhui = Route.useLoaderData();

	return (
		<main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 p-6">
			<Link to="/" className="w-fit text-sm font-semibold underline">
				Calma WorkSpace
			</Link>
			<h1 className="text-3xl font-bold">Créer un compte</h1>
			<FormulaireInscription
				aujourdhui={aujourdhui}
				inscrire={(saisie) => inscrireClient({ data: saisie })}
			/>
			<p className="text-sm text-muted-foreground">
				Déjà inscrit ?{" "}
				<Link to="/connexion" className="font-medium text-foreground underline">
					Se connecter
				</Link>
			</p>
		</main>
	);
}
