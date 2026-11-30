import { redirect } from "@tanstack/react-router";
import { createMiddleware } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";
import type { Role } from "#/domain/connexion.ts";
import { auth } from "#/lib/auth.ts";

export async function verifierAccesEspace(headers: Headers, role: Role) {
	const session = await auth.api.getSession({ headers });
	if (!session) return { statut: 401 } as const;
	if (session.user.role !== role) return { statut: 403 } as const;
	return { statut: 200, utilisateur: session.user } as const;
}

export function protegerEspace(role: Role) {
	return createMiddleware().server(async ({ request, next }) => {
		setResponseHeader("Cache-Control", "no-store");
		const acces = await verifierAccesEspace(request.headers, role);
		if (acces.statut === 401) throw redirect({ to: "/connexion" });
		if (acces.statut === 403) {
			return new Response("Accès interdit", {
				status: 403,
				headers: { "Content-Type": "text/plain; charset=utf-8" },
			});
		}
		return next();
	});
}
