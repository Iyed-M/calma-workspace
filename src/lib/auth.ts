import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { tanstackStartCookies } from "better-auth/tanstack-start";
import { db } from "#/db/index.ts";
import {
	connexionSchema,
	messageIdentifiantsInvalides,
} from "#/domain/connexion.ts";

export const auth = betterAuth({
	database: drizzleAdapter(db, { provider: "pg" }),
	emailAndPassword: {
		enabled: true,
		disableSignUp: true,
	},
	user: {
		additionalFields: {
			role: { type: "string", defaultValue: "client", input: false },
			profil: { type: "string", required: false, input: false },
		},
	},
	hooks: {
		before: createAuthMiddleware(async (ctx) => {
			if (ctx.path !== "/sign-in/email") return;
			const resultat = connexionSchema.safeParse(ctx.body);
			if (!resultat.success) {
				throw new APIError("UNAUTHORIZED", {
					message: messageIdentifiantsInvalides,
				});
			}
			return { context: { ...ctx, body: { ...ctx.body, ...resultat.data } } };
		}),
	},
	plugins: [tanstackStartCookies()],
});
