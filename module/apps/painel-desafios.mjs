import { MODULO, opcao, salvarEstadoPainel } from "../config.mjs";
import { ESTADOS_DESAFIO, definirCampo, desafioExemplo, desafiosVisiveis, exportarDesafios, moverDesafio, salvarDesafio } from "../desafios.mjs";
import { PainelFlutuante } from "./painel.mjs";
import { DesafioApp } from "./desafio.mjs";
import { EditorDesafioApp } from "./editor.mjs";

/* Lista dos desafios da reta final; cada um abre na sua janela. */
export class PainelDesafiosApp extends PainelFlutuante {
	static CHAVE = "desafios";

	static instancia = null;

	static deveExibir() {
		if (!opcao("painelDesafios")) return false;
		return game.user.isGM || desafiosVisiveis().length > 0;
	}

	/* Mostra o painel, mesmo minimizado. */
	static async abrirLista() {
		await salvarEstadoPainel(this.CHAVE, { minimizado: false });
		if (!opcao("painelDesafios")) await game.settings.set(MODULO, "painelDesafios", true);
		this.sincronizar();
	}

	static DEFAULT_OPTIONS = {
		classes: ["rf-painel-desafios"],
		actions: {
			abrir: PainelDesafiosApp.#abrir,
			novo: PainelDesafiosApp.#novo,
			importar: PainelDesafiosApp.#importar,
			exportar: PainelDesafiosApp.#exportar,
			visivel: PainelDesafiosApp.#visivel,
			subir: PainelDesafiosApp.#subir,
			descer: PainelDesafiosApp.#descer
		}
	};

	static PARTS = {
		corpo: { template: `modules/${MODULO}/templates/painel-desafios.hbs`, scrollable: [".rf-painel-lista"] }
	};

	posicaoPadrao() {
		return { left: Math.max(20, window.innerWidth - 640), top: 90 };
	}

	async _prepareContext() {
		const gm = game.user.isGM;
		const lista = desafiosVisiveis().map((d) => {
			const feitas = d.etapas.filter((e) => e.estado !== "pendente").length;
			const atual = d.etapas.find((e) => e.estado === "pendente");
			const resultado = d.niveis.find((n) => n.id === d.resultado);
			return {
				id: d.id,
				titulo: d.titulo,
				local: d.local,
				icone: d.icone,
				estado: d.estado,
				estadoInfo: ESTADOS_DESAFIO[d.estado],
				visivel: d.visivel,
				feitas,
				total: d.etapas.length,
				atual: atual?.titulo ?? "",
				resultado: resultado?.nome ?? "",
				contadores: d.contadores.map((c) => ({ nome: c.nome, valor: c.valor, max: c.max, pct: Math.round(((c.valor - c.min) / Math.max(1, c.max - c.min)) * 100) }))
			};
		});
		return { gm, lista, ativos: lista.filter((d) => d.estado === "ativo").length, recolhido: this.recolhido, minimizado: this.minimizado };
	}

	static #abrir(event, alvo) {
		DesafioApp.abrir(alvo.closest("[data-desafio]")?.dataset.desafio);
	}

	static async #novo() {
		const d = await salvarDesafio(desafioExemplo());
		EditorDesafioApp.abrir(d.id);
	}

	static #importar() {
		EditorDesafioApp.abrir(null);
	}

	static #exportar() {
		const nome = `reta-final-desafios-${new Date().toISOString().slice(0, 10)}.json`;
		foundry.utils.saveDataToFile(JSON.stringify(exportarDesafios(), null, "\t"), "application/json", nome);
	}

	static async #visivel(event, alvo) {
		const id = alvo.closest("[data-desafio]")?.dataset.desafio;
		const d = desafiosVisiveis().find((x) => x.id === id);
		if (d) await definirCampo(id, "visivel", !d.visivel);
	}

	static async #subir(event, alvo) {
		await moverDesafio(alvo.closest("[data-desafio]")?.dataset.desafio, -1);
	}

	static async #descer(event, alvo) {
		await moverDesafio(alvo.closest("[data-desafio]")?.dataset.desafio, 1);
	}
}
