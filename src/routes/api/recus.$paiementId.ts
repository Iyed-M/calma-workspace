import { createFileRoute } from "@tanstack/react-router";
import { creerRecuPdf } from "#/lib/recu-pdf.server.ts";
import { lireRecuAutorise } from "#/lib/recus.server.ts";

export const Route = createFileRoute("/api/recus/$paiementId")({
	server: {
		handlers: {
			GET: async ({ request, params }) => {
				const resultat = await lireRecuAutorise(
					request.headers,
					params.paiementId,
				);
				const headers = new Headers({ "Cache-Control": "no-store" });
				if (resultat.statut !== 200) {
					return new Response(null, { status: resultat.statut, headers });
				}
				headers.set("Content-Type", "application/pdf");
				headers.set(
					"Content-Disposition",
					`attachment; filename="${resultat.recu.numeroRecu}.pdf"`,
				);
				return new Response(creerRecuPdf(resultat.recu), { headers });
			},
		},
	},
});
