/** @jest-environment jsdom */
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { FormulaireInscription } from "./formulaire-inscription.tsx";

test("AC1 & AC2 — le formulaire affiche les 8 champs et refuse une soumission vide", async () => {
	const utilisateur = userEvent.setup();
	const inscrire = jest.fn();
	render(<FormulaireInscription aujourdhui="2026-11-30" inscrire={inscrire} />);

	for (const libelle of [
		"Nom",
		"Prénom",
		"Email",
		"Téléphone",
		"Date de naissance",
		"Mot de passe",
		"Confirmation du mot de passe",
		"Type de profil",
	]) {
		expect(screen.getByLabelText(libelle)).toBeInTheDocument();
	}

	await utilisateur.click(
		screen.getByRole("button", { name: "Créer un compte" }),
	);
	expect(inscrire).not.toHaveBeenCalled();
	expect(await screen.findByText("Saisissez votre nom.")).toBeVisible();
});

test("AC4 — un email déjà utilisé affiche le message attendu", async () => {
	const utilisateur = userEvent.setup();
	const inscrire = jest.fn().mockResolvedValue({ statut: "email-utilise" });
	render(<FormulaireInscription aujourdhui="2026-11-30" inscrire={inscrire} />);

	await utilisateur.type(screen.getByLabelText("Nom"), "Ben Ali");
	await utilisateur.type(screen.getByLabelText("Prénom"), "Sami");
	await utilisateur.type(screen.getByLabelText("Email"), "sami@example.com");
	await utilisateur.type(screen.getByLabelText("Téléphone"), "20123456");
	await utilisateur.type(
		screen.getByLabelText("Date de naissance"),
		"2002-05-14",
	);
	await utilisateur.type(screen.getByLabelText("Mot de passe"), "Calma2026");
	await utilisateur.type(
		screen.getByLabelText("Confirmation du mot de passe"),
		"Calma2026",
	);
	await utilisateur.selectOptions(
		screen.getByLabelText("Type de profil"),
		"etudiant",
	);
	await utilisateur.click(
		screen.getByRole("button", { name: "Créer un compte" }),
	);

	expect(await screen.findByText("Cet email est déjà utilisé")).toBeVisible();
});
