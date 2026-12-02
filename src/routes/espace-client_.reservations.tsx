import { createFileRoute, Link } from "@tanstack/react-router";
import { Espace } from "#/components/espace.tsx";
import { buttonVariants } from "#/components/ui/button.tsx";
import { libellesStatutPaiement } from "#/domain/paiement.ts";
import { formaterCreneau, formaterDateReservation } from "#/domain/recu.ts";
import { formaterMontantTnd } from "#/domain/tarification.ts";
import { protegerEspace } from "#/lib/acces-espace.server.ts";
import { verifierNavigationEspace } from "#/lib/navigation-espace.ts";
import { chargerMesReservations } from "#/lib/paiements.ts";

export const Route = createFileRoute("/espace-client_/reservations")({
	server: { middleware: [protegerEspace("client")] },
	loader: async () => {
		await verifierNavigationEspace({ data: "client" });
		return chargerMesReservations();
	},
	component: MesReservations,
});

function MesReservations() {
	const reservations = Route.useLoaderData();
	return (
		<Espace
			titre="Mes réservations"
			actions={
				<Link
					to="/espace-client"
					className={buttonVariants({ variant: "outline" })}
				>
					Espace client
				</Link>
			}
		>
			{reservations.length === 0 ? (
				<p>Aucune réservation.</p>
			) : (
				<ul className="space-y-3">
					{reservations.map((reservation) => (
						<li
							key={reservation.id}
							className="flex flex-wrap items-center justify-between gap-4 rounded-lg border p-4"
						>
							<div>
								<h2 className="font-semibold">{reservation.nomSalle}</h2>
								<p>
									{formaterDateReservation(reservation.date)} ·{" "}
									{formaterCreneau(reservation.debut, reservation.fin)}
								</p>
								<p>
									{libellesStatutPaiement[reservation.statutPaiement]}
									{reservation.prixMillimes === null
										? ""
										: ` · ${formaterMontantTnd(reservation.prixMillimes)}`}
								</p>
							</div>
							{reservation.paiementId && (
								<Link
									to="/recus/$paiementId"
									params={{ paiementId: reservation.paiementId }}
									className={buttonVariants({ variant: "outline" })}
								>
									Consulter le reçu
								</Link>
							)}
						</li>
					))}
				</ul>
			)}
		</Espace>
	);
}
