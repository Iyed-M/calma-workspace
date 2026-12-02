import { z } from "zod";

export const saisieDatePlanningSchema = z.object({
	date: z.iso
		.date({ error: "Saisissez une date valide." })
		.refine((date) => !date.startsWith("0000-"), "Saisissez une date valide."),
});

export function calculerTauxOccupation(
	heuresReservees: number,
	heuresOuverture: number,
): number {
	return (heuresReservees / heuresOuverture) * 100;
}
