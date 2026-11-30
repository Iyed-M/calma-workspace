import { createFileRoute } from "@tanstack/react-router";
import { Espace } from "#/components/espace.tsx";
import { RechercheDisponibilites } from "#/components/recherche-disponibilites.tsx";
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
		<Espace titre="Espace client">
			<RechercheDisponibilites aujourdhui={aujourdhui} />
		</Espace>
	);
}
