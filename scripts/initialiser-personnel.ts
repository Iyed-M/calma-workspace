import { z } from "zod";
import { initialiserPersonnel } from "../src/db/personnel.ts";

const motDePasse = z.string().min(12);
const variables = z
	.object({
		CALMA_GERANT_PASSWORD: motDePasse,
		CALMA_AGENT_SUIVI_PASSWORD: motDePasse,
		CALMA_AGENT_PAIEMENT_PASSWORD: motDePasse,
	})
	.parse(process.env);

await initialiserPersonnel([
	{
		role: "gerant",
		nom: "Gérant",
		email: "gerant@calma.test",
		motDePasse: variables.CALMA_GERANT_PASSWORD,
	},
	{
		role: "agent-suivi",
		nom: "Agent de suivi",
		email: "suivi@calma.test",
		motDePasse: variables.CALMA_AGENT_SUIVI_PASSWORD,
	},
	{
		role: "agent-paiement",
		nom: "Agent de paiement",
		email: "paiement@calma.test",
		motDePasse: variables.CALMA_AGENT_PAIEMENT_PASSWORD,
	},
]);

console.log("Comptes du personnel initialisés.");
