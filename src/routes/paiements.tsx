import { createFileRoute } from "@tanstack/react-router";
import { Espace } from "#/components/espace.tsx";
import { RecherchePaiements } from "#/components/recherche-paiements.tsx";
import { protegerEspace } from "#/lib/acces-espace.server.ts";
import { verifierNavigationEspace } from "#/lib/navigation-espace.ts";

export const Route = createFileRoute("/paiements")({
	server: { middleware: [protegerEspace("agent-paiement")] },
	loader: () => verifierNavigationEspace({ data: "agent-paiement" }),
	component: () => (
		<Espace titre="Paiements">
			<RecherchePaiements />
		</Espace>
	),
});
