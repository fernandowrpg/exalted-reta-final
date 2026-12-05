import { MODULO, SISTEMA, aoMudarConfiguracao, opcao, registrarConfiguracoes } from "./config.mjs";
import { CATEGORIAS, categoriaDoAtor } from "./atores.mjs";
import { desafio, desafios, exportarDesafios, importarDesafios, registrarRolagem } from "./desafios.mjs";
import { instalarGanchoDoRolador, rolarEtapa } from "./rolagem.mjs";
import { aoAviso, registrarSocket } from "./socket.mjs";
import { PainelCirculoApp } from "./apps/painel-circulo.mjs";
import { PainelDesafiosApp } from "./apps/painel-desafios.mjs";
import { DesafioApp } from "./apps/desafio.mjs";
import { EtapaApp } from "./apps/etapa.mjs";
import { EditorDesafioApp } from "./apps/editor.mjs";
import { registrarDados } from "./dados.mjs";

registrarDados();

const atualizarCirculo = foundry.utils.debounce(() => {
	PainelCirculoApp.sincronizar();
	DesafioApp.atualizar();
}, 120);

const atualizarDesafios = foundry.utils.debounce(() => {
	PainelDesafiosApp.sincronizar();
	DesafioApp.atualizar();
	EtapaApp.atualizar();
}, 80);

Hooks.once("init", () => {
	registrarConfiguracoes();
	document.body.classList.toggle("reta-final-kult", opcao("temaKult"));
	foundry.applications.handlebars.loadTemplates([`modules/${MODULO}/templates/ator-linha.hbs`, `modules/${MODULO}/templates/regras.hbs`]);
	aoMudarConfiguracao(() => {
		if (!game.ready) return;
		atualizarCirculo();
		atualizarDesafios();
	});
	game.modules.get(MODULO).api = {
		circulo: () => PainelCirculoApp.sincronizar(),
		desafios: () => PainelDesafiosApp.abrirLista(),
		abrirDesafio: (id) => DesafioApp.abrir(id),
		abrirEtapa: (desafioId, etapaId) => EtapaApp.abrir(desafioId, etapaId),
		editar: (id) => EditorDesafioApp.abrir(id),
		listar: () => desafios(),
		desafio,
		importar: (dados, opcoes) => importarDesafios(dados, opcoes),
		exportar: () => exportarDesafios(),
		rolarEtapa,
		registrarRolagem,
		categoriaDoAtor
	};
});

Hooks.once("ready", () => {
	if (game.system.id !== SISTEMA) console.warn(`${MODULO} | Feito para o sistema Exalted Essence; sistema atual: ${game.system.id}`);
	instalarGanchoDoRolador();
	registrarSocket();
	aoAviso("abrir", ({ desafioId, etapaId }) => {
		const d = desafio(desafioId);
		if (!d || (!d.visivel && !game.user.isGM)) return;
		if (etapaId) EtapaApp.abrir(desafioId, etapaId);
		else DesafioApp.abrir(desafioId);
	});
	PainelCirculoApp.sincronizar();
	PainelDesafiosApp.sincronizar();
});

/* O Círculo acompanha fichas, pastas, jogadores e combate. */
for (const gancho of ["createActor", "deleteActor", "updateActor", "createFolder", "updateFolder", "deleteFolder", "updateUser", "userConnected"]) {
	Hooks.on(gancho, atualizarCirculo);
}
for (const gancho of ["createCombat", "updateCombat", "deleteCombat", "createCombatant", "deleteCombatant", "updateActorDelta", "canvasReady"]) {
	Hooks.on(gancho, atualizarCirculo);
}

/* Menu de contexto no diretório de atores: escolher a aba do Círculo à mão. */
function opcoesDeCategoria(opcoes) {
	const ator = (li) => game.actors.get((li instanceof HTMLElement ? li : li?.[0])?.dataset?.entryId ?? li?.data?.("documentId"));
	const marcar = (valor) => async (li) => {
		const actor = ator(li);
		if (!actor) return;
		if (valor === null) await actor.unsetFlag(MODULO, "categoria");
		else await actor.setFlag(MODULO, "categoria", valor);
	};
	for (const cat of Object.values(CATEGORIAS)) {
		opcoes.push({
			name: `Círculo: ${cat.singular}`,
			icon: `<i class="${cat.icone}"></i>`,
			condition: (li) => game.user.isGM && categoriaDoAtor(ator(li)) !== cat.chave,
			callback: marcar(cat.chave)
		});
	}
	opcoes.push({
		name: "Círculo: tirar do painel",
		icon: '<i class="fa-solid fa-circle-minus"></i>',
		condition: (li) => game.user.isGM && !!categoriaDoAtor(ator(li)),
		callback: marcar("nenhuma")
	});
	opcoes.push({
		name: "Círculo: seguir a pasta",
		icon: '<i class="fa-solid fa-folder-tree"></i>',
		condition: (li) => game.user.isGM && !!ator(li)?.getFlag(MODULO, "categoria"),
		callback: marcar(null)
	});
}
Hooks.on("getActorContextOptions", (app, opcoes) => opcoesDeCategoria(opcoes));

/* Atalho no diretório de atores para os dois painéis. */
Hooks.on("renderActorDirectory", (app, html) => {
	const raiz = html instanceof HTMLElement ? html : html?.[0];
	if (!raiz || raiz.querySelector(".reta-final-diretorio")) return;
	const destino = raiz.querySelector(".header-actions") ?? raiz.querySelector(".directory-header");
	if (!destino) return;
	const caixa = document.createElement("div");
	caixa.className = "reta-final-diretorio";
	caixa.innerHTML = `<button type="button" data-rf="circulo"><i class="fa-solid fa-circle-nodes"></i> O Círculo</button><button type="button" data-rf="desafios"><i class="fa-solid fa-scroll"></i> Reta Final</button>`;
	caixa.querySelector("[data-rf=circulo]").addEventListener("click", async () => {
		if (!opcao("painelCirculo")) await game.settings.set(MODULO, "painelCirculo", true);
		const { salvarEstadoPainel } = await import("./config.mjs");
		await salvarEstadoPainel("circulo", { minimizado: false });
		PainelCirculoApp.sincronizar();
	});
	caixa.querySelector("[data-rf=desafios]").addEventListener("click", () => PainelDesafiosApp.abrirLista());
	destino.append(caixa);
});
