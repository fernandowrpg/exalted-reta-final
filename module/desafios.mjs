import { MODULO, opcao } from "./config.mjs";
import { esc } from "./texto.mjs";
import { normalizarRegras } from "./regras.mjs";

/*
 * Desafio de cena:
 * { id, titulo, local, icone, resumo, venceQuando, perdeQuando, estado, visivel, participantes[], perigos[{nome, nota}],
 *   contadores[{id, nome, valor, min, max, marcos[{valor, texto}]}],
 *   etapas[{id, titulo, texto, sucesso, falha, regras[], estado, progresso, alvo, rolagens[], historico[]}],
 *   niveis[{id, nome, condicao}], regras[], resultado, notas }
 * Regras: ids do catálogo de regras.mjs ou { titulo, texto, icone }.
 * Rolagem de etapa:
 * { id, rotulo, tipo: ability|social|pool, atributo, habilidade, pool, dificuldade, resolve,
 *   acumula: ""|sucessos|extras|acertos, conclui, faixas[{min, max, texto}],
 *   efeitos: { sucesso[{contador, delta}], falha[{contador, delta}] }, nota }
 */

export const ESTADOS_DESAFIO = {
	pendente: { rotulo: "Pendente", icone: "fa-regular fa-hourglass" },
	ativo: { rotulo: "Em jogo", icone: "fa-solid fa-fire" },
	concluido: { rotulo: "Concluído", icone: "fa-solid fa-check" },
	falhou: { rotulo: "Perdido", icone: "fa-solid fa-skull" }
};

export const ESTADOS_ETAPA = {
	pendente: { rotulo: "Pendente", icone: "fa-regular fa-circle" },
	sucesso: { rotulo: "Superada", icone: "fa-solid fa-circle-check" },
	falha: { rotulo: "Falhou", icone: "fa-solid fa-circle-xmark" }
};

export const ATRIBUTOS = { force: "Force", finesse: "Finesse", fortitude: "Fortitude" };
export const HABILIDADES = {
	athletics: "Athletics",
	awareness: "Awareness",
	close: "Close Combat",
	craft: "Craft",
	embassy: "Embassy",
	integrity: "Integrity",
	navigate: "Navigate",
	performance: "Performance",
	physique: "Physique",
	presence: "Presence",
	ranged: "Ranged Combat",
	sagacity: "Sagacity",
	stealth: "Stealth",
	war: "War"
};
export const POOLS = { primary: "Primária", secondary: "Secundária", tertiary: "Terciária" };

const id = () => foundry.utils.randomID(10);
const texto = (v) => (v == null ? "" : String(v));
const inteiro = (v, padrao = 0) => {
	const n = parseInt(v);
	return Number.isFinite(n) ? n : padrao;
};
const opcional = (v) => (v === "" || v == null || !Number.isFinite(parseInt(v)) ? null : parseInt(v));
const lista = (v) => (Array.isArray(v) ? v : v == null ? [] : [v]);
const umDe = (v, opcoes, padrao) => (opcoes.includes(v) ? v : padrao);

function normalizarEfeitos(e = {}) {
	const um = (x) => ({ contador: texto(x?.contador), delta: inteiro(x?.delta, 0) });
	return { sucesso: lista(e.sucesso).map(um).filter((x) => x.contador && x.delta), falha: lista(e.falha).map(um).filter((x) => x.contador && x.delta) };
}

export function normalizarRolagem(r = {}) {
	const tipo = umDe(r.tipo, ["ability", "social", "pool"], r.pool ? "pool" : "ability");
	return {
		id: texto(r.id) || id(),
		rotulo: texto(r.rotulo),
		tipo,
		atributo: tipo === "pool" ? "" : umDe(r.atributo, Object.keys(ATRIBUTOS), ""),
		habilidade: tipo === "pool" ? "" : umDe(r.habilidade, Object.keys(HABILIDADES), ""),
		pool: tipo === "pool" ? umDe(r.pool, Object.keys(POOLS), "primary") : "",
		dificuldade: opcional(r.dificuldade),
		resolve: opcional(r.resolve),
		acumula: umDe(r.acumula, ["", "sucessos", "extras", "acertos"], ""),
		conclui: !!r.conclui,
		faixas: lista(r.faixas).map((f) => ({ min: inteiro(f?.min, 0), max: opcional(f?.max), texto: texto(f?.texto) })),
		efeitos: normalizarEfeitos(r.efeitos),
		nota: texto(r.nota)
	};
}

export function normalizarDesafio(d = {}) {
	const contadores = lista(d.contadores).map((c) => {
		const min = inteiro(c?.min, 0);
		const max = Math.max(min, inteiro(c?.max, 6));
		return {
			id: texto(c?.id) || id(),
			nome: texto(c?.nome) || "Contador",
			min,
			max,
			valor: Math.min(max, Math.max(min, inteiro(c?.valor, min))),
			marcos: lista(c?.marcos).map((m) => ({ valor: inteiro(m?.valor, 0), texto: texto(m?.texto) }))
		};
	});
	const etapas = lista(d.etapas).map((e) => ({
		id: texto(e?.id) || id(),
		titulo: texto(e?.titulo) || "Etapa",
		texto: texto(e?.texto),
		sucesso: texto(e?.sucesso),
		falha: texto(e?.falha),
		regras: normalizarRegras(e?.regras),
		estado: umDe(e?.estado, Object.keys(ESTADOS_ETAPA), "pendente"),
		progresso: inteiro(e?.progresso, 0),
		alvo: opcional(e?.alvo),
		rolagens: lista(e?.rolagens).map(normalizarRolagem),
		historico: lista(e?.historico).slice(-30)
	}));
	const niveis = lista(d.niveis).map((n) => ({ id: texto(n?.id) || id(), nome: texto(n?.nome), condicao: texto(n?.condicao) }));
	return {
		id: texto(d.id) || id(),
		titulo: texto(d.titulo) || "Desafio",
		local: texto(d.local),
		icone: texto(d.icone) || "fa-solid fa-scroll",
		resumo: texto(d.resumo),
		venceQuando: texto(d.venceQuando),
		perdeQuando: texto(d.perdeQuando),
		estado: umDe(d.estado, Object.keys(ESTADOS_DESAFIO), "pendente"),
		visivel: d.visivel !== false,
		participantes: lista(d.participantes).map(texto).filter(Boolean),
		perigos: lista(d.perigos)
			.map((p) => (typeof p === "string" ? { nome: p, nota: "" } : { nome: texto(p?.nome), nota: texto(p?.nota) }))
			.filter((p) => p.nome),
		contadores,
		etapas,
		niveis,
		regras: normalizarRegras(d.regras),
		resultado: niveis.some((n) => n.id === d.resultado) ? d.resultado : null,
		notas: texto(d.notas)
	};
}

/* ---------- leitura ---------- */

export function desafios() {
	return (opcao("desafios")?.lista ?? []).map(normalizarDesafio);
}

export function desafio(desafioId) {
	return desafios().find((d) => d.id === desafioId) ?? null;
}

export function etapa(desafioId, etapaId) {
	return desafio(desafioId)?.etapas.find((e) => e.id === etapaId) ?? null;
}

export function desafiosVisiveis() {
	return game.user.isGM ? desafios() : desafios().filter((d) => d.visivel);
}

/* ---------- escrita (só o mestre) ---------- */

async function gravar(listaNova) {
	await game.settings.set(MODULO, "desafios", { lista: listaNova.map(normalizarDesafio) });
}

export async function alterarDesafio(desafioId, fn) {
	const todos = desafios();
	const alvo = todos.find((d) => d.id === desafioId);
	if (!alvo) return null;
	const retorno = await fn(alvo);
	await gravar(todos);
	return retorno;
}

export async function salvarDesafio(dados) {
	const novo = normalizarDesafio(dados);
	const todos = desafios();
	const i = todos.findIndex((d) => d.id === novo.id);
	if (i >= 0) todos[i] = novo;
	else todos.push(novo);
	await gravar(todos);
	return novo;
}

export async function removerDesafio(desafioId) {
	await gravar(desafios().filter((d) => d.id !== desafioId));
}

export async function moverDesafio(desafioId, passo) {
	const todos = desafios();
	const i = todos.findIndex((d) => d.id === desafioId);
	const j = i + passo;
	if (i < 0 || j < 0 || j >= todos.length) return;
	[todos[i], todos[j]] = [todos[j], todos[i]];
	await gravar(todos);
}

/* Aceita um desafio, uma lista ou { desafios: [...] }. Um id repetido substitui o desafio que já existe. */
export async function importarDesafios(dados, { substituir = false } = {}) {
	const entrada = Array.isArray(dados) ? dados : Array.isArray(dados?.desafios) ? dados.desafios : [dados];
	const novos = entrada.filter((d) => d && typeof d === "object").map(normalizarDesafio);
	const todos = substituir ? [] : desafios();
	for (const d of novos) {
		const i = todos.findIndex((x) => x.id === d.id);
		if (i >= 0) todos[i] = d;
		else todos.push(d);
	}
	await gravar(todos);
	return novos.length;
}

export function exportarDesafios() {
	return { modulo: MODULO, versao: game.modules.get(MODULO)?.version, desafios: desafios() };
}

/* Muda um contador e devolve os marcos cruzados na subida. */
function moverContador(d, contadorId, delta) {
	const c = d.contadores.find((x) => x.id === contadorId || x.nome.toLocaleLowerCase("pt-BR") === String(contadorId).toLocaleLowerCase("pt-BR"));
	if (!c) return null;
	const antes = c.valor;
	c.valor = Math.min(c.max, Math.max(c.min, c.valor + delta));
	const marcos = c.marcos.filter((m) => m.texto && m.valor > antes && m.valor <= c.valor);
	return { nome: c.nome, antes, depois: c.valor, max: c.max, marcos };
}

export async function ajustarContador(desafioId, contadorId, delta) {
	let mudanca = null;
	let titulo = "";
	await alterarDesafio(desafioId, (d) => {
		titulo = d.titulo;
		mudanca = moverContador(d, contadorId, delta);
	});
	if (mudanca?.marcos.length) await cartaoMarcos(titulo, mudanca);
	return mudanca;
}

export async function marcarEtapa(desafioId, etapaId, estado) {
	await alterarDesafio(desafioId, (d) => {
		const e = d.etapas.find((x) => x.id === etapaId);
		if (!e) return;
		e.estado = e.estado === estado ? "pendente" : estado;
		if (d.estado === "pendente" && e.estado !== "pendente") d.estado = "ativo";
	});
}

export async function zerarEtapa(desafioId, etapaId) {
	await alterarDesafio(desafioId, (d) => {
		const e = d.etapas.find((x) => x.id === etapaId);
		if (!e) return;
		e.estado = "pendente";
		e.progresso = 0;
		e.historico = [];
	});
}

export async function definirResultado(desafioId, nivelId) {
	await alterarDesafio(desafioId, (d) => {
		d.resultado = d.resultado === nivelId ? null : nivelId;
		if (d.resultado) d.estado = "concluido";
	});
}

export async function definirCampo(desafioId, campo, valor) {
	if (!["estado", "visivel"].includes(campo)) return;
	await alterarDesafio(desafioId, (d) => {
		d[campo] = valor;
	});
}

/* ---------- rolagens ---------- */

/* Compara os sucessos com a dificuldade (ou o Resolve, nas sociais) e escolhe a faixa. */
export function avaliar(rolagem, sucessos) {
	const alvo = rolagem.tipo === "social" ? rolagem.resolve : rolagem.dificuldade;
	const temAlvo = alvo != null;
	const passou = temAlvo ? sucessos >= alvo : sucessos > 0;
	const extras = temAlvo ? Math.max(0, sucessos - alvo) : sucessos;
	const faixa = rolagem.faixas.find((f) => sucessos >= f.min && (f.max == null || sucessos <= f.max)) ?? null;
	return { alvo, temAlvo, passou, extras, faixa: faixa?.texto ?? "" };
}

/* Chamado pelo mestre quando uma rolagem ligada a uma etapa termina no rolador do sistema. */
export async function registrarRolagem({ desafioId, etapaId, rolagemId }, { sucessos, ator, usuario }) {
	let cartao = null;
	await alterarDesafio(desafioId, (d) => {
		const e = d.etapas.find((x) => x.id === etapaId);
		const r = e?.rolagens.find((x) => x.id === rolagemId);
		if (!e || !r) return;
		const av = avaliar(r, sucessos);
		const ganho = r.acumula === "sucessos" ? sucessos : r.acumula === "extras" ? (av.passou ? av.extras : 0) : r.acumula === "acertos" ? Number(av.passou) : 0;
		e.progresso += ganho;
		const contadores = [];
		for (const ef of av.passou ? r.efeitos.sucesso : r.efeitos.falha) {
			const m = moverContador(d, ef.contador, ef.delta);
			if (m) contadores.push(m);
		}
		let concluiu = false;
		if (e.estado === "pendente") {
			if (e.alvo != null && e.progresso >= e.alvo) concluiu = true;
			if (r.conclui && av.passou) concluiu = true;
			if (concluiu) e.estado = "sucesso";
		}
		if (d.estado === "pendente") d.estado = "ativo";
		e.historico.push({ ator, rotulo: r.rotulo, sucessos, alvo: av.alvo, passou: av.passou, extras: av.extras, faixa: av.faixa, usuario, quando: Date.now() });
		e.historico = e.historico.slice(-30);
		cartao = { desafio: d.titulo, etapa: e.titulo, rolagem: r, av, sucessos, ator, ganho, progresso: e.progresso, alvoEtapa: e.alvo, concluiu, contadores };
	});
	if (cartao) await cartaoRolagem(cartao);
	return cartao;
}

/* ---------- chat ---------- */

function cabecalho(titulo, sub) {
	return `<header class="rf-cartao-topo"><span class="rf-cartao-sub">${esc(sub)}</span><h3>${esc(titulo)}</h3></header>`;
}

function linhaContador(c) {
	const sinal = c.depois > c.antes ? "▲" : "▼";
	const marcos = c.marcos.map((m) => `<li class="rf-cartao-marco"><b>${m.valor}</b> ${esc(m.texto)}</li>`).join("");
	return `<li class="rf-cartao-contador"><span>${esc(c.nome)}</span> <b>${c.antes} ${sinal} ${c.depois}</b><small>/${c.max}</small></li>${marcos}`;
}

async function cartaoRolagem(c) {
	const { av } = c;
	const alvoTxt = av.temAlvo ? `${c.rolagem.tipo === "social" ? "Resolve" : "dif."} ${av.alvo}` : "";
	const veredito = av.temAlvo ? (av.passou ? `Sucesso${av.extras ? ` · ${av.extras} ${av.extras === 1 ? "extra" : "extras"}` : ""}` : "Falha") : `${c.sucessos} sucessos`;
	const progresso = c.ganho || c.alvoEtapa != null ? `<p class="rf-cartao-progresso">Progresso da etapa: <b>${c.progresso}${c.alvoEtapa != null ? `/${c.alvoEtapa}` : ""}</b>${c.ganho ? ` (+${c.ganho})` : ""}</p>` : "";
	const content = `<div class="reta-final rf-cartao ${av.temAlvo ? (av.passou ? "passou" : "falhou") : ""}">
		${cabecalho(c.etapa, c.desafio)}
		<p class="rf-cartao-rolagem"><b>${esc(c.ator)}</b> · ${esc(c.rolagem.rotulo || "Rolagem")}${alvoTxt ? ` · ${alvoTxt}` : ""}</p>
		<p class="rf-cartao-veredito"><span class="rf-cartao-num">${c.sucessos}</span> ${esc(veredito)}</p>
		${av.faixa ? `<p class="rf-cartao-faixa">${esc(av.faixa)}</p>` : ""}
		${progresso}
		${c.concluiu ? `<p class="rf-cartao-concluiu"><i class="fa-solid fa-circle-check"></i> Etapa superada.</p>` : ""}
		${c.contadores.length ? `<ul class="rf-cartao-lista">${c.contadores.map(linhaContador).join("")}</ul>` : ""}
	</div>`;
	await ChatMessage.create({ content, speaker: { alias: c.desafio }, flags: { [MODULO]: { cartao: "rolagem" } } });
}

async function cartaoMarcos(titulo, mudanca) {
	const content = `<div class="reta-final rf-cartao rf-cartao-marcos">
		${cabecalho(mudanca.nome, titulo)}
		<ul class="rf-cartao-lista">${linhaContador(mudanca)}</ul>
	</div>`;
	await ChatMessage.create({ content, speaker: { alias: titulo }, flags: { [MODULO]: { cartao: "marco" } } });
}

export async function cartaoAnuncio(titulo, sub, corpo) {
	const content = `<div class="reta-final rf-cartao rf-cartao-anuncio">${cabecalho(titulo, sub)}${corpo}</div>`;
	await ChatMessage.create({ content, speaker: { alias: sub }, flags: { [MODULO]: { cartao: "anuncio" } } });
}

/* Desafio de exemplo para um mundo sem nenhum. */
export function desafioExemplo() {
	return normalizarDesafio({
		titulo: "Novo desafio",
		local: "Cena",
		icone: "fa-solid fa-scroll",
		resumo: "<p>O que está em jogo nesta cena.</p>",
		venceQuando: "<p>O Círculo vence quando…</p>",
		estado: "pendente",
		visivel: false,
		contadores: [{ id: "alarme", nome: "Alarme", min: 0, max: 6, valor: 0, marcos: [{ valor: 3, texto: "Os guardas são chamados." }, { valor: 6, texto: "Tudo desaba." }] }],
		etapas: [
			{
				titulo: "Primeira etapa",
				texto: "<p>Explique aqui o que precisa ser feito e o que cada resultado muda.</p>",
				rolagens: [{ rotulo: "Passar sem ser visto", tipo: "ability", atributo: "finesse", habilidade: "stealth", dificuldade: 3, conclui: true, efeitos: { falha: [{ contador: "alarme", delta: 1 }] } }]
			}
		],
		niveis: [
			{ nome: "Vitória plena", condicao: "Tudo deu certo." },
			{ nome: "Vitória", condicao: "O objetivo, com um custo." },
			{ nome: "Derrota", condicao: "O objetivo escapa." }
		]
	});
}
