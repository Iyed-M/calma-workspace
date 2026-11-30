import { createFileRoute } from "@tanstack/react-router";
import { Espace } from "#/components/espace.tsx";
import { protegerEspace } from "#/lib/acces-espace.server.ts";
import { verifierNavigationEspace } from "#/lib/navigation-espace.ts";

export const Route = createFileRoute("/planning")({
	server: { middleware: [protegerEspace("agent-suivi")] },
	loader: () => verifierNavigationEspace({ data: "agent-suivi" }),
	component: () => <Espace titre="Planning du jour" />,
});
