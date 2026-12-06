# Ala 6 · Sala do Trono

![Referência](../referencias/ala6-trono.png)

| | |
|---|---|
| Arquivo | `src/mundo/ala6.txt` |
| Tamanho | 48×64 |
| Céu | teto altíssimo (6), noite estrelada nos vitrais. A cúpula sobre o trono se abre no fim. |
| Nível | 20 |
| Cor dos monstros | dourado `#D8B860` |
| Marco | o trono no estrado, no fim do tapete vermelho, visto desde a porta |
| Chefe final | **Malvar** |

## Clima e paleta

Solene, dourado, enorme e um pouco cafona, porque é o gosto do Malvar. Tudo é ouro, veludo vermelho e retratos dele mesmo. É a ala mais curta: um caminho em linha reta, com 3 salas de aquecimento e a grande luta. O jogador deve sentir que chegou ao fim desde a primeira olhada: a porta abre e o tapete vermelho corre 40 casas até o trono.

| Uso | Cor |
|---|---|
| Parede | ouro velho `#C9A45A`, argamassa `#5A4020` |
| Piso | xadrez de roxo-escuro `#3A2A4A` e ouro `#D8B860` |
| Colunas | `#F2E2B0` com faixas douradas |
| Tapete | vermelho `#A8243A`, franja `#F2C14E` |
| Estandartes | vermelho `#A8243A` com o sol dourado (o emblema que Malvar roubou do rei) |
| Vitrais | azul-noite `#1E2F5A` com estrelas `#FFF0A0` |
| Luz | quente `.66`, braseiros e lustres fortes, névoa `#24141C` em `.045` |

## Como o jogador anda

A Porta Dourada (dos Salões Reais) abre na **Antecâmara dos Espelhos**, segue pela **Galeria do Malvar** e chega ao **Portão do Trono**, onde há 5 pedestais. Os 5 fragmentos se encaixam sozinhos, numa cena curta, e o portão abre. Na **Sala do Trono**, o tapete vermelho leva ao estrado. Malvar está sentado, de pernas cruzadas, se admirando num espelho de mão.

## Esboço

```
            ##########[ ESTRADO 2222/4444 · TRONO ]##########
            #  E                braseiro  braseiro       E  #
            #  sacada 4444                      sacada 4444 #
            #  C       rrrrrrrrrrrr  tapete      C          #
            #  B       rrrrrrrrrrrr              B          #
            #  C       rrrrrrrrrrrr              C          #
            #  P       SALA DO TRONO (28×40)     P          #
            #  C       lustres ×3                C          #
            #  E                                         E  #
            ##################[ PORTÃO · 5 pedestais ]#######
                         # GALERIA DO MALVAR (8×14) #
                         # retratos dele, só dele   #
                         ############D###############
                         # ANTECÂMARA DOS ESPELHOS  #
                         # santuário                #
                         ######[X ← ala 5]###########
```

## Salas

| Sala | Tamanho | Piso · parede · teto | Luz | Decoração | Jogo |
|---|---|---|---|---|---|
| **A · Antecâmara dos Espelhos** | 14×10 | xadrez · ouro · abobada:4 | quente `.8` | `E` espelhos nas 4 paredes, `candelabro` ×4, `vaso` com flores secas, tapete vermelho do começo | **Santuário** (o último). A estátua do rei, congelada apontando para a frente. Pergaminho 6: o bilhete do Malvar ("Não toquem em nada. Principalmente em mim."). |
| **B · Galeria do Malvar** | 8×14 | tábua escura, tapete vermelho em todo o chão · ouro · abobada:5 | quente `.7`, `candelabro` | `P` quadros em todas as paredes, **todos de Malvar** (`quadros=malvar`): Malvar a cavalo, Malvar com um leão, Malvar mais alto que a torre. Um `estatua-rei` com a cabeça trocada pela dele. `armadura-decor` douradas | 4 Armaduras Vivas douradas e 2 sombras. Os 2 últimos baús raros. |
| **C · Portão do Trono** | 12×6 | mosaico · ouro · abobada:6 | quente `.6` | portão `K` enorme de 4 casas, 5 `pedestal` em arco na frente (um para cada fragmento, com a cor da ala de onde veio), `B` estandartes | Portão `K` com `chave=frag1+frag2+frag3+frag4+frag5`. Sem monstros: é o respiro antes da luta. |
| **D · Sala do Trono (arena)** | 28×40 | xadrez roxo e ouro, `r` tapete vermelho de 4 casas do portão ao estrado · ouro · abobada:6 | quente `.66`, 3 `lustre` e 2 `braseiro` | estrado de 2 níveis (`2222` e `4444`) com o `trono` dourado e veludo vermelho, `braseiro` dos dois lados, 2 fileiras de `C` colunas, `B` estandartes vermelhos e `P` retratos de Malvar entre as colunas, `V` vitrais noturnos altos, **4 `E` espelhos grandes** nos cantos, 2 sacadas `4` laterais com escadas `1 2 3 4`, `armadura-decor` dourada ao lado de cada coluna | **Malvar**. 2 baús de enfeite no estrado (abrem no final). |

## Monstros

Só os da Galeria (4 Armaduras Vivas douradas e 2 Sombras, nível 20) e os que Malvar chama na luta. Todo o resto do peso fica na luta final.

## Malvar, a luta final

Malvar é o conselheiro vaidoso: coroa roubada pequena demais, bigode enrolado, manto roxo, cetro com uma pedra verde. Ele é ridículo, mas a luta é difícil, e se ganha com o grupo. A vida dele aumenta com o número de heróis na sala (`vida = base × (0,6 + 0,4 × heróis)`).

**Início.** Ao chegar à metade do tapete, as portas fecham. Malvar fala: "Ah, visitas. Ninguém avisou que vinham. Eu teria me penteado." Ele se levanta.

| Fase | Vida | Onde ele fica | Ataques (sempre com aviso) | Como vencer |
|---|---|---|---|---|
| **1 · O Rei de Mentira** | 100–66% | no estrado, perto do trono | **Orbes vaidosos:** 5 orbes roxos lentos em leque. **Chamar a guarda:** 2 Armaduras Vivas douradas descem das sacadas. **Pose:** a cada 20 s, para e se admira no espelho de mão por 3 s. | Bater durante a Pose. O Guardião (classe) segura a guarda com Provocar. |
| **2 · Os Espelhos** | 66–33% | some do estrado e aparece **refletido nos 4 espelhos** dos cantos | Cada espelho mostra um Malvar, e só o verdadeiro tem sombra no chão. Os falsos atiram raios retos. O tapete vermelho se ondula, e uma onda corre do trono até a porta: é preciso desviar de lado. | **Quebrar os espelhos** (cada um aguenta alguns golpes). Ao quebrar o do Malvar verdadeiro, ele cai de volta no tapete, tonto, por 5 s. Com os 4 quebrados, a fase acaba. |
| **3 · Sem Plateia** | 33–0% | voa baixo pela sala inteira | O salão escurece e só os **5 pedestais** brilham (a luz dos fragmentos). Ele lança uma chuva de coroas que caem com sombra no chão e faz investidas de capa em linha reta. Fica mais rápido abaixo de 10%. | Ficar perto da luz dos pedestais: dentro dela, os heróis tiram mais dano e ele fica visível. Gritando "Minha coroa!", ele tenta recuperar a coroa caída no chão, e aí fica parado de costas. |

**Final.** Malvar encolhe até ficar do tamanho de um rato, ainda de bigode, grita "Isso não fica assim!" e foge por um buraquinho no estrado. A Pedra da Aurora se monta no alto do trono, a cúpula se abre e a luz da manhã entra. O castelo inteiro acende (todas as alas ficam no estado "liberada") e o rei volta a ser gente: "Bem... alguém aí sabe fazer sopa?"

- Créditos com os nomes dos heróis e o tempo da campanha, gravado no placar da taverna.
- Recompensa: a **Chave das Catacumbas** e o Modo Pesadelo.
- Os 2 baús do estrado abrem, com um item dourado da classe de cada herói.

## Regras para a arena

- 28×40 casas, com espaço para 4 heróis e projéteis lentos. Nada de colunas no centro: elas ficam em 2 fileiras laterais, deixando um corredor livre de 12 casas em volta do tapete.
- Os 4 espelhos são objetos com vida (`decor espelho-grande vida=...`), não casas `E`, para poderem quebrar.
- As sacadas laterais têm escada, para o Arqueiro e o Mago poderem atirar do alto. As Armaduras da fase 1 descem por elas.
- Os pedestais da fase 3 ficam em arco na frente do estrado, e cada um ilumina um raio de 3 casas.
