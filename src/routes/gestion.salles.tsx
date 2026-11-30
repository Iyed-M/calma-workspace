import { createFileRoute } from "@tanstack/react-router";
import { Espace } from "#/components/espace.tsx";
import { protegerEspace } from "#/lib/acces-espace.server.ts";
import { verifierNavigationEspace } from "#/lib/navigation-espace.ts";

export const Route = createFileRoute("/gestion/salles")({
	server: { middleware: [protegerEspace("gerant")] },
	loader: () => verifierNavigationEspace({ data: "gerant" }),
	component: () => <Espace titre="Gestion des salles" />,
});
