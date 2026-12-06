# Ala 1 · Pátio e Jardins

![Referência](../referencias/ala1-patio.png)

| | |
|---|---|
| Arquivo | `src/mundo/ala1.txt` |
| Tamanho | 72×64 |
| Céu | dia aberto em quase toda a ala, com teto só nos estábulos, na capelinha e na casa de guarda |
| Nível | 1–4 |
| Cor dos monstros | musgo `#7F8C6A` |
| Marco | a grande fonte do jardim, com uma estátua do rei, vista por cima da cerca viva |
| Guardião | Rei das Gosmas, na Fonte Real · **fragmento 1** e a **Chave de Bronze** (abre a ala 2) |

## Clima e paleta

É a primeira ala, então precisa ser bonita e fácil de ler: muito céu, grama, flores e caminhos claros. É aqui que o jogador aprende a andar, atacar e abrir baú.

| Uso | Cor |
|---|---|
| Muralha | `#B8A88A`, argamassa `#6E6450`, musgo `#7A9A52` |
| Grama | `#5FA35A` com flores `#FFE08A` |
| Caminho | `#D2C29C` e `#B7A67E` |
| Cerca viva | `#3E7A3A`, com flores rosa `#F28CA6` |
| Madeira (estábulos) | `#7A5232`, palha `#D8B860` |
| Luz | neutra, `1.05`, névoa `#CFE8F5` em `.025` |

## Como o jogador anda

Entra pelo portão sul, vindo da Vila, e cai no **Pátio de Armas**, onde as primeiras gosmas pulam entre bonecos de treino: é o tutorial. O caminho de pedra se abre em três:
- **leste:** estábulos e celeiro, com ratos e um baú no palheiro
- **oeste:** horta e pomar, com morcegos nas árvores e a capelinha com o santuário
- **norte:** o labirinto de cerca viva, que esconde a **Chave de Ferro**

A chave abre o portão de grade da Fonte Real, onde fica o Rei das Gosmas. Depois dele, a porta norte do pátio vira a saída para as Cozinhas.

## Esboço

```
 TTTTTTTTTTTTTTTTTTTT[X → ala 2]TTTTTTTTTTTTTTTTTTTTT
 T   pomar        |  FONTE REAL (arena)  |  celeiro   T
 T   árvores      |  ~~ fonte ~~ estátua |  feno      T
 T                |______[G Chave Ferro]_|            T
 T capelinha      LABIRINTO DE CERCA VIVA   estábulos T
 T (santuário 2)  HHHHHHHHHHHHHHHHHHHHHHH   baias     T
 T                H  .   centro: chave  H             T
 T horta          HHHHHHHHHHHHHHHHHHHHHHH   poço      T
 T canteiros        caminho de pedra                  T
 T                  PÁTIO DE ARMAS     casa de guarda T
 T                  bonecos de treino  (santuário 1)  T
 TTTTTTTTTTTTTTTTTTTTTT[X ← Vila]TTTTTTTTTTTTTTTTTTTTTT
```

## Salas

| Sala | Tamanho | Piso · parede · teto | Luz | Decoração | Jogo |
|---|---|---|---|---|---|
| **A · Pátio de Armas** | 20×14 | pedra clara, `,` caminho · muralha `T` · céu | dia | `bonecotreino` ×4, suporte de lanças (`espada-parede` na muralha), `B` estandartes azuis na muralha, `barril` de água, estátua do guarda bocejando | 4 gosmas fracas, separadas (tutorial). 1 baú comum. |
| **B · Casa de Guarda** | 7×6, porta `D` | tábua · madeira · vigas:2 | quente `.7` | `mesa` com cartas espalhadas, `cama`, `lampiao`, `P` retrato pequeno de Malvar ("o primeiro"), `escudo-parede` | **Santuário 1**. Pergaminho 1: "Malvar disse que era só um ajuste na Pedra…" |
| **C · Estábulos** | 14×10 | palha · madeira · vigas:2,5 | quente `.8` | 4 baias separadas por `H` (aqui com textura de cerca de madeira, `cerca=madeira` na sala), `feno`, `carrinho`, `balde` (`jarro`), estátua do cavalariço escovando um cavalo de pedra | Ratos (enxame de 3). |
| **D · Celeiro** | 10×10 | palha · madeira · vigas:4 | quente `.6`, um raio de sol (`luz`) pela porta | `feno` empilhado em escada até um mezanino `4` | Baú comum no mezanino. Passagem `S` atrás do feno → **baú segredo**. |
| **E · Poço** | 6×6 | pedra · céu | dia | `poco`, `balde`, `flores` | Morador petrificado tirando água. |
| **F · Labirinto de Cerca Viva** | 24×20 | grama · `H` · céu | dia | corredores de 1 ou 2 casas, `flores` coloridas nas curvas, 2 `estatua-leao`, um banco no centro | Gosmas e goblins em pares. A **Chave de Ferro** fica no centro, num pedestal. Do alto se vê a fonte. |
| **G · Horta e Canteiros** | 14×10 | terra, `,` grama · cerca `H` · céu | dia | canteiros em fileiras, `cogumelos`, `bonecotreino` vestido de espantalho, `carrinho` | Ratos. 1 baú comum no galpão. |
| **H · Pomar** | 14×12 | grama · céu | dia | `arvore` em grade (8 a 10), `flores`, `caixa` de maçãs | Morcegos nas árvores (acordam quando o herói passa). |
| **I · Capelinha** | 7×9, porta `D` | lajota · reboco · abobada:3 | quente `.75` | `V` vitral no fundo (luz colorida), `banco` ×4, `vela` ×6, tapete azul até o altar | **Santuário 2**. |
| **J · Fonte Real (arena)** | 16×14 | mosaico `,` em volta da `~` · muralha `T` baixa · céu | dia | fonte grande `~` 6×4 no centro com a `estatua-rei` no meio, 4 `vaso-flor`, `B` estandartes, grade `G` na entrada | **Rei das Gosmas**. |

## Monstros

| Tipo | Quantos | Onde | Comportamento |
|---|---|---|---|
| Gosma (nv 1–2) | 10 | pátio, labirinto | corpo a corpo, pula devagar |
| Rato Gigante (nv 1–3) | 9, em enxames de 3 | estábulos, horta | enxame |
| Morcego (nv 2–3) | 6 | pomar, celeiro | voa, mergulha com aviso |
| Goblin (nv 3–4) | 6, em pares | labirinto, perto da fonte | corpo a corpo com lança |
| **Total** | ~31 | | |

## Baús, chaves e segredos

- **7 baús:** pátio, casa de guarda, celeiro (mezanino), horta, labirinto (beco sem saída), pomar e o segredo do celeiro.
- **Chave de Ferro:** centro do labirinto, abre a grade `G` (porta `K`) da Fonte Real.
- **Segredos:**
  - atrás do feno do celeiro, com a pista de um feno de cor diferente
  - um tijolo solto na muralha do pomar, com a pista de uma tocha apagada, que leva a um baú com a primeira arma verde

## Como ficou no `ala1.txt`

Diferenças pequenas do esboço, decididas ao escrever:
- O Pátio de Armas tem 20×15 e a Fonte Real 16×15, para fechar na muralha da borda.
- A fonte tem uma ilha (`1`) com uma pontezinha ao sul, porque objeto só pode ficar em casa de chão. A estátua do rei fica na ilha.
- A Chave de Bronze não está na lista de objetos, porque a porta dela é da ala 2 (a regra 10 reclamaria). O Guardião solta a chave pelo código da luta.
- A pista da tocha apagada do pomar ainda não existe (falta o desenho). As duas tochas acesas ao lado do tijolo solto marcam o lugar.
- A capelinha não tem tocha: as velas e o santuário bastam.

## Guardião · Rei das Gosmas

Uma gosma enorme, de coroa torta, que se acha muito importante.

1. **Fase 1 (100–50%):** pula até o herói e cai fazendo uma onda no chão. O aviso é uma sombra crescendo. Entre os pulos, ele para cansado.
2. **Fase 2 (50–0%):** a cada golpe forte, ele se divide em 2 gosmas médias, que se dividem em pequenas. A coroa fica com a maior, e é ela que precisa cair.
3. **Fraqueza:** a água da fonte. Empurrar uma gosma para dentro da fonte a deixa mais lenta.

Ao cair, solta o **fragmento 1** e a **Chave de Bronze**. A estátua do jardineiro volta a ser gente e vira o vendedor de sementes e poções verdes na Vila.
