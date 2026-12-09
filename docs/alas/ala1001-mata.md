# Ala 1001 · Mata Profunda (Ato 2)

| | |
|---|---|
| Arquivo | `src/mundo/ala1001.txt` |
| Tamanho | 50×43 |
| Céu | a céu aberto, de dia; o Bosque dos Cogumelos e a Toca dos Lobinhos são mais escuros |
| Nível | 20–22 |
| Cor dos monstros | musgo `#4F8A3E` |
| Marco | o rio que corta a floresta de lado a lado, com a ponte de tábua no meio |
| Guardião | Carvalho Ancião, na Clareira do Carvalho Ancião · o **Espelho Verde** (abre o Lago Espelhado) e a relíquia Bolota da Sorte |
| Entrada | a estrada ao sul da Vila, que abre com a Chave das Catacumbas (vencer Malvar) |

## A história

Malvar fugiu do tamanho de um rato e quer crescer de novo com os quatro Espelhos da Vaidade. O primeiro ele deixou com o Carvalho Ancião, a árvore mais velha da floresta, que dormia havia mil anos como guardião da mata. Malvar o acordou com um feitiço e o pôs de guarda: agora as raízes dele atacam quem chega perto.

## Como o jogador anda

Chega-se do norte, na **Clareira da Chegada** (segura, com santuário). Dali saem três caminhos:
- **a oeste, o Bosque dos Cogumelos:** escuro, com cogumelos que brilham. Tem uma alavanca de raiz no meio e o vau de pedras para atravessar o rio.
- **a leste, a Colmeia Velha:** um prado de flores com um jardim cercado de arbustos. A segunda alavanca fica dentro do jardim, entre as abelhas.
- **ao sul, a Trilha do Riacho:** leva à ponte sobre o Rio das Pedras.

Do outro lado do rio, a **Margem Sul** liga:
- **o Moinho Velho:** uma casa de tábua com o lago do moinho, uma horta e um **porão escondido** (uma tábua mais clara na parede sul da casa).
- **a Toca dos Lobinhos:** uma caverna com a terceira alavanca e um **esconderijo** atrás de uma pedra mais clara na parede oeste. Do fundo da Toca se chega ao **Acampamento do Viajante** (seguro, com o segundo santuário) e à saída para o Lago, que só abre com o Espelho Verde.
- **o portão de raízes da Clareira do Carvalho Ancião:** só abre com as **três alavancas** puxadas.

## Esboço

```
 ##########################XX (da Vila) ########################
 # BOSQUE DOS      # CLAREIRA DA   ## COLMEIA VELHA            #
 # COGUMELOS        = CHEGADA (seg) ==  flores, jardim cercado #
 # alavanca 1       # santuário     ## [H alavanca 2 H]        #
 # (escuro)         ###### ######   ##                         #
 #                  # TRILHA DO RIACHO                         #
 ~~~~,,~~~~~~~~~~~~~~~~~~ ponte ~~~~~~~~~~~~ RIO ~~~~~~~~~~~~~~~
 # MARGEM SUL ............................................... #
 ###..########################G###################..##########
 # MOINHO VELHO  # CLAREIRA DO VOVÔ CARVALHO # TOCA DOS LOBINHOS#
 # casa, lago    #  (arena, redonda)         # alavanca 3, S   #
 # porão S       #                           ###..#############
 # horta         #                           # ACAMPAMENTO (seg) X → ala 1002
 ###############################################################
```

## Salas

| Sala | Piso · parede · teto | Luz | Jogo |
|---|---|---|---|
| Clareira da Chegada | grama, trilha de terra · penhasco de musgo · céu | dia | segura, santuário, a carta do Malvar, fogueira e barraca |
| Bosque dos Cogumelos | grama escura · musgo · céu | `.7`, névoa verde | cogumelos que brilham, alavanca 1, vau de pedras |
| Colmeia Velha | grama com flores · musgo · céu | dia | jardim de arbustos com a alavanca 2, potes de mel |
| Trilha do Riacho | grama · musgo · céu | dia | caminho torto até a ponte |
| Rio das Pedras e Ponte | água, ponte de tábua | dia | as duas travessias: a ponte e o vau |
| Moinho Velho | grama, casa de tábua (vigas) | dia, `.6` dentro | casa com sacos e feno, lago do moinho, horta, porão escondido |
| Toca dos Lobinhos | terra · caverna · pedra:3 | `.45`, névoa | alavanca 3 e o esconderijo |
| Clareira do Carvalho Ancião | grama clara · musgo · céu | `1` | arena redonda; dois baús raros aparecem com a vitória |
| Acampamento do Viajante | terra · musgo · céu | dia | segura, santuário, a saída para o Lago |

## O Guardião: Carvalho Ancião

- Anda devagar atrás do herói e bate com os galhos.
- **Fase 1:** a cada poucos segundos faz brotar três raízes do chão: um círculo escuro avisa onde, e depois elas sobem.
- **Fase 2 (metade da vida):** também joga castanhas em arco (a sombra mostra onde caem) e chama lobinhos de folha.
- **Fraqueza:** fogo (Bola de Fogo, arma com encanto de Fogo) dá dano a mais.

## Monstros

Cogumelo Saltitante (corpo), Lobinho de Folha (em bando, rápido) e Abelha Gorducha (voa e mergulha), níveis 20 a 22. Cada um com desenho 2D e modelo 3D.
