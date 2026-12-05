import { MODULO } from "../config.mjs";
import { acharAtor, atoresDaCategoria } from "../atores.mjs";
import { ESTADOS_ETAPA, desafio, marcarEtapa, zerarEtapa } from "../desafios.mjs";
import { descreverRolagem, rolarEtapa } from "../rolagem.mjs";
import { avisar, pedirAoMestre } from "../socket.mjs";
import { enriquecer } from "../texto.mjs";
import { prepararRegras, regrasDaEtapa, regrasDoDesafio, mesmaRegra } from "../regras.mjs";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

/* Uma etapa na sua própria janela: a explicação, as rolagens ligadas ao sistema e o que já foi rolado. */
export class EtapaApp extends HandlebarsApplicationMixin(ApplicationV2) {
	static janelas = new Map();

	static chave(desafioId, etapaId) {
		return `${desafioId}.${etapaId}`;
	}

	static abrir(desafioId, etapaId) {
		const d = desafio(desafioId);
		if (!d?.etapas.some((e) => e.id === etapaId)) return null;
		const chave = this.chave(desafioId, etapaId);
		let app = this.janelas.get(chave);
		if (!app) {
			app = new this({ desafioId, etapaId });
			this.janelas.set(chave, app);
		}
		if (app.rendered) app.bringToFront();
		app.render({ force: true });
		return app;
	}

	static atualizar() {
		for (const app of this.janelas.values()) {
			const d = desafio(app.desafioId);
			if (!d?.etapas.some((e) => e.id === app.etapaId)) app.close();
			else if (app.rendered) app.render();
		}
	}

	constructor({ desafioId, etapaId, ...opcoes } = {}) {
		super({ id: `reta-final-etapa-${desafioId}-${etapaId}`, ...opcoes });
		this.desafioId = desafioId;
		this.etapaId = etapaId;
		this.atorId = null;
	}

	static DEFAULT_OPTIONS = {
		classes: ["reta-final", "rf-janela", "rf-etapa"],
		window: { icon: "fa-solid fa-stairs", resizable: true },
		position: { width: 520, height: 620 },
		actions: {
			rolar: EtapaApp.#rolar,
			marcar: EtapaApp.#marcar,
			zerar: EtapaApp.#zerar,
			mostrar: EtapaApp.#mostrar,
			desafio: EtapaApp.#desafio,
			contador: EtapaApp.#contador
		}
	};

	static PARTS = {
		corpo: { template: `modules/${MODULO}/templates/etapa.hbs`, scrollable: [".rf-janela-rolagem"] }
	};

	get title() {
		const d = desafio(this.desafioId);
		const e = d?.etapas.find((x) => x.id === this.etapaId);
		return e ? `${e.titulo} · ${d.titulo}` : "Etapa";
	}

	/* Quem pode rolar daqui: para o jogador, os atores dele; para o mestre, tokens selecionados, o Círculo e os perigos. */
	#candidatos(d) {
		const gm = game.user.isGM;
		const vistos = new Map();
		const add = (actor, grupo) => {
			if (!actor || vistos.has(actor.id) || !actor.isOwner) return;
			vistos.set(actor.id, { id: actor.id, nome: actor.name, grupo });
		};
		for (const t of canvas?.tokens?.controlled ?? []) add(t.actor, "Selecionados");
		if (!gm) add(game.user.character, "Seu personagem");
		for (const n of d.participantes) add(acharAtor(n), "No desafio");
		for (const a of atoresDaCategoria("semideus")) add(a, "Semideuses");
		for (const a of atoresDaCategoria("ascendido")) add(a, "Ascendidos");
		if (gm) for (const p of d.perigos) add(acharAtor(p.nome), "Perigos");
		if (!gm) for (const a of game.actors) if (a.isOwner) add(a, "Seus atores");
		return [...vistos.values()];
	}

	async _prepareContext() {
		const gm = game.user.isGM;
		const d = desafio(this.desafioId);
		const e = d?.etapas.find((x) => x.id === this.etapaId);
		if (!e) return { vazio: true };
		const candidatos = this.#candidatos(d);
		if (!candidatos.some((c) => c.id === this.atorId)) this.atorId = candidatos[0]?.id ?? null;
		const grupos = [];
		for (const c of candidatos) {
			let g = grupos.find((x) => x.nome === c.grupo);
			if (!g) grupos.push((g = { nome: c.grupo, atores: [] }));
			g.atores.push({ ...c, escolhido: c.id === this.atorId });
		}
		const nomeContador = (id) => d.contadores.find((c) => c.id === id || c.nome === id)?.nome ?? id;
		const efeito = (lista) => lista.map((x) => `${nomeContador(x.contador)} ${x.delta > 0 ? "+" : ""}${x.delta}`).join(", ");
		const n = d.etapas.indexOf(e);
		return {
			gm,
			d,
			e,
			n: n + 1,
			total: d.etapas.length,
			estadoInfo: ESTADOS_ETAPA[e.estado],
			texto: await enriquecer(e.texto),
			sucesso: await enriquecer(e.sucesso),
			falha: await enriquecer(e.falha),
			regras: await prepararRegras(regrasDaEtapa(e)),
			regrasCena: await prepararRegras(regrasDoDesafio(d).filter((r) => !regrasDaEtapa(e).some((x) => mesmaRegra(x, r)))),
			temCriterios: !!(e.sucesso || e.falha),
			pct: e.alvo ? Math.min(100, Math.round((e.progresso / e.alvo) * 100)) : 0,
			grupos,
			temAtor: !!this.atorId,
			rolagens: await Promise.all(
				e.rolagens.map(async (r) => ({
					...r,
					descricao: descreverRolagem(r),
					notaHtml: await enriquecer(r.nota),
					acumulaTexto: { sucessos: "Soma os sucessos ao progresso", extras: "Soma os sucessos extras ao progresso", acertos: "Cada sucesso conta 1 no progresso" }[r.acumula] ?? "",
					efeitoSucesso: efeito(r.efeitos.sucesso),
					efeitoFalha: efeito(r.efeitos.falha),
					faixas: r.faixas.map((f) => ({ ...f, intervalo: f.max == null ? `${f.min}+` : f.min === f.max ? `${f.min}` : `${f.min}–${f.max}` }))
				}))
			),
			contadores: d.contadores,
			historico: [...e.historico].reverse().map((h) => ({ ...h, hora: new Date(h.quando).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) })),
			anterior: d.etapas[n - 1]?.id ?? null,
			proxima: d.etapas[n + 1]?.id ?? null
		};
	}

	async _onRender(context, options) {
		await super._onRender(context, options);
		this.element.querySelector("select[name=ator]")?.addEventListener("change", (ev) => {
			this.atorId = ev.target.value;
		});
	}

	static async #rolar(event, alvo) {
		const d = desafio(this.desafioId);
		const e = d?.etapas.find((x) => x.id === this.etapaId);
		const r = e?.rolagens.find((x) => x.id === alvo.dataset.rolagem);
		if (!r) return;
		const actor = game.actors.get(this.atorId);
		await rolarEtapa(actor, { desafioId: d.id, etapaId: e.id, rolagemId: r.id }, r);
	}

	static async #marcar(event, alvo) {
		if (game.user.isGM) await marcarEtapa(this.desafioId, this.etapaId, alvo.dataset.estado);
	}

	static async #zerar() {
		if (game.user.isGM) await zerarEtapa(this.desafioId, this.etapaId);
	}

	static async #contador(event, alvo) {
		if (!game.user.isGM) return;
		await pedirAoMestre("ajustarContador", { desafioId: this.desafioId, contadorId: alvo.dataset.contador, delta: Number(alvo.dataset.delta) || 0 });
	}

	static #mostrar() {
		avisar("abrir", { desafioId: this.desafioId, etapaId: this.etapaId });
		ui.notifications.info(game.i18n.format("RETAFINAL.Aviso.Mostrado", { titulo: this.title }));
	}

	static async #desafio(event, alvo) {
		const destino = alvo.dataset.etapa;
		if (destino) return EtapaApp.abrir(this.desafioId, destino);
		const { DesafioApp } = await import("./desafio.mjs");
		DesafioApp.abrir(this.desafioId);
	}

	async _onClose(options) {
		await super._onClose(options);
		EtapaApp.janelas.delete(EtapaApp.chave(this.desafioId, this.etapaId));
	}
}
