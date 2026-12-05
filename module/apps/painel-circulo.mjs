import { MODULO, estadoPainel, opcao, salvarEstadoPainel } from "../config.mjs";
import { CATEGORIAS, atoresDaCategoria, jogadorVeInimigo, resumoDoAtor } from "../atores.mjs";
import { cartaoAnuncio } from "../desafios.mjs";
import { esc } from "../texto.mjs";
import { PainelFlutuante } from "./painel.mjs";
import { PainelDesafiosApp } from "./painel-desafios.mjs";

const { DialogV2 } = foundry.applications.api;

/* O Círculo: semideuses atuais, ascendidos e possíveis inimigos, em abas. */
export class PainelCirculoApp extends PainelFlutuante {
	static CHAVE = "circulo";

	static instancia = null;

	static deveExibir() {
		return !!opcao("painelCirculo");
	}

	static DEFAULT_OPTIONS = {
		classes: ["rf-painel-circulo"],
		actions: {
			aba: PainelCirculoApp.#aba,
			abrirFicha: PainelCirculoApp.#abrirFicha,
			focar: PainelCirculoApp.#focar,
			rolar: PainelCirculoApp.#rolar,
			revelar: PainelCirculoApp.#revelar,
			ascender: PainelCirculoApp.#ascender,
			desafios: PainelCirculoApp.#desafios
		}
	};

	static PARTS = {
		corpo: { template: `modules/${MODULO}/templates/painel-circulo.hbs`, scrollable: [".rf-painel-lista"] }
	};

	posicaoPadrao() {
		const nav = document.getElementById("scene-navigation")?.getBoundingClientRect();
		if (!nav?.width) return super.posicaoPadrao();
		return { left: Math.round(nav.left), top: Math.round(Math.min(nav.bottom + 12, 160)) };
	}

	get aba() {
		const aba = estadoPainel(this.constructor.CHAVE).aba;
		return CATEGORIAS[aba] ? aba : "semideus";
	}

	#visiveis(chave) {
		const gm = game.user.isGM;
		return atoresDaCategoria(chave).filter((a) => {
			if (gm) return true;
			if (chave === "inimigo") return jogadorVeInimigo(a) || a.isOwner;
			return true;
		});
	}

	async _prepareContext() {
		const gm = game.user.isGM;
		const aba = this.aba;
		const abas = Object.values(CATEGORIAS)
			.map((c) => ({ ...c, ativa: c.chave === aba, total: this.#visiveis(c.chave).length }))
			.filter((c) => gm || c.chave !== "inimigo" || opcao("inimigosJogadores") !== "nenhum");
		const atores = this.#visiveis(aba)
			.map((a) => {
				const numeros = gm || a.isOwner || aba !== "inimigo";
				return resumoDoAtor(a, { numeros });
			})
			.sort((a, b) => Number(b.emCombate) - Number(a.emCombate) || Number(!!b.jogador) - Number(!!a.jogador) || a.nome.localeCompare(b.nome, "pt-BR"));
		const cat = CATEGORIAS[aba];
		return {
			gm,
			aba,
			abas,
			atores,
			categoria: cat,
			inimigos: aba === "inimigo",
			semideuses: aba === "semideus",
			vazio: game.i18n.localize(`RETAFINAL.Vazio.${aba}`),
			recolhido: this.recolhido,
			minimizado: this.minimizado
		};
	}

	#ator(alvo) {
		return game.actors.get(alvo.closest("[data-actor]")?.dataset.actor);
	}

	static async #aba(event, alvo) {
		await salvarEstadoPainel(this.constructor.CHAVE, { aba: alvo.dataset.aba });
		this.render();
	}

	static #abrirFicha(event, alvo) {
		const actor = this.#ator(alvo);
		if (actor?.testUserPermission(game.user, "LIMITED")) actor.sheet.render(true);
	}

	static #focar(event, alvo) {
		const actor = this.#ator(alvo);
		const token = actor?.getActiveTokens()?.[0];
		if (!token) return;
		if (token.isOwner) token.control({ releaseOthers: true });
		canvas.animatePan({ x: token.center.x, y: token.center.y });
	}

	static #rolar(event, alvo) {
		const actor = this.#ator(alvo);
		if (!actor?.isOwner || typeof actor.actionRoll !== "function") return;
		actor.actionRoll({ rollType: "ability", ...(actor.type === "npc" ? { pool: "primary" } : {}) });
	}

	static async #revelar(event, alvo) {
		const actor = this.#ator(alvo);
		if (!actor || !game.user.isGM) return;
		await actor.setFlag(MODULO, "revelado", !actor.getFlag(MODULO, "revelado"));
	}

	/* Um semideus sobe ao panteão: passa para a aba Ascendidos, com um anúncio no chat. */
	static async #ascender(event, alvo) {
		const actor = this.#ator(alvo);
		if (!actor || !game.user.isGM) return;
		const ok = await DialogV2.confirm({
			window: { title: game.i18n.localize("RETAFINAL.Ascender") },
			content: `<p>${game.i18n.format("RETAFINAL.ConfirmarAscender", { nome: esc(actor.name) })}</p>`
		});
		if (!ok) return;
		await actor.setFlag(MODULO, "categoria", "ascendido");
		await cartaoAnuncio(actor.name, "Ascensão", `<p class="rf-cartao-veredito"><i class="fa-solid fa-crown"></i> ${esc(actor.name)} deixa de ser semideus e ascende.</p>`);
	}

	static #desafios() {
		PainelDesafiosApp.abrirLista();
	}
}
