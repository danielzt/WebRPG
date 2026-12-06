# Ala 2 · Cozinhas e Adegas

![Referência](../referencias/ala2-adega.png)

| | |
|---|---|
| Arquivo | `src/mundo/ala2.txt` |
| Tamanho | 64×56 |
| Céu | teto em toda a ala. Janelas altas só no Salão do Banquete (entardecer). |
| Nível | 4–7 |
| Cor dos monstros | arenito `#A8835A` |
| Marco | a lareira gigante do Salão do Banquete, que ilumina metade da ala |
| Guardião | Cozinheiro de Pedra, na Grande Cozinha · **fragmento 2** e a **Chave de Prata** (abre a ala 3) |

## Clima e paleta

Quente, cheiroso, abarrotado. Por cima tem luz de lareira e fornos e tudo em tom de caramelo. Por baixo ficam as adegas: escuras, à luz de velas, com teias e barris. É o primeiro contraste claro e escuro do jogo.

| Uso | Cor |
|---|---|
| Tijolo | arenito `#B08A62`, argamassa `#5A4030` |
| Piso (cima) | lajota `#A0563F` e `#CDA77E` |
| Piso (adega) | tábua `#6A5040` e `#7E5E48` |
| Vigas do teto | `#3E2A1C` |
| Toalhas e tapeçarias | vinho `#7A2A3A`, creme `#F3E3BF` |
| Luz | quente. `.8` em cima, `.36` nas adegas, névoa `#140C0A` em `.14` nas adegas |

## Como o jogador anda

A porta do Pátio dá no **Salão do Banquete**, enorme, com a mesa posta e congelada no meio do jantar. Saindo dele:
- **corredores dos criados:** estreitos e tortos, um pequeno labirinto
- **Despensa e Lavanderia**
- **escada para as Adegas:** descendo com `4 3 2 1`, porque as adegas ficam meia casa abaixo

A **Chave da Despensa** fica com um goblin ladrão nas adegas. Ela abre a Grande Cozinha, onde está o Cozinheiro de Pedra.

## Esboço

```
 ###########################[X → ala 3]#####################
 # SALÃO DO BANQUETE (24×16)          #  GRANDE COZINHA     #
 # W  W  W  W  janelas altas          #  (arena)  fornos F  #
 # mesa-longa ======================  K  caldeirão  panelas #
 # lareira F gigante   tapeçarias     #                     #
 #####D############D####################D###################
 # copa  | corredores dos criados (labirinto 1 casa) | lavand.#
 #  S    |  ┐ ┌─┐ ┌┘ └┐                             | varais #
 #####D######D################D#########################D###
 # DESPENSA        | ESCADA ↓ | ADEGA DOS VINHOS | ADEGA FRIA #
 # sacos, queijos  |  4321    | barris, velas    | gelo, teias#
 ###########[X ← ala 1]#####################################
```

## Salas

| Sala | Tamanho | Piso · parede · teto | Luz | Decoração | Jogo |
|---|---|---|---|---|---|
| **A · Salão do Banquete** | 24×16 | lajota, `r` tapete vinho sob a mesa · arenito · vigas:4 | quente `.8` + lareira | `mesa-longa` de 14 casas no centro com `candelabro` a cada 3, `cadeira` dos dois lados, `F` lareira enorme na parede oeste (3 casas), `W` janelas altas na parede norte, `P` quadros de `caca` e `natureza-morta`, `B` estandartes vinho, `lustre` ×2, 6 estátuas de convidados congelados (um com a colher na boca) | Goblins comendo (grupo de 4). Baú comum embaixo da mesa da ponta. |
| **B · Copa** | 6×6 | lajota · arenito · vigas:2,5 | quente `.6` | `armario` com pratos, `jarro`, `caixa` | Passagem `S` atrás do armário (um prato no chão é a pista) → **baú segredo**. |
| **C · Corredores dos Criados** | 30×6 | pedra · tijolo · pedra:2 | quente `.45`, uma tocha `t` em cada curva | corredores de 1 casa, `caixa` e `saco` largados, `vela` em nichos | Ratos em enxames. Um baú num beco sem saída. Bom para o Arqueiro. |
| **D · Lavanderia** | 10×8 | lajota molhada · reboco · vigas:2,5 | neutra `.7`, vapor (névoa clara `#D8D0C0`) | varais de lençóis (`decor` lençol: sprite largo pendurado, que tapa a visão), `caldeirao`, `jarro`, `poca` no chão | Gosmas de sabão (gosma com `cor=#E8F4F8`). Baú comum. |
| **E · Despensa** | 12×10 | tábua · madeira · vigas:2,5 | quente `.55` | prateleiras (`L` com textura de potes), `queijos`, `saco` de farinha empilhado, `barril`, presuntos pendurados, `caixa` | Ratos gordos. Baú comum. |
| **F · Escada das Adegas** | 4×8 | pedra · tijolo · pedra:2 | quente `.4` | degraus `4 3 2 1`, `vela` em nichos | Morcego. |
| **G · Adega dos Vinhos** | 16×12 | tábua · tijolo avermelhado `#8E5A44` · vigas:2,5 | quente `.36`, velas | fileiras de `barril` empilhados (2 alturas), `candelabro` no chão, `teia` nos cantos, `C` pilares de pedra | **Goblin ladrão** com a Chave da Despensa e 3 goblins. Baú raro. |
| **H · Adega Fria** | 10×10 | pedra · pedra fria `#7A8494` · abobada:2,5 | fria `.4`, `cristal` de gelo | blocos de gelo (`caixa` azul), `queijos` grandes, `teia` | Golem pequeno de gelo (golem com `cor=#A8D8F8`). **Santuário 1** na antessala da adega. |
| **I · Grande Cozinha (arena)** | 16×14 | lajota xadrez · arenito · vigas:3,5 | quente `.85`, 3 fornos `F` | `forno` ×3 na parede, `caldeirao` enorme no centro, `panelas` penduradas, `mesa` de corte, `pilha` de pratos, `B` estandarte do chef (uma colher dourada), estátua do avô do Pipo provando a sopa | **Cozinheiro de Pedra**. Porta `K` (Chave da Despensa). |
| **J · Sala dos Criados** | 8×6 | tábua · reboco · vigas:2,5 | quente `.7` | `cama` ×3, `armario`, `vela` | **Santuário 2**. Pergaminho 2. |

## Monstros

| Tipo | Quantos | Onde |
|---|---|---|
| Rato Gigante (nv 4–5) | 12, em enxames | corredores, despensa |
| Goblin (nv 5–6) | 10 | salão, adegas |
| Gosma de sabão (nv 4–5) | 6 | lavanderia |
| Morcego (nv 5) | 5 | escada, adega |
| Golem de gelo (nv 6–7) | 2 | adega fria |
| **Total** | ~35 | |

## Baús, chaves e segredos

- **8 baús:** salão, copa (segredo), corredor, lavanderia, despensa, adega dos vinhos (raro), adega fria e o segredo da lareira.
- **Chave da Despensa:** com o goblin ladrão (`leva=despensa`). Abre a Grande Cozinha.
- **Segredos:**
  - atrás do armário da copa
  - dentro da lareira do salão, que só abre com a lareira apagada: uma `alavanca` na adega fria apaga o fogo

## Guardião · Cozinheiro de Pedra

Um golem de pedra de touca e avental, bravo porque ninguém elogia a comida dele.

1. **Fase 1:** atira pãezinhos de pedra em arco (projétil lento, com sombra no chão) e mexe o caldeirão, que solta gosmas pequenas.
2. **Fase 2 (50%):** pega duas panelas e avança em investida, batendo uma na outra. O aviso é o som e as panelas para cima. Ao errar, fica tonto por 2 s.
3. **Fraqueza:** os fornos. Atrair o Cozinheiro para perto de um forno aceso o deixa vermelho e mais lento.

Ao cair, solta o **fragmento 2** e a **Chave de Prata**. O avô do Pipo volta a ser gente e vira o cozinheiro da taverna, que vende comida de cura.
