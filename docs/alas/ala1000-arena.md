# Ala 1000 · Arena dos Desafios

A arena (pedido do usuário em 2026-12-12), **implementada** (marco 55). Onde o texto abaixo e o código divergirem, vale o código: `src/Arena.php` e o bloco `arena` de `tabelas.php`.

**Diferenças do plano:** o mapa ficou com 34×30; o organizador fica em 32,7 (Mestre Gaspar); a primeira onda espera 6 s, e cada onda é calculada pelos heróis que estão dentro naquela hora; sem recarga entre desafios, sem limite de tempo, sem prêmio extra e com ouro e itens normais; o chefe de arena não usa o roteiro do Guardião.

## 1. Decisões do usuário

| Tema | Decisão |
|---|---|
| Acesso | Pela Vila, falando com o **organizador dos jogos** (NPC). Libera ao **vencer o Rei das Gosmas** (fim da ala 1), não o Ato 1 inteiro: `G.guardioes.includes('rei-gosmas')`. Antes disso o NPC só dá uma fala ("volte quando provar seu valor"). |
| Quem pode ser desafiado | Só monstros (e Guardiões) que o herói **já matou**: mesma regra do Livro dos Monstros (`livros.js`: `vistoMonstro`, `vistoGuardiao`; dado em `ficha.contas`, `G.guardioes`, `ficha.reliquias`). |
| Entrar | Teletransporte para o mapa da arena (ala 1000). |
| XP | Normal, pelo mesmo `premiar` de `combate.js`. |
| Sair | Um item (cristal) num canto da arena teletransporta para a Vila. |
| Dificuldade | **Fácil, Média e Difícil.** Cada uma muda **o nível dos monstros, a quantidade de monstros e a quantidade de ondas**. A tela mostra quantas ondas tem cada uma. O **número de ondas é fixo por dificuldade**. |
| Geração | Pelo **nível dos heróis que vão participar** (média do grupo, com piso e teto), mais o desvio da dificuldade. |
| Ritmo | **Frenético, ondas cheias de monstros.** Acabou a onda: **aviso em texto** ("Onda 3!") e a próxima **começa na hora**, sem pausa. |
| Chefes | **Toda onda tem pelo menos um chefe.** Pode haver mais de um na mesma onda. Só entram Guardiões já vencidos. |
| Equilíbrio | Pode haver **buff na vida dos monstros** para acompanhar o grupo. |
| Morrer | **Encerra a arena para quem morreu e ele volta à Vila.** Em grupo, os **amigos podem ressuscitá-lo, sem tempo limite** (mecânica do marco 20, segurar Usar perto do caído). A arena só acaba para o grupo se todos caírem ou saírem. |

## 2. O que já existe e serve

- **Modelo de ala especial:** o Desafio da Semana (ala 998, `Catacumbas::DESAFIO`; `Mundo::consultar` zera `castle_monsters` e o progresso).
- **"Já matou":** `ficha.contas[tipo]` (sobe em `premiar`, `combate.js`) e o Livro.
- **Ressuscitar o amigo:** marco 20 (`revividos` em `campaigns.state`).
- **Os Guardiões já têm os 3 desenhos** (2D, 3D simples, 3D detalhado): chefe de arena não pede arte nova.

## 3. Mapa (`src/mundo/ala1000.txt`)

- Coliseu a céu aberto, uns 32×28, escrito à mão (as alas nunca são geradas).
- Portão dos Heróis ao sul (`chegada`); cristal de volta no canto nordeste.
- Objetos novos no formato: `nascer x,y [chefe]` (ponto de nascer invisível, uns 10 a 12 comuns e 3 ou mais de chefe) e `portal x,y ala=0 chegada=x,y`.
- `Ala::erros` ganha um ramo para a ala 1000: 0 santuário, 0 Guardião fixo, 0 monstro, 0 baú, 0 `saida`, 1 `portal`, `nascer` a 6 casas ou mais da `chegada`.
- **Fora da progressão:** não entra em `alasProntas` (senão entra no Livro e na viagem), sem santuário, sem renascer (`Mundo::consultar` pula o bloco quando `$n === Arena::ALA`).

## 4. O organizador na Vila

- Tenda no norte da Vila (linhas 5 a 10, entre a Forja e o Mural).
- **Três desenhos obrigatórios:** `SPRITES.organizador` (`arte.js`), `GENTE_NOMES` (`objetos3d.js`), `gente3d.js`. Os testes de `gente3d` já cobram.
- Nome sugerido: Mestre Gaspar (falta confirmar). Tela em `balcao.js`, contas em `public/js/arena.js`.
- **Tela:** 1) dificuldade (mostra o número de ondas), 2) monstros já vencidos (os outros aparecem apagados), 3) chefes (Guardiões vencidos), 4) resumo e "Lutar!". Só `<button>`, para o controle e o direcional.
- Se já há arena em andamento na campanha: "Fulano está na arena (onda X de Y): Entrar".

## 5. Ondas (números em `tabelas.php`, bloco `arena`)

Valores iniciais, para ajustar jogando:

| Dificuldade | Ondas | Nível dos monstros | Quantidade | Buff de vida |
|---|---|---|---|---|
| Fácil | 5 | média do grupo − 2 | × 0,8 | ×1,0 |
| Média | 8 | média do grupo | × 1,0 | ×1,15 |
| Difícil | 12 | média do grupo + 3 | × 1,3 | ×1,3 |

- **Composição sem sorteio:** o servidor monta a lista da onda (`Arena::onda`). Quantidade = base + crescimento por onda + bônus por herói, até um teto. Os tipos giram pela lista escolhida. Os pontos de nascer são dados em rodízio.
- **Chefes:** toda onda tem pelo menos 1. Sugestão: 1 chefe nas primeiras ondas, +1 a cada 3 ondas, até o teto de chefes vivos. O Guardião dá o desenho e o nome ("Rei das Gosmas da Arena").
- **v1 do chefe ("chefe de arena"):** desenho do Guardião, tamanho maior, golpe com aviso, vida/dano/XP por fórmula em `arena.chefe`. Exportar `golpes(ctx)` de `chefes2.js`. Os roteiros de verdade (vários chefes ao mesmo tempo) exigiriam separar `chefe`, `gDef`, `guardiaoObj` e a barra do `combate.js`, e ficam para depois.
- **Frenético:** os monstros nascem em **levas curtas** (alguns a cada poucos segundos), com **teto de monstros vivos ao mesmo tempo** (`maxVivos`) para o celular aguentar. O resto espera na fila. A onda só termina quando a fila e os vivos acabam; aí vem o texto e a próxima começa na hora.
- **Fim:** depois da última onda, o estado vira `vencida`, o cristal acende e o objetivo diz "Toque no Cristal de Volta".

### Balanceamento com o grupo (decisão do usuário em 2026-12-13)

Vale sobre o que está acima neste §5.

- **Força:** vida e dano dos monstros e chefes × 1,25 a cada herói além do primeiro, acumulando (2: ×1,25; 4: ×1,95; 8: ×4,77).
- **Quantidade:** os monstros comuns multiplicam pelo número de heróis (2: o dobro; 3: o triplo).
- **Chefes:** +1 a cada 2 heróis extras, até 5 na onda.
- **Contam todos** os que estão dentro, inclusive os caídos.
- A conta é feita quando cada onda começa: quem entra depois vale a partir da onda seguinte.

## 6. Servidor e cooperativo

- Uma arena por campanha, em `campaigns.state.arena`: `{rodada, desafio, dificuldade, nivel, grupo, onda, total, lista, estado, dentro[], inicio}`.
- Classe nova `src/Arena.php` e rota `POST arena` (`ver`, `comecar`, `entrar`, `sair`). `comecar` roda numa transação (`Db::tx`); se dois heróis apertam juntos, o segundo entra na arena já aberta.
- O servidor decide a composição e quando a onda avança. Cada aparelho cria os monstros da lista com os mesmos ids (`r{rodada}o{onda}:{n}`). O dano é somado no servidor como nas alas normais; a posição vem do herói mais perto.
- `Mundo::consultar` para a ala 1000: as definições vêm de `Arena::defs($s['arena'])` depois de ler o estado. Devolve `'arena'` no resumo.
- **Entrar no meio:** permitido; o nível da arena já está fixo.
- **Morrer:** o herói não cria saco e volta à Vila com metade da vida. Antes disso, em grupo, fica caído esperando sem prazo; se todos caírem, a arena encerra e os monstros da ala 1000 são apagados.
- **Recarregar a página** com `ficha.ala = 1000` e a arena encerrada: `Campanhas::eu` manda o herói de volta à Vila.

## 7. Cristal de volta

- Três desenhos obrigatórios: `SPRITES.portal` / `portal-aceso` (`arte.js`), `OBJETOS` (`objetos3d.js`), `DETALHADOS` (`objetos-detalhados3d.js`).
- Apagado durante as ondas: usar pergunta "Sair? O desafio acaba para você". Aceso quando vencida.
- Teste novo: garantir que `portal` tem os três desenhos (o regex de `objetos3d.test.mjs` só olha `npc|decor|brinquedo`).

## 8. XP, ouro e abuso

- XP e ouro pelo `premiar` normal. Opcional em `tabelas.arena`: fatores de ouro e item.
- O número de ondas é fixo, há `limite` de tempo e `recarga` entre desafios (sugestão 5 min). Chefe de arena dá XP da fórmula `arena.chefe`, nunca a XP cheia do Guardião, e nada de chave, fragmento ou pet.
- `contas` seguem subindo (Livro).

## 9. Gestão (AGENTS.md)

- Mostrar o estado da arena na tela do jogo (`gestao.js`).
- Ação nova em `ACOES`: "Encerrar a arena" (`Gestao::mundo`: apagar `s['arena']` e os `castle_monsters` da ala 1000).
- `nomeAla` mostra `T.arena.nome` em vez de "Ala 1000".
- Teste em `tests/gestao.php`.

## 10. Testes

- `tests/arena.php` (incluído em `tests/run.php`): `ala1000.txt` válida (e uma quebrada de propósito); `comecar` recusa monstro e Guardião não vencidos; a composição é a mesma em duas chamadas e cresce com o grupo; onda acaba e a próxima nasce na hora; a última leva a `vencida`; todos caídos encerra; `eu` com `ficha.ala=1000` e sem arena manda para a Vila; `consultar` na 1000 não renasce nada.
- `tests/js/arena.test.mjs`: `desafiaveis` bate com o Livro; filtra `pergaminho`, `elite` e `tentaculo`; `gente3d` e `objetos3d` cobrem os desenhos novos.

## 11. Etapas (uma de cada vez, o usuário confere antes da próxima)

1. Docs: esta página, `plano.md` (§1 e marco), `formato.md` (`nascer`, `portal`), `ala0-vila.md`.
2. Mapa `ala1000.txt` e regras do teste de alas; planta em `ferramentas/planta.php?ala=1000`.
3. Cristal de volta nos 3 desenhos.
4. Organizador nos 3 desenhos e a tenda na `ala0.txt`.
5. Servidor (`Arena.php`, rota, integração em `consultar` e `Campanhas::eu`) com testes.
6. Cliente: tela, `arena.js`, ondas, aviso de texto, HUD, morrer e voltar.
7. Chefes de arena.
8. Cooperativo: entrar no meio, ressuscitar, derrota do grupo. Dois navegadores.
9. Gestão.
10. Ajuste dos números jogando.

## 12. Riscos

- `combate.js` tem mais de 2300 linhas: o modo arena fica em `arena.js`, com ganchos pequenos.
- Desempenho no celular com muitos monstros e vários chefes em 3D detalhado: `maxVivos` e o modo simples automático.
- Comportamentos feitos para outros mapas (enxame, disfarce, mergulho): a armadura precisa nascer acordada.
- A ficha pode estar atrasada: `salvar(true)` antes de `comecar`, para o servidor ver as `contas`.

## 13. Em aberto

- Nome do organizador (Mestre Gaspar?) e do cristal; número do marco no `plano.md` §12 (os 37 a 54 já estão propostos em `historia-fases.md`).
- Ouro e itens da arena reduzidos? Prêmio em ouro por vencer? Recarga entre desafios?
- Morte na arena conta para o mural e as missões?
- Placar de arena na taverna?
- Malvar e Malvar, o Magnífico podem ser chefes da arena?
- Os números da tabela do §5 são só ponto de partida.
