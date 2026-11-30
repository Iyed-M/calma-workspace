import { createFileRoute } from "@tanstack/react-router";
import { roleSchema } from "#/domain/connexion.ts";
import { verifierAccesEspace } from "#/lib/acces-espace.server.ts";

export const Route = createFileRoute("/api/espace/$role")({
	server: {
		handlers: {
			GET: async ({ request, params }) => {
				const role = roleSchema.safeParse(params.role);
				if (!role.success) return new Response(null, { status: 404 });

				const acces = await verifierAccesEspace(request.headers, role.data);
				const headers = { "Cache-Control": "no-store" };
				if (acces.statut !== 200) {
					return new Response(null, { status: acces.statut, headers });
				}
				return Response.json(
					{ nom: acces.utilisateur.name, role: role.data },
					{ headers },
				);
			},
		},
	},
});
