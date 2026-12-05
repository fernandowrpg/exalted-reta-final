import { MODULO } from "../config.mjs";
import { acharAtor, resumoDoAtor, jogadorVeInimigo, categoriaDoAtor } from "../atores.mjs";
import { ESTADOS_DESAFIO, ESTADOS_ETAPA, definirCampo, definirResultado, desafio, marcarEtapa, removerDesafio } from "../desafios.mjs";
import { descreverRolagem } from "../rolagem.mjs";
import { pedirAoMestre, avisar } from "../socket.mjs";
import { enriquecer, esc } from "../texto.mjs";
import { EtapaApp } from "./etapa.mjs";
import { EditorDesafioApp } from "./editor.mjs";
import { prepararRegras, regrasDoDesafio } from "../regras.mjs";

const { ApplicationV2, HandlebarsApplicationMixin, DialogV2 } = foundry.applications.api;

/* Sucesso e falha da etapa numa linha, sem HTML, para o cartão da lista. */
const textoCurto = (html) => String(html ?? "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

/* A janela de um desafio: objetivo, contadores, etapas, perigos e níveis de vitória. */
export class DesafioApp extends HandlebarsApplicationMixin(ApplicationV2) {
	static janelas = new Map();

	static abrir(desafioId) {
		if (!desafioId || !desafio(desafioId)) return null;
		let app = this.janelas.get(desafioId);
		if (!app) {
			app = new this({ desafioId });
			this.janelas.set(desafioId, app);
		}
		if (app.rendered) app.bringToFront();
		app.render({ force: true });
		return app;
	}

	static atualizar() {
		for (const [id, app] of this.janelas) {
			if (!desafio(id)) app.close();
			else if (app.rendered) app.render();
		}
	}

	constructor({ desafioId, ...opcoes } = {}) {
		super({ id: `reta-final-desafio-${desafioId}`, ...opcoes });
		this.desafioId = desafioId;
	}

	static DEFAULT_OPTIONS = {
		classes: ["reta-final", "rf-janela", "rf-desafio"],
		window: { icon: "fa-solid fa-scroll", resizable: true },
		position: { width: 620, height: 720 },
		actions: {
			etapa: DesafioApp.#etapa,
			contador: DesafioApp.#contador,
			marcar: DesafioApp.#marcar,
			resultado: DesafioApp.#resultado,
			estado: DesafioApp.#estado,
			editar: DesafioApp.#editar,
			mostrar: DesafioApp.#mostrar,
			apagar: DesafioApp.#apagar,
			ficha: DesafioApp.#ficha,
			rolarPerigo: DesafioApp.#rolarPerigo
		}
	};

	static PARTS = {
		corpo: { template: `modules/${MODULO}/templates/desafio.hbs`, scrollable: [".rf-janela-rolagem"] }
	};

	get title() {
		return desafio(this.desafioId)?.titulo ?? "Desafio";
	}

	async _prepareContext() {
		const gm = game.user.isGM;
		const d = desafio(this.desafioId);
		if (!d) return { vazio: true };
		const ator = (nome, papel) => {
			const actor = acharAtor(nome);
			if (!actor) return { nome, faltando: true, papel };
			const ehInimigo = categoriaDoAtor(actor) === "inimigo" || actor.type === "npc";
			const ve = gm || actor.isOwner || !ehInimigo || jogadorVeInimigo(actor);
			if (!ve) return null;
			const numeros = gm || actor.isOwner || !ehInimigo;
			return { ...resumoDoAtor(actor, { numeros }), papel };
		};
		const perigos = d.perigos.map((p) => {
			const a = ator(p.nome, "perigo");
			return a ? { ...a, nota: p.nota } : null;
		});
		return {
			gm,
			d,
			estadoInfo: ESTADOS_DESAFIO[d.estado],
			estados: Object.entries(ESTADOS_DESAFIO).map(([chave, e]) => ({ chave, ...e, atual: chave === d.estado })),
			resumo: await enriquecer(d.resumo),
			venceQuando: await enriquecer(d.venceQuando),
			perdeQuando: await enriquecer(d.perdeQuando),
			regras: await prepararRegras(regrasDoDesafio(d)),
			notas: gm ? await enriquecer(d.notas) : "",
			contadores: d.contadores.map((c) => ({
				...c,
				pips: Array.from({ length: c.max - c.min }, (_, i) => {
					const v = c.min + i + 1;
					const marco = c.marcos.find((m) => m.valor === v);
					return { v, cheio: v <= c.valor, marco: marco?.texto ?? "" };
				}),
				proximos: c.marcos.filter((m) => m.texto).map((m) => ({ ...m, atingido: m.valor <= c.valor }))
			})),
			etapas: d.etapas.map((e, i) => ({
				...e,
				sucesso: textoCurto(e.sucesso),
				falha: textoCurto(e.falha),
				n: i + 1,
				estadoInfo: ESTADOS_ETAPA[e.estado],
				rolagens: e.rolagens.map((r) => ({ rotulo: r.rotulo, descricao: descreverRolagem(r) })),
				ultima: e.historico.at(-1) ?? null
			})),
			participantes: d.participantes.map((n) => ator(n, "participante")).filter(Boolean),
			perigos: perigos.filter(Boolean),
			faltando: perigos.filter((p) => p?.faltando).length + d.participantes.filter((n) => !acharAtor(n)).length,
			niveis: d.niveis.map((n) => ({ ...n, escolhido: n.id === d.resultado }))
		};
	}

	#d() {
		return desafio(this.desafioId);
	}

	static #etapa(event, alvo) {
		EtapaApp.abrir(this.desafioId, alvo.closest("[data-etapa]")?.dataset.etapa);
	}

	static async #contador(event, alvo) {
		if (!game.user.isGM) return;
		await pedirAoMestre("ajustarContador", { desafioId: this.desafioId, contadorId: alvo.closest("[data-contador]")?.dataset.contador, delta: Number(alvo.dataset.delta) || 0 });
	}

	static async #marcar(event, alvo) {
		if (!game.user.isGM) return;
		await marcarEtapa(this.desafioId, alvo.closest("[data-etapa]")?.dataset.etapa, alvo.dataset.estado);
	}

	static async #resultado(event, alvo) {
		if (!game.user.isGM) return;
		await definirResultado(this.desafioId, alvo.closest("[data-nivel]")?.dataset.nivel);
	}

	static async #estado(event, alvo) {
		if (!game.user.isGM) return;
		await definirCampo(this.desafioId, "estado", alvo.dataset.estado);
	}

	static #editar() {
		EditorDesafioApp.abrir(this.desafioId);
	}

	/* Abre esta janela na tela de todos os jogadores (e deixa o desafio visível). */
	static async #mostrar() {
		const d = this.#d();
		if (!d) return;
		if (!d.visivel) await definirCampo(d.id, "visivel", true);
		avisar("abrir", { desafioId: d.id });
		ui.notifications.info(game.i18n.format("RETAFINAL.Aviso.Mostrado", { titulo: d.titulo }));
	}

	static async #apagar() {
		const d = this.#d();
		if (!d) return;
		const ok = await DialogV2.confirm({
			window: { title: game.i18n.localize("RETAFINAL.Apagar") },
			content: `<p>${game.i18n.format("RETAFINAL.ConfirmarApagar", { titulo: esc(d.titulo) })}</p>`
		});
		if (ok) await removerDesafio(d.id);
	}

	static #ficha(event, alvo) {
		const actor = game.actors.get(alvo.closest("[data-actor]")?.dataset.actor);
		if (actor?.testUserPermission(game.user, "LIMITED")) actor.sheet.render(true);
	}

	static #rolarPerigo(event, alvo) {
		const actor = game.actors.get(alvo.closest("[data-actor]")?.dataset.actor);
		if (!actor?.isOwner) return;
		actor.actionRoll({ rollType: "ability", ...(actor.type === "npc" ? { pool: alvo.dataset.pool || "primary" } : {}) });
	}

	async _onClose(options) {
		await super._onClose(options);
		DesafioApp.janelas.delete(this.desafioId);
	}
}
