import { createFileRoute, useRouter } from "@tanstack/react-router";
import { BoutonDeconnexion } from "#/components/espace.tsx";
import { GestionSalles } from "#/components/salles/gestion-salles.tsx";
import { protegerEspace } from "#/lib/acces-espace.server.ts";
import {
	changerStatutGestionSalle,
	chargerGestionSalles,
	definirTarifGestionSalle,
	enregistrerGestionSalle,
} from "#/lib/gestion-salles.ts";

export const Route = createFileRoute("/gestion/salles")({
	server: { middleware: [protegerEspace("gerant")] },
	loader: () => chargerGestionSalles(),
	component: PageGestionSalles,
});

function PageGestionSalles() {
	const salles = Route.useLoaderData();
	const router = useRouter();

	return (
		<GestionSalles
			salles={salles}
			deconnexion={<BoutonDeconnexion />}
			enregistrer={async (saisie, id) => {
				const resultat = await enregistrerGestionSalle({
					data: { saisie, id },
				});
				if (resultat === "ok") await router.invalidate();
				return resultat;
			}}
			definirTarif={async (id, saisie) => {
				await definirTarifGestionSalle({ data: { id, saisie } });
				await router.invalidate();
			}}
			changerStatut={async (id, active) => {
				await changerStatutGestionSalle({ data: { id, active } });
				await router.invalidate();
			}}
		/>
	);
}
