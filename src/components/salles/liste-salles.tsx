import { Button } from "#/components/ui/button.tsx";
import {
	libellesEquipement,
	libellesTypeSalle,
	type SalleSaisie,
} from "#/domain/salle.ts";
import { aUnTarif, formaterMontantTnd } from "#/domain/tarification.ts";

export type SalleGeree = SalleSaisie & {
	id: string;
	active: boolean;
	tarifHoraireMillimes?: number | null;
	tarifJournalierMillimes?: number | null;
};

interface ListeSallesProps {
	salles: SalleGeree[];
	modifier: (salle: SalleGeree) => void;
	definirTarif: (salle: SalleGeree) => void;
	changerStatut: (salle: SalleGeree) => void;
	operationEnCours: boolean;
}

export function ListeSalles({
	salles,
	modifier,
	definirTarif,
	changerStatut,
	operationEnCours,
}: ListeSallesProps) {
	if (salles.length === 0) {
		return <p className="text-muted-foreground">Aucune salle enregistrée.</p>;
	}

	return (
		<div className="overflow-x-auto rounded-lg border">
			<table className="w-full text-left text-sm">
				<caption className="sr-only">Liste des salles du centre</caption>
				<thead className="bg-muted">
					<tr>
						{[
							"Nom",
							"Type",
							"Capacité",
							"Équipements",
							"Tarifs",
							"Statut",
							"Actions",
						].map((colonne) => (
							<th key={colonne} scope="col" className="px-4 py-3 font-medium">
								{colonne}
							</th>
						))}
					</tr>
				</thead>
				<tbody>
					{salles.map((salle) => (
						<tr key={salle.id} className="border-t">
							<th scope="row" className="px-4 py-3 font-medium">
								{salle.nom}
							</th>
							<td className="px-4 py-3">{libellesTypeSalle[salle.type]}</td>
							<td className="px-4 py-3">{salle.capacite}</td>
							<td className="px-4 py-3">
								{salle.equipements.length
									? salle.equipements
											.map((equipement) => libellesEquipement[equipement])
											.join(", ")
									: "Aucun"}
							</td>
							<td className="px-4 py-3">
								{aUnTarif(salle)
									? `${formaterMontantTnd(salle.tarifHoraireMillimes)} / h · ${formaterMontantTnd(salle.tarifJournalierMillimes)} / j`
									: "Non défini"}
							</td>
							<td className="px-4 py-3">
								{salle.active ? "Active" : "Inactive"}
							</td>
							<td className="px-4 py-3">
								<div className="flex gap-2">
									<Button
										type="button"
										variant="outline"
										size="sm"
										disabled={operationEnCours}
										onClick={() => modifier(salle)}
									>
										Modifier
									</Button>
									<Button
										type="button"
										variant="outline"
										size="sm"
										disabled={operationEnCours}
										onClick={() => definirTarif(salle)}
									>
										Tarifs
									</Button>
									<Button
										type="button"
										variant="outline"
										size="sm"
										disabled={operationEnCours}
										onClick={() => changerStatut(salle)}
									>
										{salle.active ? "Désactiver" : "Réactiver"}
									</Button>
								</div>
							</td>
						</tr>
					))}
				</tbody>
			</table>
		</div>
	);
}
