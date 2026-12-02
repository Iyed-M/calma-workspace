import { createFileRoute, Link } from "@tanstack/react-router";
import { Button, buttonVariants } from "#/components/ui/button.tsx";
import { lignesRecu } from "#/domain/recu.ts";
import { chargerRecu } from "#/lib/recus.ts";

export const Route = createFileRoute("/recus/$paiementId")({
	loader: ({ params }) => chargerRecu({ data: params.paiementId }),
	component: PageRecu,
});

function PageRecu() {
	const { recu, role } = Route.useLoaderData();
	const { paiementId } = Route.useParams();

	return (
		<main className="mx-auto max-w-2xl space-y-6 p-6 sm:p-8 print:max-w-none print:bg-white print:text-black">
			<div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
				<Link
					to={role === "client" ? "/espace-client/reservations" : "/paiements"}
					className={buttonVariants({ variant: "outline" })}
				>
					{role === "client" ? "Mes réservations" : "Paiements"}
				</Link>
				<div className="flex flex-wrap gap-2">
					<Button
						type="button"
						variant="outline"
						onClick={() => window.print()}
					>
						Imprimer
					</Button>
					<a
						className={buttonVariants({ variant: "outline" })}
						href={`/api/recus/${paiementId}`}
					>
						Télécharger le PDF
					</a>
				</div>
			</div>
			<article className="space-y-5 rounded-lg border p-6 print:border-0 print:p-0">
				<header>
					<p className="text-sm font-medium">Calma WorkSpace</p>
					<h1 className="text-3xl font-bold">Reçu de paiement</h1>
				</header>
				<dl className="grid gap-4 sm:grid-cols-2">
					{lignesRecu(recu).map(([libelle, valeur]) => (
						<div key={libelle} className="min-w-0">
							<dt className="text-sm">{libelle}</dt>
							<dd className="wrap-anywhere font-semibold" dir="auto">
								{valeur}
							</dd>
						</div>
					))}
				</dl>
			</article>
		</main>
	);
}
