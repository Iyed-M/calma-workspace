import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "#/components/ui/button.tsx";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
	return (
		<main className="p-8">
			<h1 className="text-4xl font-bold">Calma WorkSpace</h1>
			<p className="mt-4 text-lg">
				Réservation de salles de travail et d'étude.
			</p>
			<div className="mt-6 flex flex-wrap gap-3">
				<Button asChild>
					<Link to="/connexion">Se connecter</Link>
				</Button>
				<Button variant="outline" asChild>
					<Link to="/inscription">Créer un compte</Link>
				</Button>
			</div>
		</main>
	);
}
