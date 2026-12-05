import { MODULO } from "./config.mjs";
import { ATRIBUTOS, HABILIDADES, POOLS } from "./desafios.mjs";
import { pedirAoMestre } from "./socket.mjs";

/*
 * Liga as etapas ao rolador do sistema (game.exaltedessence.RollForm): a etapa abre o mesmo diálogo das fichas,
 * com atributo, habilidade, pool e Resolve já escolhidos. O jogador ajusta Excellency, stunt e Charms como sempre,
 * e, quando a rolagem termina, os sucessos voltam para a etapa.
 */
export function instalarGanchoDoRolador() {
	const RollForm = game.exaltedessence?.RollForm;
	if (!RollForm) {
		console.warn(`${MODULO} | game.exaltedessence.RollForm não encontrado: as etapas não vão registrar as rolagens.`);
		return false;
	}
	const proto = RollForm.prototype;
	if (proto._retaFinalOriginal) return true;
	proto._retaFinalOriginal = proto._abilityRoll;
	proto._abilityRoll = async function (...args) {
		const ctx = this.object?.retaFinal;
		const retorno = await proto._retaFinalOriginal.apply(this, args);
		if (ctx) {
			delete this.object.retaFinal;
			await pedirAoMestre("registrarRolagem", {
				ctx,
				resultado: {
					sucessos: Number(this.object.diceRollTotal) || 0,
					ator: this.actor?.name ?? "—",
					usuario: game.user.name
				}
			});
		}
		return retorno;
	};
	return true;
}

/* Descrição curta do que a rolagem pede, para o botão. */
export function descreverRolagem(r) {
	const partes = [];
	if (r.tipo === "pool") partes.push(`Pool ${POOLS[r.pool] ?? r.pool}`);
	else {
		const par = [ATRIBUTOS[r.atributo], HABILIDADES[r.habilidade]].filter(Boolean).join(" + ");
		if (par) partes.push(par);
	}
	if (r.tipo === "social") partes.push(r.resolve != null ? `Resolve ${r.resolve}` : "Social");
	else if (r.dificuldade != null) partes.push(`dif. ${r.dificuldade}`);
	return partes.join(" · ");
}

/* Abre o rolador do sistema para o ator, preso à etapa. */
export async function rolarEtapa(actor, ctx, r) {
	if (!actor) return ui.notifications.warn(game.i18n.localize("RETAFINAL.Aviso.SemAtor"));
	if (!actor.isOwner) return ui.notifications.warn(game.i18n.format("RETAFINAL.Aviso.SemPermissao", { nome: actor.name }));
	if (typeof actor.actionRoll !== "function") return ui.notifications.error(game.i18n.localize("RETAFINAL.Aviso.SemRolador"));
	const dados = { rollType: r.tipo === "social" ? "social" : "ability" };
	if (actor.type === "npc") {
		dados.pool = r.tipo === "pool" && r.pool ? r.pool : "primary";
	} else {
		if (r.atributo) dados.attribute = r.atributo;
		if (r.habilidade) dados.ability = r.habilidade;
	}
	await actor.actionRoll(dados);
	const form = game.rollForm;
	if (!form?.object || form.actor !== actor) return;
	form.object.retaFinal = ctx;
	if (r.tipo === "social" && r.resolve != null) form.object.resolve = r.resolve;
	if (r.dificuldade != null) form.object.difficulty = r.dificuldade;
	form.render();
}
