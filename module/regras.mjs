import { enriquecer, esc } from "./texto.mjs";

/*
 * Regras do Exalted: Essence que uma cena pode pôr na tela, resumidas em português e com a página do livro.
 * Um desafio ou uma etapa lista ids deste catálogo em `regras`, ou regras próprias da cena ({ titulo, texto }).
 * Uma etapa com rolagem social recebe "influencia-social" sozinha.
 */
export const REGRAS = {
	"influencia-social": {
		titulo: "Influência social",
		icone: "fa-solid fa-comments",
		fonte: "Essence, p. 131–135",
		html: `
<p><b>Rolagem:</b> Atributo + Habilidade (Presence, Performance, Embassy ou War). Passa quem tirar sucessos <b>iguais ou maiores que o Resolve</b> do alvo. O que sobrar são <b>extras</b>, que compram efeitos.</p>
<p><b>Resolve:</b> 2 de base, 3 com Integrity 1+ e 4 com Integrity 3+. Em cada categoria (Virtude e Intimidade), conta só a mais forte que pesa no pedido:</p>
<ul>
	<li>a favor do que se pede: Menor <b>−2</b>, Maior <b>−3</b>;</li>
	<li>contra o que se pede: Menor <b>+2</b>, Maior <b>+3</b>;</li>
	<li>o Resolve nunca fica abaixo de 1.</li>
</ul>
<p><b>Ações</b> (entre parênteses, o custo em extras):</p>
<ul>
	<li><b>Persuade (2):</b> o alvo faz algo que é um pequeno incômodo. Com <b>+2 extras</b>, uma tarefa séria, com perigo. Com <b>+4 extras</b>, arrisca quase tudo, menos a vida.</li>
	<li><b>Dissuade (2):</b> o alvo deixa de fazer uma ação por um turno. Com +2 extras, pela cena; com mais +2, pela história.</li>
	<li><b>Instill (1):</b> cria uma Intimidade Menor (uma crença, um medo, um afeto).</li>
	<li><b>Strengthen (2):</b> uma Intimidade Menor vira Maior.</li>
	<li><b>Weaken (3):</b> Maior vira Menor, ou Menor some. Uma vez por cena em cada Intimidade.</li>
	<li><b>Read Intentions:</b> o objetivo do alvo na cena (1), uma Intimidade ou Virtude Menor (2) ou Maior (3).</li>
	<li><b>Set Up (2):</b> −1 no Resolve do alvo contra a próxima influência de um aliado. Aceita Close Combat, War e Physique.</li>
</ul>
<p>Ir contra uma Virtude ou Intimidade também encarece os efeitos extras: +2 se for Menor, +3 se for Maior.</p>
<p><b>Se falhar:</b> não dá para repetir o mesmo argumento. Mudar de abordagem (do suborno para a ameaça, por exemplo) dá <b>+2 de Resolve</b> ao alvo.</p>
<p><b>Resistir:</b> quem é influenciado pode aceitar um <b>hard bargain</b> (um custo que ele mesmo escolhe) ou ignorar a influência. Se ignorar, quem influenciou ganha os extras como dados numa outra rolagem da cena.</p>
<p><b>Influência inaceitável:</b> pedir mais do que os extras pagaram, pedir morte certa ou pedir que o alvo abandone a Virtude Maior. O alvo recusa e não dá dados.</p>
<p><b>Vários alvos:</b> cada um compara os sucessos com o próprio Resolve. Presence e Integrity sofrem −3 dados. Performance atinge todos que veem ou ouvem, sem escolher quem. Embassy e War servem para organizações.</p>
<p><b>Em combate:</b> a influência é a ação do turno, curta (uma ordem, um apelo), e pode entrar numa sequência (flurry).</p>`
	},
	gambits: {
		titulo: "Gambits",
		icone: "fa-solid fa-hand-fist",
		fonte: "Essence, p. 141",
		html: `
<p>Gambit é um ataque decisivo que, em vez de dano, impõe um efeito. Declare no passo 1 e aposte o <b>Power</b> do gambit (no lugar da Hardness). Role o ataque contra a <b>Defense</b>: se passar, o efeito acontece e os extras rendem o bônus. <b>Se errar, gasta 1 Power.</b> Não há contra-ataque a um gambit.</p>
<ul>
	<li><b>Disarm (Power = Defense do alvo):</b> só com ataque físico. Ele larga a arma, e cada extra dá 1 Power a um aliado.</li>
	<li><b>Pilfer (3):</b> Atributo + Stealth. Tira um item que não é arma, e cada extra dá 1 Power a um aliado.</li>
	<li><b>Distract (2):</b> pode usar Performance ou Presence contra o Resolve. −1 de Defense no alvo, e −1 por extra, até o fim da rodada.</li>
	<li><b>Ensnare (3):</b> o alvo não se move pelo resto da rodada, e uma rodada a mais por extra.</li>
	<li><b>Reveal Weakness (3):</b> −2 de Soak por rodadas iguais aos extras (Soak 6+ cai pela metade). Aceita Craft ou War.</li>
	<li><b>Knockback (4)</b> afasta uma faixa de alcance. <b>Knockdown (4)</b> derruba.</li>
</ul>
<p>O mestre pode criar gambits da cena: um efeito, um custo em Power e o que os extras fazem.</p>`
	},
	"defender-outro": {
		titulo: "Defender outro",
		icone: "fa-solid fa-shield-halved",
		fonte: "Essence, p. 139",
		html: `
<p>Defend Other protege um aliado em alcance próximo até a próxima rodada. Os ataques contra ele usam a <b>sua Defense</b>, somada à Defense da sua arma. Se o ataque for decisivo, <b>você recebe o dano</b> e aplica o seu Soak.</p>`
	},
	combate: {
		titulo: "Combate em resumo",
		icone: "fa-solid fa-khanda",
		fonte: "Essence, p. 136–138",
		html: `
<ul>
	<li><b>Withering:</b> ataque contra a Defense. Acertar dá 1 Power, mais 1 por extra (nunca menos que o Overwhelming da arma).</li>
	<li><b>Decisive:</b> exige Power igual ou maior que a <b>Hardness</b> do alvo. O dano é o Power gasto mais os extras do ataque. O Soak tira sucessos do dano, e o que sobra vira níveis de vida.</li>
	<li>Os motes voltam 1 por rodada enquanto a luta for de verdade.</li>
</ul>`
	},
	anima: {
		titulo: "Anima",
		icone: "fa-solid fa-sun",
		fonte: "Essence, p. 183",
		html: `
<p>Cada mote gasto ou comprometido gera 1 de anima. Fora de combate, cada Charm só gera anima uma vez por cena.</p>
<ul>
	<li><b>Dim (1–2):</b> a marca de casta aparece.</li>
	<li><b>Glowing (3–4):</b> luz suave. Ninguém repara sem motivo.</li>
	<li><b>Burning (5–6):</b> ilumina a sala, e a natureza divina não se esconde: −3 dados em Stealth para não ser notado.</li>
	<li><b>Bonfire (7–9):</b> visível de muito longe.</li>
	<li><b>Iconic (10):</b> visível no horizonte, com a imagem do personagem.</li>
</ul>
<p>No fim da cena, o jogador baixa a anima em 1 ou 2.</p>`
	},
	"qualidades-sociais": {
		titulo: "Qualidades sociais dos antagonistas",
		icone: "fa-solid fa-mask",
		fonte: "Essence, p. 318–320",
		html: `
<ul>
	<li><b>Judge's Ear:</b> quem tenta esconder a verdade dele aceita um hard bargain: ou ele sabe que é mentira, ou o mentiroso perde 1 dado para enganá-lo pelo resto da história (até −4).</li>
	<li><b>Unshakeable:</b> +1 na dificuldade para lhe incutir um Princípio.</li>
	<li><b>High-Profile:</b> até 4 vezes por história, quem o prejudica sofre uma complicação de −1 dado num Merit ou num tipo de influência. Acaba se houver penitência pela Virtude Maior dele.</li>
	<li><b>Awe-Inspiring Mien:</b> −1 dado em combate para quem o vê. Exaltados resistem com Integrity dificuldade 3.</li>
</ul>`
	},
	imaterial: {
		titulo: "Imaterial",
		icone: "fa-solid fa-ghost",
		fonte: "Essence, p. 319",
		html: `
<p>Uma criatura imaterial não é vista nem ouvida, não sofre a maioria dos ataques mundanos e não influencia o mundo material. Para tocar a Criação, paga <b>3 motes</b> e se materializa: fica visível, vulnerável e paga o custo normal dos Charms.</p>`
	}
};

/* Uma regra da cena pode ser um id do catálogo ou { titulo, texto, icone }. */
export function normalizarRegra(r) {
	if (typeof r === "string") return REGRAS[r] ? r : null;
	if (!r || typeof r !== "object") return null;
	const titulo = String(r.titulo ?? "").trim();
	const texto = String(r.texto ?? "").trim();
	if (!titulo || !texto) return null;
	return { titulo, texto, icone: String(r.icone ?? "").trim() };
}

export function normalizarRegras(lista) {
	return (Array.isArray(lista) ? lista : lista == null ? [] : [lista]).map(normalizarRegra).filter(Boolean);
}

const chave = (r) => (typeof r === "string" ? r : `proprio:${r.titulo}`);

export const mesmaRegra = (a, b) => chave(a) === chave(b);

/* As regras que uma etapa mostra: as dela e, se houver rolagem social, a de influência social. */
export function regrasDaEtapa(e) {
	const ids = [...e.regras];
	if (e.rolagens.some((r) => r.tipo === "social")) ids.unshift("influencia-social");
	return unicas(ids);
}

/* As regras de um desafio: as dele e as de todas as etapas. */
export function regrasDoDesafio(d) {
	return unicas([...d.regras, ...d.etapas.flatMap(regrasDaEtapa)]);
}

function unicas(lista) {
	const vistas = new Set();
	return lista.filter((r) => {
		const k = chave(r);
		if (vistas.has(k)) return false;
		vistas.add(k);
		return true;
	});
}

/* Pronto para o template: título, ícone, fonte e HTML. */
export async function prepararRegras(lista) {
	return Promise.all(
		lista.map(async (r) => {
			if (typeof r === "string") {
				const x = REGRAS[r];
				return { id: r, titulo: x.titulo, icone: x.icone, fonte: x.fonte, html: x.html };
			}
			return { id: `proprio-${esc(r.titulo)}`, titulo: r.titulo, icone: r.icone || "fa-solid fa-scroll", fonte: "Regra da cena", html: await enriquecer(r.texto) };
		})
	);
}
