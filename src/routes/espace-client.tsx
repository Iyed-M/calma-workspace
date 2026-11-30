import { createFileRoute } from "@tanstack/react-router";
import { Espace } from "#/components/espace.tsx";
import { protegerEspace } from "#/lib/acces-espace.server.ts";
import { verifierNavigationEspace } from "#/lib/navigation-espace.ts";

export const Route = createFileRoute("/espace-client")({
	server: { middleware: [protegerEspace("client")] },
	loader: () => verifierNavigationEspace({ data: "client" }),
	component: () => <Espace titre="Espace client" />,
});
