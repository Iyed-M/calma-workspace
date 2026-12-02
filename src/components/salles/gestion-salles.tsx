import { type ReactNode, useState } from "react";
import { Button } from "#/components/ui/button.tsx";
import type { SalleSaisie } from "#/domain/salle.ts";
import type { TarifSaisie } from "#/domain/tarification.ts";
import { FormulaireSalle } from "./formulaire-salle.tsx";
import { FormulaireTarif } from "./formulaire-tarif.tsx";
import { ListeSalles, type SalleGeree } from "./liste-salles.tsx";

interface GestionSallesProps {
	salles: SalleGeree[];
	enregistrer: (
		saisie: SalleSaisie,
		id?: string,
	) => Promise<"nom-existant" | "ok">;
	definirTarif?: (id: string, saisie: TarifSaisie) => Promise<void>;
	changerStatut: (id: string, active: boolean) => Promise<void>;
	deconnexion?: ReactNode;
}

export function GestionSalles({
	salles,
	enregistrer,
	definirTarif,
	changerStatut,
	deconnexion,
}: GestionSallesProps) {
	const [edition, setEdition] = useState<SalleGeree | "nouvelle">();
	const [editionTarif, setEditionTarif] = useState<SalleGeree>();
	const [statutEnCours, setStatutEnCours] = useState(false);
	const [erreurStatut, setErreurStatut] = useState(false);
	const salleEditee = edition === "nouvelle" ? undefined : edition;
	const operationEnCours = !!edition || !!editionTarif || statutEnCours;

	async function appliquerStatut(salle: SalleGeree) {
		setErreurStatut(false);
		setStatutEnCours(true);
		try {
			await changerStatut(salle.id, !salle.active);
		} catch {
			setErreurStatut(true);
		} finally {
			setStatutEnCours(false);
		}
	}

	return (
		<main className="mx-auto max-w-6xl space-y-6 p-4 sm:p-8">
			<div className="flex flex-wrap items-center justify-between gap-4">
				<h1 className="text-3xl font-bold">Gestion des salles</h1>
				<div className="flex flex-wrap items-center gap-2">
					<Button
						disabled={operationEnCours}
						onClick={() => setEdition("nouvelle")}
					>
						Ajouter une salle
					</Button>
					{deconnexion}
				</div>
			</div>
			{edition && (
				<section
					aria-labelledby="salle-formulaire-titre"
					className="max-w-xl space-y-4 rounded-lg border p-5"
				>
					<h2 id="salle-formulaire-titre" className="text-xl font-semibold">
						{salleEditee ? "Modifier la salle" : "Nouvelle salle"}
					</h2>
					<FormulaireSalle
						key={salleEditee?.id ?? "nouvelle"}
						salle={salleEditee}
						enregistrer={async (saisie) => {
							const resultat = await enregistrer(saisie, salleEditee?.id);
							if (resultat === "ok") setEdition(undefined);
							return resultat;
						}}
						annuler={() => setEdition(undefined)}
					/>
				</section>
			)}
			{editionTarif && definirTarif && (
				<section
					aria-labelledby="tarif-formulaire-titre"
					className="max-w-xl space-y-4 rounded-lg border p-5"
				>
					<h2 id="tarif-formulaire-titre" className="text-xl font-semibold">
						Définir les tarifs — {editionTarif.nom}
					</h2>
					<FormulaireTarif
						key={editionTarif.id}
						tarifHoraireMillimes={editionTarif.tarifHoraireMillimes}
						tarifJournalierMillimes={editionTarif.tarifJournalierMillimes}
						enregistrer={async (saisie) => {
							await definirTarif(editionTarif.id, saisie);
							setEditionTarif(undefined);
						}}
						annuler={() => setEditionTarif(undefined)}
					/>
				</section>
			)}
			{erreurStatut && (
				<p role="alert" className="text-destructive">
					Le changement de statut a échoué. Réessayez.
				</p>
			)}
			<ListeSalles
				salles={salles}
				modifier={setEdition}
				definirTarif={setEditionTarif}
				changerStatut={appliquerStatut}
				operationEnCours={operationEnCours}
			/>
		</main>
	);
}
