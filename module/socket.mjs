import { MODULO } from "./config.mjs";
import { ajustarContador, marcarEtapa, registrarRolagem } from "./desafios.mjs";

const CANAL = `module.${MODULO}`;

/* Pedidos que um jogador pode fazer ao mestre. */
const ACOES_DO_MESTRE = {
	registrarRolagem: ({ ctx, resultado }) => registrarRolagem(ctx, resultado),
	ajustarContador: ({ desafioId, contadorId, delta }) => ajustarContador(desafioId, contadorId, delta),
	marcarEtapa: ({ desafioId, etapaId, estado }) => marcarEtapa(desafioId, etapaId, estado)
};

/* Avisos do mestre para todos. */
const avisos = new Map();

export function aoAviso(tipo, fn) {
	avisos.set(tipo, fn);
}

function souOMestreAtivo() {
	return game.users.activeGM?.isSelf ?? false;
}

export function registrarSocket() {
	game.socket.on(CANAL, async (msg) => {
		if (!msg?.tipo) return;
		if (msg.para === "mestre") {
			if (!souOMestreAtivo()) return;
			const fn = ACOES_DO_MESTRE[msg.tipo];
			if (fn) await fn(msg.dados ?? {});
			return;
		}
		if (msg.para && msg.para !== game.user.id && msg.para !== "todos") return;
		avisos.get(msg.tipo)?.(msg.dados ?? {});
	});
}

/* Executa no mestre: direto, se for o mestre; senão pelo socket. */
export async function pedirAoMestre(tipo, dados) {
	if (game.user.isGM) return ACOES_DO_MESTRE[tipo]?.(dados);
	if (!game.users.activeGM) {
		ui.notifications.warn(game.i18n.localize("RETAFINAL.Aviso.SemMestre"));
		return null;
	}
	game.socket.emit(CANAL, { tipo, dados, para: "mestre", de: game.user.id });
	return null;
}

/* Mestre avisa os jogadores (todos, ou um usuário pelo id). */
export function avisar(tipo, dados, para = "todos") {
	game.socket.emit(CANAL, { tipo, dados, para, de: game.user.id });
}
