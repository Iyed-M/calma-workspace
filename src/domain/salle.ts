import { z } from "zod";

export const typesSalle = [
	"box-individuel",
	"salle-reunion",
	"salle-formation",
] as const;
export const equipementsSalle = [
	"wifi",
	"videoprojecteur",
	"ecran",
	"tableau-blanc",
	"prises-electriques",
	"climatisation",
] as const;

export const libellesTypeSalle = {
	"box-individuel": "Box individuel",
	"salle-reunion": "Salle de réunion",
	"salle-formation": "Salle de formation",
} satisfies Record<(typeof typesSalle)[number], string>;

export const libellesEquipement = {
	wifi: "Wi-Fi",
	videoprojecteur: "Vidéoprojecteur",
	ecran: "Écran",
	"tableau-blanc": "Tableau blanc",
	"prises-electriques": "Prises électriques",
	climatisation: "Climatisation",
} satisfies Record<(typeof equipementsSalle)[number], string>;

export const capaciteBoxIndividuel = 1;
const capaciteMinimaleGroupe = 2;

export const salleSchema = z
	.object({
		nom: z.string().trim().min(1, "Saisissez un nom de salle."),
		type: z.enum(typesSalle, { error: "Choisissez un type de salle." }),
		capacite: z
			.int32({ error: "Saisissez une capacité entière." })
			.min(capaciteBoxIndividuel, "La capacité doit être d’au moins 1 place."),
		equipements: z.array(
			z.enum(equipementsSalle, { error: "Équipement inconnu." }),
		),
	})
	.superRefine(({ type, capacite }, ctx) => {
		if (type === "box-individuel") {
			if (capacite !== capaciteBoxIndividuel) {
				ctx.addIssue({
					code: "custom",
					path: ["capacite"],
					message: "Un box individuel doit avoir une capacité de 1 place.",
				});
			}
		} else if (capacite < capaciteMinimaleGroupe) {
			ctx.addIssue({
				code: "custom",
				path: ["capacite"],
				message:
					"Une salle de réunion ou de formation doit avoir au moins 2 places.",
			});
		}
	});

export type SalleSaisie = z.infer<typeof salleSchema>;
