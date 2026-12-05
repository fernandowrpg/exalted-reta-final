import { MODULO, listaDePastas, opcao } from "./config.mjs";

/* As três abas do painel do Círculo. */
export const CATEGORIAS = {
	semideus: { chave: "semideus", rotulo: "Semideuses", singular: "Semideus", icone: "fa-solid fa-sun", pastas: "pastasSemideuses" },
	ascendido: { chave: "ascendido", rotulo: "Ascendidos", singular: "Ascendido", icone: "fa-solid fa-crown", pastas: "pastasAscendidos" },
	inimigo: { chave: "inimigo", rotulo: "Inimigos", singular: "Possível inimigo", icone: "fa-solid fa-skull", pastas: "pastasInimigos" }
};

const NOMES_ANIMA = { dim: "Dim", glowing: "Glowing", burning: "Burning", bonfire: "Bonfire", iconic: "Iconic" };

/* A pasta do ator e as de cima dela, em minúsculas, para comparar com as configurações. */
function pastasDoAtor(actor) {
	const nomes = [];
	let pasta = actor.folder;
	while (pasta) {
		nomes.push(pasta.name.trim().toLocaleLowerCase("pt-BR"));
		pasta = pasta.folder;
	}
	return nomes;
}

/* Categoria do ator: a marcação manual vence; depois a pasta; por fim, personagem de jogador é semideus. */
export function categoriaDoAtor(actor) {
	if (!actor) return null;
	const marcada = actor.getFlag(MODULO, "categoria");
	if (marcada === "nenhuma") return null;
	if (marcada && CATEGORIAS[marcada]) return marcada;
	const pastas = pastasDoAtor(actor);
	for (const cat of Object.values(CATEGORIAS)) {
		const alvo = listaDePastas(cat.pastas);
		if (pastas.some((p) => alvo.includes(p))) return cat.chave;
	}
	if (game.users.some((u) => !u.isGM && u.character?.id === actor.id)) return "semideus";
	/* NPCs vindos do Essence Antagonist Forge ficam em pastas por local; são inimigos, salvo os de pastas de aliados. */
	if (actor.type === "npc" && actor.flags?.["essence-antagonist-forge"] && !pastas.some((p) => /aliad/i.test(p))) return "inimigo";
	return null;
}

export function atoresDaCategoria(chave) {
	return game.actors.filter((a) => categoriaDoAtor(a) === chave);
}

export function revelado(actor) {
	return !!actor?.getFlag(MODULO, "revelado");
}

/* O jogador vê este inimigo? */
export function jogadorVeInimigo(actor) {
	const modo = opcao("inimigosJogadores");
	if (modo === "todos") return true;
	if (modo === "revelados") return revelado(actor);
	return false;
}

function num(v, padrao = 0) {
	const n = Number(v);
	return Number.isFinite(n) ? n : padrao;
}

/* Vida no formato do sistema: personagens têm níveis (zero/one/two/inc), NPCs um número; dano é lethal + aggravated. */
export function vida(actor) {
	const h = actor.system?.health ?? {};
	let max = num(h.max);
	if (!max && typeof h.levels === "object") max = Object.values(h.levels).reduce((t, n) => t + num(n?.value), 0);
	if (!max && typeof h.levels === "number") max = h.levels;
	const dano = Math.min(max, num(h.lethal) + num(h.aggravated) + num(h.bashing));
	const resta = Math.max(0, max - dano);
	const pct = max ? Math.round((resta / max) * 100) : 0;
	let faixa = "ileso";
	if (max && resta <= 0) faixa = "caido";
	else if (pct <= 25) faixa = "critico";
	else if (pct <= 50) faixa = "ferido";
	else if (pct < 100) faixa = "leve";
	return { max, dano, resta, pct, faixa, agravado: num(h.aggravated), penalidade: h.penalty ?? 0 };
}

const ROTULOS_FAIXA = { ileso: "Ileso", leve: "Arranhado", ferido: "Ferido", critico: "À beira", caido: "Caído" };

/* Tudo o que os painéis mostram de um ator, já pronto para o template. */
export function resumoDoAtor(actor, { numeros = true } = {}) {
	const s = actor.system ?? {};
	const v = vida(actor);
	const npc = actor.type === "npc";
	const motes = s.motes ?? {};
	const anima = num(s.anima?.value);
	const barras = [
		{
			tipo: "vida",
			rotulo: "Vida",
			pct: v.pct,
			faixa: v.faixa,
			texto: numeros ? `${v.resta}/${v.max}` : ROTULOS_FAIXA[v.faixa],
			dica: numeros ? `Níveis de vida: ${v.resta} de ${v.max}${v.agravado ? ` (${v.agravado} agravado)` : ""}` : ROTULOS_FAIXA[v.faixa]
		}
	];
	if (numeros && num(motes.max) > 0) {
		const livres = num(motes.value);
		barras.push({
			tipo: "motes",
			rotulo: "Motes",
			pct: Math.round((livres / num(motes.max)) * 100),
			faixa: "",
			texto: `${livres}/${num(motes.max)}${num(motes.committed) ? ` · ${num(motes.committed)}c` : ""}`,
			dica: `Motes: ${livres} de ${num(motes.max)}${num(motes.committed) ? `, ${num(motes.committed)} comprometidos` : ""}`
		});
	}
	const dados = [];
	if (numeros) {
		dados.push({ rotulo: "Ess", valor: num(s.essence?.value), dica: "Essence" });
		if (!npc || anima) dados.push({ rotulo: "Anima", valor: anima, dica: `Anima ${anima}${s.anima?.level ? ` · ${NOMES_ANIMA[s.anima.level] ?? s.anima.level}` : ""}`, classe: anima >= 7 ? "anima-alta" : anima >= 5 ? "anima-media" : "" });
		dados.push({ rotulo: "Power", valor: num(s.power?.value), dica: "Power" });
		if (!npc) dados.push({ rotulo: "Will", valor: num(s.will?.value), dica: "Will" });
		if (npc) dados.push({ rotulo: "Def", valor: num(s.defense?.value), dica: "Defense" });
		else dados.push({ rotulo: "Def", valor: Math.max(num(s.parry?.value), num(s.evasion?.value), num(s.defense?.value)), dica: "Defense (a maior entre Parry e Evasion)" });
		dados.push({ rotulo: "Soak", valor: num(s.soak?.value), dica: "Soak" });
		dados.push({ rotulo: "Hard", valor: num(s.hardness?.value), dica: "Hardness" });
		dados.push({ rotulo: "Res", valor: num(s.resolve?.value), dica: "Resolve" });
	}
	const pools = npc
		? ["primary", "secondary", "tertiary"]
				.map((p) => ({ chave: p, valor: num(s.pools?.[p]?.value), acoes: s.pools?.[p]?.actions ?? "" }))
				.filter((p) => p.valor > 0)
		: [];
	const grupo = npc && s.battlegroup ? `Grupo de batalha · Size ${num(s.size?.value)} · Drill ${["Poor", "Regular", "Veteran", "Elite"][num(s.drill?.value)] ?? num(s.drill?.value)}` : "";
	const dono = game.users.find((u) => !u.isGM && u.character?.id === actor.id);
	return {
		id: actor.id,
		uuid: actor.uuid,
		nome: actor.name,
		img: actor.img,
		tipo: actor.type,
		casta: [s.details?.exalt && s.details.exalt !== "other" ? s.details.exalt : "", s.details?.caste ?? ""].filter(Boolean).join(" · "),
		barras,
		dados,
		pools: numeros ? pools : [],
		grupo,
		jogador: dono?.name ?? "",
		online: !!dono?.active,
		emCombate: !!game.combat?.combatants.some((c) => c.actorId === actor.id),
		dono: actor.isOwner,
		podeVer: actor.testUserPermission(game.user, "LIMITED"),
		revelado: revelado(actor),
		categoria: categoriaDoAtor(actor)
	};
}

/* Ator pelo nome exato, UUID ou id. */
export function acharAtor(ref) {
	if (!ref) return null;
	if (typeof ref !== "string") return ref;
	if (ref.includes(".")) {
		try {
			const doc = fromUuidSync(ref);
			if (doc?.documentName === "Actor") return doc;
		} catch {
			/* não era UUID */
		}
	}
	return game.actors.get(ref) ?? game.actors.getName(ref) ?? game.actors.find((a) => a.name.toLocaleLowerCase("pt-BR") === ref.toLocaleLowerCase("pt-BR")) ?? null;
}
