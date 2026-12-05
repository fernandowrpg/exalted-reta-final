# Exalted: Reta Final

Módulo de Foundry VTT (v13) para **Exalted: Essence** (sistema `exaltedessence` 2.0.11), feito para a reta final de uma campanha: o Círculo à vista, os desafios de cada cena com as etapas explicadas e as rolagens do sistema ligadas a elas. Visual de **Kult**: vazio, osso, sangue, ferrugem e ouro velho, com IM Fell, Crimson Pro e Oswald.

## O que tem

### Painel do Círculo

Painel flutuante com três abas:

- **Semideuses**: os Exaltados em jogo. Entram as fichas das pastas configuradas (padrão `DEUSES`) e o personagem de cada jogador.
- **Ascendidos**: quem já subiu (padrão: pasta `DEUSES MENORES`). O mestre move um semideus para cá com o botão da coroa, e o chat recebe o anúncio.
- **Inimigos**: os possíveis inimigos (padrão: `INIMIGOS`, `ARCONTES`, `ANJOS DA MORTE`, com subpastas). O mestre revela cada um aos jogadores com o olho; os jogadores veem só o estado da vida, nunca os números.

Cada linha mostra a vida (níveis do sistema, com dano letal e agravado), motes, Essence, anima (destacada em Burning e Bonfire), Power, Will, Defense, Soak, Hardness e Resolve; NPCs mostram as pools e o grupo de batalha (Size e Drill). Quem está no combate sobe para o topo com a borda de sangue. Clique no retrato para a ficha, no nome para centralizar no token e no dado para abrir o rolador do sistema.

Pelo menu de contexto do diretório de atores, o mestre põe qualquer ficha numa aba (ou tira do painel), sem mexer nas pastas.

### Desafios da reta final

O painel **Reta Final** lista os desafios. Cada desafio abre na **sua própria janela**:

- o que está em jogo, quando o Círculo vence e quando perde;
- **contadores** (Alarme, Atenção, Domínio…) com marcos que avisam no chat quando são alcançados;
- as **etapas**, cada uma com o que conta como **sucesso** e como **falha**. Cada etapa abre na **sua própria janela**, com a explicação completa, as rolagens, a tabela de faixas de sucesso e o histórico;
- as **regras da cena**, resumidas e com a página do livro, à vista dos jogadores: influência social, gambits, Defend Other, combate, anima, qualidades sociais e imaterial, além de regras próprias da cena. Uma etapa com rolagem social mostra as regras de influência social sozinha;
- os **perigos** e participantes, ligados às fichas do mundo pelo nome (os inimigos importados do Essence Antagonist Forge entram assim), com vida, defesas e as pools para rolar direto dali. Um nome que não existe no mundo aparece marcado para o mestre;
- os **níveis de vitória**, e o mestre marca o resultado.

### Rolagens ligadas ao sistema

O botão de uma rolagem abre o **mesmo rolador das fichas** (`game.exaltedessence.RollForm`), já com atributo, habilidade, pool e Resolve escolhidos. O jogador ajusta Excellency, stunt e Charms como sempre; quando ele rola, os sucessos voltam para a etapa:

- compara com a dificuldade (ou com o Resolve, nas sociais) e mostra os extras;
- escolhe a faixa de resultado pela tabela da etapa;
- soma ao progresso da etapa, se a rolagem acumula;
- move os contadores (por exemplo, falhar sobe o Alarme em 1);
- conclui a etapa quando o alvo é alcançado;
- manda um cartão no estilo Kult para o chat.

O mestre precisa estar conectado para registrar as rolagens dos jogadores.

O mestre pode abrir qualquer desafio ou etapa na tela de todos os jogadores (botão da antena).

## Formato dos desafios

Os desafios ficam no mundo (configuração `desafios`). O mestre cria, edita em JSON, importa e exporta pelo painel. Exemplo:

```jsonc
{
	"id": "cripta",
	"titulo": "A Cripta",
	"local": "Igreja da Trombeta",
	"icone": "fa-solid fa-church",
	"resumo": "<p>O relicário da Trombeta.</p>",
	"venceQuando": "<p>Lie está com a Trombeta na mão, de pé.</p>",
	"perdeQuando": "<p>O Arauto leva a Trombeta.</p>",
	"regras": ["gambits", "imaterial", { "titulo": "O relicário", "texto": "<p>Tocar o relicário materializa o Arauto.</p>" }],
	"estado": "ativo",               // pendente | ativo | concluido | falhou
	"visivel": true,                 // os jogadores veem
	"participantes": ["Lie"],        // nomes de atores do mundo
	"perigos": [{ "nome": "O Arauto Sem Boca", "nota": "Invisível até tocarem o relicário." }],
	"contadores": [
		{ "id": "alarme", "nome": "Alarme", "min": 0, "max": 6, "valor": 3,
		  "marcos": [{ "valor": 4, "texto": "O sino toca." }] }
	],
	"etapas": [
		{
			"titulo": "Abrir o relicário",
			"texto": "<p>O anel abre sem teste. Sem anel, Force dif. 5.</p>",
			"sucesso": "<p>O relicário abre.</p>",
			"falha": "<p>Não abre, e o Alarme sobe.</p>",
			"regras": ["anima"],         // além das do desafio; rolagem social já traz "influencia-social"
			"alvo": null,                // progresso que conclui a etapa (opcional)
			"rolagens": [
				{
					"rotulo": "Forçar o relicário",
					"tipo": "ability",       // ability | social | pool (NPC)
					"atributo": "force",     // force | finesse | fortitude
					"habilidade": "physique",// athletics, awareness, close, craft, embassy, integrity, navigate,
					                         // performance, physique, presence, ranged, sagacity, stealth, war
					"dificuldade": 5,        // ou "resolve" nas sociais
					"conclui": true,         // passar conclui a etapa
					"acumula": "",           // "" | sucessos | extras | acertos (soma no progresso)
					"faixas": [{ "min": 0, "max": 4, "texto": "Não abre." }, { "min": 5, "texto": "Abre." }],
					"efeitos": { "falha": [{ "contador": "alarme", "delta": 1 }] },
					"nota": "Alarme vai a 6 se for na força."
				}
			]
		}
	],
	"niveis": [{ "nome": "Vitória plena", "condicao": "Trombeta na mão, sem dano sério." }],
	"notas": "<p>Só o mestre vê.</p>"
}
```

Os textos aceitam HTML ou texto simples, e links `@UUID[...]` do Foundry.

Regras do catálogo (`regras`): `influencia-social`, `gambits`, `defender-outro`, `combate`, `anima`, `qualidades-sociais` e `imaterial`. Uma regra própria da cena é `{ "titulo", "texto", "icone" }`.

## Configurações

Em *Configurações → Módulos*:

- Tema Kult (por usuário).
- Pastas dos semideuses, dos ascendidos e dos inimigos.
- O que os jogadores veem dos inimigos: nada, só os revelados ou todos.
- Cada painel.

## API

`game.modules.get("exalted-reta-final").api`:

- `circulo()`, `desafios()`: mostram os painéis.
- `abrirDesafio(id)`, `abrirEtapa(desafioId, etapaId)`, `editar(id)`.
- `listar()`, `desafio(id)`, `importar(dados, { substituir })`, `exportar()`.
- `rolarEtapa(actor, { desafioId, etapaId, rolagemId }, rolagem)`.
- `categoriaDoAtor(actor)`.

## Instalação

Manifesto: `https://github.com/fernandowrpg/exalted-reta-final/releases/latest/download/module.json`

## Desenvolvimento

```
npm install
npm run build   # verificação + dist/module.zip e dist/module.json
```

Para lançar uma versão:

1. Suba a versão no `package.json`.
2. Escreva a seção `## <versão>` no `CHANGELOG.md`.
3. Faça o push na `main`. O workflow *Release* cria a tag, o `module.zip` e o `module.json`.

Exalted é marca registrada da Paradox Interactive AB; Kult: Divinity Lost é da Helmgast AB. Projeto de fã, sem afiliação.
