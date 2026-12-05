export function esc(valor) {
	return foundry.utils.escapeHTML(String(valor ?? ""));
}

/* Texto do mestre: HTML como veio, ou texto simples virando parágrafos. Passa pelo enriquecedor (links @UUID, rolagens). */
export async function enriquecer(texto) {
	const bruto = String(texto ?? "").trim();
	if (!bruto) return "";
	const html = /<[a-z][\s\S]*>/i.test(bruto)
		? bruto
		: bruto
				.split(/\n{2,}/)
				.map((p) => `<p>${esc(p).replace(/\n/g, "<br>")}</p>`)
				.join("");
	return foundry.applications.ux.TextEditor.implementation.enrichHTML(html, { secrets: game.user.isGM });
}
