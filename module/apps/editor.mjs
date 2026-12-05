import { MODULO } from "../config.mjs";
import { desafio, importarDesafios, salvarDesafio } from "../desafios.mjs";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

/* Editor do mestre: o JSON de um desafio, ou a importação de vários de uma vez. */
export class EditorDesafioApp extends HandlebarsApplicationMixin(ApplicationV2) {
	static abrir(desafioId) {
		if (!game.user.isGM) return null;
		const app = new this({ desafioId: desafioId ?? null });
		app.render({ force: true });
		return app;
	}

	constructor({ desafioId = null, ...opcoes } = {}) {
		super({ id: `reta-final-editor-${desafioId ?? "importar"}`, ...opcoes });
		this.desafioId = desafioId;
	}

	static DEFAULT_OPTIONS = {
		classes: ["reta-final", "rf-janela", "rf-editor"],
		tag: "form",
		window: { icon: "fa-solid fa-pen-nib", resizable: true },
		position: { width: 640, height: 680 },
		form: { handler: EditorDesafioApp.#salvar, closeOnSubmit: false, submitOnChange: false },
		actions: { arquivo: EditorDesafioApp.#arquivo }
	};

	static PARTS = {
		corpo: { template: `modules/${MODULO}/templates/editor.hbs` }
	};

	get title() {
		return this.desafioId ? `Editar · ${desafio(this.desafioId)?.titulo ?? ""}` : "Importar desafios";
	}

	async _prepareContext() {
		const d = this.desafioId ? desafio(this.desafioId) : null;
		return {
			importar: !this.desafioId,
			json: d ? JSON.stringify(d, null, "\t") : ""
		};
	}

	static async #arquivo() {
		const entrada = document.createElement("input");
		entrada.type = "file";
		entrada.accept = ".json,application/json";
		entrada.addEventListener("change", async () => {
			const arquivo = entrada.files?.[0];
			if (!arquivo) return;
			const texto = await foundry.utils.readTextFromFile(arquivo);
			this.element.querySelector("textarea[name=json]").value = texto;
		});
		entrada.click();
	}

	static async #salvar(event, form, formData) {
		const { json, substituir } = formData.object;
		let dados;
		try {
			dados = JSON.parse(json);
		} catch (erro) {
			ui.notifications.error(game.i18n.format("RETAFINAL.Aviso.JsonInvalido", { erro: erro.message }));
			return;
		}
		if (this.desafioId) {
			const salvo = await salvarDesafio({ ...dados, id: this.desafioId });
			ui.notifications.info(game.i18n.format("RETAFINAL.Aviso.Salvo", { titulo: salvo.titulo }));
		} else {
			const n = await importarDesafios(dados, { substituir: !!substituir });
			ui.notifications.info(game.i18n.format("RETAFINAL.Aviso.Importados", { n }));
		}
		this.close();
	}
}
