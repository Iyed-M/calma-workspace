import { createFileRoute, Link } from "@tanstack/react-router";
import { Espace } from "#/components/espace.tsx";
import { RechercheDisponibilites } from "#/components/recherche-disponibilites.tsx";
import { buttonVariants } from "#/components/ui/button.tsx";
import { protegerEspace } from "#/lib/acces-espace.server.ts";
import { verifierNavigationEspace } from "#/lib/navigation-espace.ts";
import { chargerDateRecherche } from "#/lib/recherche-salles.ts";

export const Route = createFileRoute("/espace-client")({
	server: { middleware: [protegerEspace("client")] },
	loader: async () => {
		await verifierNavigationEspace({ data: "client" });
		return chargerDateRecherche();
	},
	component: EspaceClient,
});

function EspaceClient() {
	const aujourdhui = Route.useLoaderData();
	return (
		<Espace
			titre="Espace client"
			actions={
				<>
					<Link
						to="/espace-client/reservations"
						className={buttonVariants({ variant: "outline" })}
					>
						Mes réservations
					</Link>
					<Link
						to="/espace-client/profil"
						className={buttonVariants({ variant: "outline" })}
					>
						Mon profil
					</Link>
				</>
			}
		>
			<RechercheDisponibilites aujourdhui={aujourdhui} />
		</Espace>
	);
}
