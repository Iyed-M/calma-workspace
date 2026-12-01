import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { Espace } from "#/components/espace.tsx";
import { FormulaireProfil } from "#/components/formulaire-profil.tsx";
import { buttonVariants } from "#/components/ui/button.tsx";
import { protegerEspace } from "#/lib/acces-espace.server.ts";
import { chargerProfilClient, modifierProfilClient } from "#/lib/profil.ts";

export const Route = createFileRoute("/espace-client_/profil")({
	server: { middleware: [protegerEspace("client")] },
	loader: () => chargerProfilClient(),
	component: PageProfilClient,
});

function PageProfilClient() {
	const profil = Route.useLoaderData();
	const router = useRouter();

	return (
		<Espace
			titre="Mon profil"
			actions={
				<Link
					to="/espace-client"
					className={buttonVariants({ variant: "outline" })}
				>
					Retour à l’espace client
				</Link>
			}
		>
			<FormulaireProfil
				profilInitial={profil}
				enregistrer={async (saisie) => {
					const resultat = await modifierProfilClient({ data: saisie });
					if (resultat.statut === "ok") {
						await router.invalidate();
					}
					return resultat;
				}}
			/>
		</Espace>
	);
}
