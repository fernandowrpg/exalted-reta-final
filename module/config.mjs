export const MODULO = "exalted-reta-final";
export const SISTEMA = "exaltedessence";

const ouvintes = new Set();

/* Avisa as janelas abertas quando uma configuração do módulo muda. */
export function aoMudarConfiguracao(fn) {
	ouvintes.add(fn);
}

function notificar() {
	for (const fn of ouvintes) fn();
}

export function registrarConfiguracoes() {
	const registrar = (chave, dados) =>
		game.settings.register(MODULO, chave, {
			name: `RETAFINAL.Config.${chave}.Nome`,
			hint: `RETAFINAL.Config.${chave}.Dica`,
			config: true,
			onChange: notificar,
			...dados
		});

	registrar("temaKult", {
		scope: "client",
		type: Boolean,
		default: true,
		onChange: () => {
			notificar();
			document.body.classList.toggle("reta-final-kult", opcao("temaKult"));
		}
	});

	registrar("pastasSemideuses", { scope: "world", type: String, default: "DEUSES" });
	registrar("pastasAscendidos", { scope: "world", type: String, default: "DEUSES MENORES" });
	registrar("pastasInimigos", { scope: "world", type: String, default: "INIMIGOS, ARCONTES, ANJOS DA MORTE" });

	registrar("inimigosJogadores", {
		scope: "world",
		type: String,
		choices: {
			nenhum: "RETAFINAL.Config.inimigosJogadores.Nenhum",
			revelados: "RETAFINAL.Config.inimigosJogadores.Revelados",
			todos: "RETAFINAL.Config.inimigosJogadores.Todos"
		},
		default: "revelados"
	});

	const painel = (chave) => registrar(chave, { scope: "client", type: Boolean, default: true });
	painel("painelCirculo");
	painel("painelDesafios");

	/* Os desafios do mundo: só o mestre grava; os jogadores pedem pelo socket. */
	game.settings.register(MODULO, "desafios", {
		scope: "world",
		config: false,
		type: Object,
		default: { lista: [] },
		onChange: notificar
	});

	/* Posição, aba, recolhimento e minimização dos painéis, por usuário. */
	game.settings.register(MODULO, "paineis", {
		scope: "client",
		config: false,
		type: Object,
		default: {},
		onChange: notificar
	});
}

export function opcao(chave) {
	return game.settings.get(MODULO, chave);
}

export function estadoPainel(chave) {
	return opcao("paineis")?.[chave] ?? {};
}

export async function salvarEstadoPainel(chave, dados) {
	const todos = foundry.utils.deepClone(opcao("paineis") ?? {});
	todos[chave] = { ...todos[chave], ...dados };
	return game.settings.set(MODULO, "paineis", todos);
}

/* Nomes de pasta separados por vírgula, comparados sem caixa nem espaços nas pontas. */
export function listaDePastas(chave) {
	return String(opcao(chave) ?? "")
		.split(",")
		.map((s) => s.trim().toLocaleLowerCase("pt-BR"))
		.filter(Boolean);
}
