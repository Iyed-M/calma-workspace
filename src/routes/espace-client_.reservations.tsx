import { createFileRoute, Link } from "@tanstack/react-router";
import { Espace } from "#/components/espace.tsx";
import { buttonVariants } from "#/components/ui/button.tsx";
import { libellesStatutPaiement } from "#/domain/paiement.ts";
import { formaterCreneau, formaterDateReservation } from "#/domain/recu.ts";
import {
	libellesNatureReservation,
	libellesStatutReservation,
} from "#/domain/reservation.ts";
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

type ReservationClient = Awaited<
	ReturnType<typeof chargerMesReservations>
>["aVenir"][number];

function MesReservations() {
	const { aVenir, passees } = Route.useLoaderData();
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
			<GroupeReservations
				id="reservations-a-venir"
				titre="À venir"
				reservations={aVenir}
				messageVide="Aucune réservation à venir."
			/>
			<GroupeReservations
				id="reservations-passees"
				titre="Passées"
				reservations={passees}
				messageVide="Aucune réservation passée."
			/>
		</Espace>
	);
}

function GroupeReservations({
	id,
	titre,
	reservations,
	messageVide,
}: {
	id: string;
	titre: string;
	reservations: ReservationClient[];
	messageVide: string;
}) {
	return (
		<section aria-labelledby={id} className="space-y-3">
			<h2 id={id} className="text-xl font-semibold">
				{titre}
			</h2>
			{reservations.length === 0 ? (
				<p className="text-sm text-muted-foreground">{messageVide}</p>
			) : (
				<ul className="space-y-3">
					{reservations.map((reservation) => (
						<FicheReservation key={reservation.id} reservation={reservation} />
					))}
				</ul>
			)}
		</section>
	);
}

function FicheReservation({ reservation }: { reservation: ReservationClient }) {
	return (
		<li className="space-y-3 rounded-lg border bg-card p-4 text-card-foreground">
			<div className="flex flex-wrap items-start justify-between gap-3">
				<div>
					<h3 className="font-semibold">{reservation.nomSalle}</h3>
					<p className="text-sm text-muted-foreground">
						<time dateTime={reservation.date}>
							{formaterDateReservation(reservation.date)}
						</time>
						{" · "}
						<span className="whitespace-nowrap">
							{formaterCreneau(reservation.debut, reservation.fin)}
						</span>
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
			</div>
			<dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-5">
				<div>
					<dt className="text-muted-foreground">Nature</dt>
					<dd>
						{reservation.nature
							? libellesNatureReservation[reservation.nature]
							: "Non renseignée"}
					</dd>
				</div>
				<div>
					<dt className="text-muted-foreground">Personnes</dt>
					<dd>{reservation.nombrePersonnes ?? "Non renseigné"}</dd>
				</div>
				<div>
					<dt className="text-muted-foreground">Réservation</dt>
					<dd>{libellesStatutReservation[reservation.statut]}</dd>
				</div>
				<div>
					<dt className="text-muted-foreground">Prix</dt>
					<dd>
						{reservation.prixMillimes === null
							? "Prix non enregistré"
							: formaterMontantTnd(reservation.prixMillimes)}
					</dd>
				</div>
				<div>
					<dt className="text-muted-foreground">Paiement</dt>
					<dd>{libellesStatutPaiement[reservation.statutPaiement]}</dd>
				</div>
			</dl>
		</li>
	);
}
