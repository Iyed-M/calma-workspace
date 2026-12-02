/** @jest-environment jsdom */
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { GestionSalles } from "./gestion-salles.tsx";
import type { SalleGeree } from "./liste-salles.tsx";

const salleInactive: SalleGeree = {
	id: "jasmin",
	nom: "Box Jasmin",
	type: "box-individuel",
	capacite: 1,
	equipements: ["wifi"],
	active: false,
};

test("la modification préremplit la salle, et un doublon conserve la saisie", async () => {
	const utilisateur = userEvent.setup();
	const enregistrer = jest.fn().mockResolvedValue("nom-existant");
	render(
		<GestionSalles
			salles={[salleInactive]}
			enregistrer={enregistrer}
			changerStatut={jest.fn()}
		/>,
	);

	await utilisateur.click(screen.getByRole("button", { name: "Modifier" }));
	const nom = screen.getByRole("textbox", { name: "Nom" });
	const wifi = screen.getByRole("checkbox", { name: "Wi-Fi" });
	const ecran = screen.getByRole("checkbox", { name: "Écran" });
	expect(nom).toHaveValue("Box Jasmin");
	expect(wifi).toBeChecked();

	await utilisateur.clear(nom);
	await utilisateur.type(nom, "Box Carthage");
	await utilisateur.click(ecran);
	await utilisateur.click(screen.getByRole("button", { name: "Enregistrer" }));

	expect(enregistrer).toHaveBeenCalledWith(
		{
			nom: "Box Carthage",
			type: "box-individuel",
			capacite: 1,
			equipements: ["wifi", "ecran"],
		},
		"jasmin",
	);
	expect(await screen.findByRole("alert")).toHaveTextContent(
		"Une salle porte déjà ce nom.",
	);
	expect(nom).toHaveValue("Box Carthage");
});

test("la liste affiche une salle inactive et propose de réactiver son identifiant", async () => {
	const utilisateur = userEvent.setup();
	const changerStatut = jest.fn().mockResolvedValue(undefined);
	render(
		<GestionSalles
			salles={[salleInactive]}
			enregistrer={jest.fn()}
			changerStatut={changerStatut}
		/>,
	);
	const ligne = within(screen.getByRole("row", { name: /Box Jasmin/ }));
	expect(ligne.getByText("Box individuel")).toBeVisible();
	expect(ligne.getByText("1")).toBeVisible();
	expect(ligne.getByText("Wi-Fi")).toBeVisible();
	expect(ligne.getByText("Inactive")).toBeVisible();
	await utilisateur.click(ligne.getByRole("button", { name: "Réactiver" }));
	expect(changerStatut).toHaveBeenCalledWith("jasmin", true);
});

test("le gérant peut définir les tarifs d’une salle et voit l’erreur si journalier >= 8 × horaire", async () => {
	const utilisateur = userEvent.setup();
	const definirTarif = jest.fn().mockResolvedValue(undefined);
	render(
		<GestionSalles
			salles={[salleInactive]}
			enregistrer={jest.fn()}
			definirTarif={definirTarif}
			changerStatut={jest.fn()}
		/>,
	);

	const ligne = within(screen.getByRole("row", { name: /Box Jasmin/ }));
	expect(ligne.getByText("Non défini")).toBeVisible();

	await utilisateur.click(ligne.getByRole("button", { name: "Tarifs" }));
	const horaire = screen.getByLabelText("Tarif horaire (TND)");
	const journalier = screen.getByLabelText("Tarif journalier (TND)");

	await utilisateur.type(horaire, "5");
	await utilisateur.type(journalier, "40");
	await utilisateur.click(screen.getByRole("button", { name: "Enregistrer" }));

	expect(
		await screen.findByText(
			"Le tarif journalier doit être inférieur à 8 fois le tarif horaire.",
		),
	).toBeVisible();
	expect(definirTarif).not.toHaveBeenCalled();

	await utilisateur.clear(journalier);
	await utilisateur.type(journalier, "30");
	await utilisateur.click(screen.getByRole("button", { name: "Enregistrer" }));

	expect(definirTarif).toHaveBeenCalledWith("jasmin", {
		tarifHoraire: 5,
		tarifJournalier: 30,
	});
});
