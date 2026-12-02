import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { Readable } from "node:stream";
import PDFDocument from "pdfkit";
import { lignesRecu, type RecuPaiement } from "#/domain/recu.ts";

const require = createRequire(import.meta.url);
const policeLatine = () =>
	readFileSync(
		require.resolve(
			"@fontsource/noto-sans/files/noto-sans-latin-400-normal.woff",
		),
	);
const policeArabe = () =>
	readFileSync(
		require.resolve(
			"@fontsource/noto-sans-arabic/files/noto-sans-arabic-arabic-400-normal.woff",
		),
	);
const texteArabe =
	/([\p{Script_Extensions=Arabic}]+(?:\s+[\p{Script_Extensions=Arabic}]+)*)/u;

export function creerRecuPdf(recu: RecuPaiement) {
	const document = new PDFDocument({
		size: "A4",
		margin: 54,
		info: {
			Title: "Reçu de paiement",
			Author: "Calma WorkSpace",
			CreationDate: recu.payeLe,
		},
	});
	document.registerFont("Latin", policeLatine());
	document.registerFont("Arabe", policeArabe());
	document.font("Latin").fontSize(11).text("Calma WorkSpace");
	document.moveDown().fontSize(22).text("Reçu de paiement");
	document.moveDown();

	for (const [libelle, valeur] of lignesRecu(recu)) {
		document.font("Latin").fontSize(10).fillColor("#424242").text(libelle);
		document.fontSize(13).fillColor("#111111");
		const fragments = valeur.split(texteArabe).filter(Boolean);
		for (const [index, fragment] of fragments.entries()) {
			const arabe = texteArabe.test(fragment);
			document
				.font(arabe ? "Arabe" : "Latin")
				.text(arabe ? fragment.replaceAll(" ", "\u00A0") : fragment, {
					continued: index < fragments.length - 1,
				});
		}
		document.moveDown(0.65);
	}
	document.end();
	return Readable.toWeb(document) as ReadableStream<Uint8Array>;
}
