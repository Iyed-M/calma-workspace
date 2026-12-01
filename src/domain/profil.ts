import { z } from "zod";
import { champsProfilClient } from "./inscription.ts";

export const profilClientSchema = z.object(champsProfilClient);

export type ProfilClientSaisie = z.infer<typeof profilClientSchema>;

export type ProfilClient = ProfilClientSaisie & {
	email: string;
};
