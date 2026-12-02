import { zodResolver } from "@hookform/resolvers/zod";
import { createFileRoute } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import { Espace } from "#/components/espace.tsx";
import { Button } from "#/components/ui/button.tsx";
import { Card, CardContent, CardHeader } from "#/components/ui/card.tsx";
import { Field, FieldError, FieldLabel } from "#/components/ui/field.tsx";
import { Input } from "#/components/ui/input.tsx";
import { libellesStatutPaiement } from "#/domain/paiement.ts";
import { saisieDatePlanningSchema } from "#/domain/planning.ts";
import { libellesNatureReservation } from "#/domain/reservation.ts";
import { protegerEspace } from "#/lib/acces-espace.server.ts";
import { chargerPlanningJour } from "#/lib/planning.ts";

const recherchePlanningSchema = saisieDatePlanningSchema.partial();
const formatOccupation = new Intl.NumberFormat("fr-TN", {
	maximumFractionDigits: 1,
});
const formatDatePlanning = new Intl.DateTimeFormat("fr-TN", {
	dateStyle: "full",
	timeZone: "UTC",
});

export const Route = createFileRoute("/planning")({
	server: { middleware: [protegerEspace("agent-suivi")] },
	validateSearch: (search) => recherchePlanningSchema.catch({}).parse(search),
	loaderDeps: ({ search: { date } }) => ({ date }),
	loader: ({ deps }) => chargerPlanningJour({ data: deps }),
	component: PagePlanning,
});

function PagePlanning() {
	const { date, salles } = Route.useLoaderData();

	return (
		<Espace titre="Planning du jour">
			<FormulaireDate key={date} date={date} />
			<p className="text-sm font-medium">
				<time dateTime={date}>
					{formatDatePlanning.format(new Date(`${date}T00:00:00Z`))}
				</time>
			</p>
			{salles.length === 0 && <p>Aucune salle active.</p>}
			<div className="space-y-4">
				{salles.map(({ id, nom, reservations, tauxOccupation }) => (
					<section key={id} aria-labelledby={`planning-${id}`}>
						<Card>
							<CardHeader className="flex flex-wrap items-baseline justify-between gap-2">
								<h2 id={`planning-${id}`} className="font-semibold">
									{nom}
								</h2>
								<p className="text-sm text-muted-foreground">
									Occupation :{" "}
									<strong className="text-foreground">
										{formatOccupation.format(tauxOccupation)} %
									</strong>
								</p>
							</CardHeader>
							<CardContent>
								{reservations.length === 0 ? (
									<p>Libre toute la journée</p>
								) : (
									<div className="overflow-x-auto">
										<table
											aria-label={`Réservations · ${nom}`}
											className="w-full text-left text-sm"
										>
											<thead className="border-b text-muted-foreground">
												<tr>
													<th scope="col" className="p-2">
														Créneau
													</th>
													<th scope="col" className="p-2">
														Client
													</th>
													<th scope="col" className="p-2">
														Nature
													</th>
													<th scope="col" className="p-2">
														Personnes
													</th>
													<th scope="col" className="p-2">
														Statut de paiement
													</th>
												</tr>
											</thead>
											<tbody className="divide-y">
												{reservations.map((reservation) => (
													<tr key={reservation.id}>
														<td className="p-2 whitespace-nowrap tabular-nums">
															{reservation.debut.slice(0, 5)} –{" "}
															{reservation.fin.slice(0, 5)}
														</td>
														<td className="p-2">
															{reservation.client ?? "Non renseigné"}
														</td>
														<td className="p-2">
															{reservation.nature
																? libellesNatureReservation[reservation.nature]
																: "Non renseignée"}
														</td>
														<td className="p-2">
															{reservation.nombrePersonnes ?? "Non renseigné"}
														</td>
														<td className="p-2 whitespace-nowrap">
															{
																libellesStatutPaiement[
																	reservation.statutPaiement
																]
															}
														</td>
													</tr>
												))}
											</tbody>
										</table>
									</div>
								)}
							</CardContent>
						</Card>
					</section>
				))}
			</div>
		</Espace>
	);
}

function FormulaireDate({ date }: { date: string }) {
	const navigate = Route.useNavigate();
	const {
		register,
		handleSubmit,
		formState: { errors, isSubmitting },
	} = useForm({
		resolver: zodResolver(saisieDatePlanningSchema),
		defaultValues: { date },
	});
	return (
		<form
			className="flex flex-wrap items-start gap-3"
			noValidate
			onSubmit={handleSubmit((search) => navigate({ search }))}
		>
			<Field className="w-auto gap-1.5" data-invalid={!!errors.date}>
				<FieldLabel htmlFor="date-planning">Date du planning</FieldLabel>
				<Input
					id="date-planning"
					type="date"
					aria-invalid={!!errors.date}
					aria-describedby={errors.date ? "erreur-date-planning" : undefined}
					{...register("date")}
				/>
				<FieldError id="erreur-date-planning" errors={[errors.date]} />
			</Field>
			<Button type="submit" className="mt-6" disabled={isSubmitting}>
				Afficher
			</Button>
		</form>
	);
}
