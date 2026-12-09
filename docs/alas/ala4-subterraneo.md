# Ala 4 · Subterrâneo

![Referência](../referencias/ala4-subterraneo.png)

Outra referência: [ala4-tunel-frio.png](../referencias/ala4-tunel-frio.png), para os túneis de pedra fria perto do canal.

| | |
|---|---|
| Arquivo | `src/mundo/ala4.txt` |
| Tamanho | 84×80, a maior ala |
| Céu | nenhum. Teto baixo nos túneis e alto nas cavernas. |
| Nível | 11–14 (monstros um nível abaixo desde 2026-12-08: morriam demais) |
| Cor dos monstros | terracota `#A55D45` |
| Marco | o Poço de Cristal, uma caverna com cristais azuis enormes que se veem brilhando de longe, pelos túneis |
| Guardião | Rainha Aranha, na Toca · **fragmento 4** e a **Chave Real** (abre a ala 5) |

## Clima e paleta

É a ala-labirinto, o "Doom" do castelo: túneis estreitos, curvas, becos, pouca luz e o barulho de água. Escura, mas **nunca preta**. Cada trecho tem uma fonte de cor própria para o jogador se orientar:
- tochas laranja nos túneis
- cristais azuis no poço
- cogumelos verdes nas grutas
- o brilho roxo da toca

| Uso | Cor |
|---|---|
| Tijolo | terracota `#A55D45`, argamassa `#3A1E16` |
| Piso | pedra `#6A4A40` e `#7E5A4C` |
| Caverna | rocha `#5A4A44`, musgo `#6A5A3A` |
| Água | `#2F5F78` com brilho `#6FBCEB` |
| Cristais | `#6FE0FF` e `#A8D8F8` |
| Cogumelos | `#7BD389` e `#B5F0A0` |
| Luz | quente `.26` nos túneis, névoa `#120808` em `.22` (a mais fechada do jogo) |

## Como o jogador anda

Desce da Biblioteca por uma escadaria longa (`8`→`1`) e chega às **Celas**. Dali o Subterrâneo se divide em três regiões em volta do Poço de Cristal:
- **oeste:** o Labirinto de Túneis
- **leste:** as Grutas de Cogumelos e o Canal, cruzado por pontes
- **sul:** as Minas Velhas, com trilhos e carrinhos

Cada região tem uma **alavanca**, e as três juntas baixam a grade da Toca da Rainha, ao norte do poço. A **Luz do Caminho** do Mago é muito útil aqui, e a ala deixa isso claro com um pergaminho logo no começo.

## Esboço

```
 ################[TOCA DA RAINHA (arena) 18×16]##############
 #  túneis    G G G grade (3 alavancas)          grutas     #
 #  ┌┐┌─┐┌┐                                      cogumelos  #
 #  ││└┐│││   ~~~~~~~~ POÇO DE CRISTAL ~~~~~~~~~  ~~canal~~  #
 #  │└─┘└┘│   cristais    (marco, 16×14)          pontes     #
 #  LABIRINTO  alavanca 1                        alavanca 2 #
 #  DE TÚNEIS       MINAS VELHAS · trilhos · alavanca 3     #
 #  (32×30)         carrinhos                               #
 #  CELAS · grades G · santuário 1     [X ← ala 3, escada]  #
 #################[X → ala 5, elevador do poço]###############
```

## Salas

| Sala | Tamanho | Piso · parede · teto | Luz | Decoração | Jogo |
|---|---|---|---|---|---|
| **A · Escadaria** | 4×14 | pedra · terracota · pedra:2,5 | quente `.4` | degraus `8`→`1`, `t` tocha a cada 4 casas, `teia` | Morcegos descendo. |
| **B · Celas** | 18×12 | pedra · terracota · pedra:2 | quente `.35` | corredor com celas `G` dos dois lados, dentro delas `feno`, `jarro`, um morador petrificado olhando pela grade, `chave` pendurada fora de alcance (enfeite) | **Santuário 1** na sala do carcereiro (`mesa`, `lampiao`, `cama`). Pergaminho 4. |
| **C · Labirinto de Túneis** | 32×30 | pedra · terracota · pedra:1,5 (teto baixo) | quente `.26`, tochas espaçadas, algumas **apagadas** | corredores de 1 casa, becos, `caixa` quebrada, `ossos-de-peixe`, `teia`, `poca` | Ratos e aranhas em emboscada nas curvas. **Alavanca 1** no centro. 3 baús nos becos. |
| **D · Poço de Cristal** | 16×14 | rocha · caverna · abobada:5 | fria `.5`, `cristal` grandes (luz azul) | o poço `~` largo no centro com a borda `o`, `cristal` gigantes, uma ponte estreita de pedra atravessando, `cogumelos` | Marco da ala. Sombras rondam a borda. Baú raro numa ilha de pedra (chega-se pela ponte). |
| **E · Grutas de Cogumelos** | 20×16 | terra · caverna · abobada:3 | verde `.4`, `cogumelo` luminosos | `cogumelos` gigantes (sprites altos), `poca`, `pedras`, `teia` | Gosmas terracota e aranhas. **Santuário 2** numa gruta pequena com cogumelos azuis. |
| **F · Canal** | 22×10 | pedra · tijolo frio `#7A7484` · abobada:2,5 | fria `.35` | canal `~` com 3 pontes de tábua, `barril` boiando (sprite), `G` grades nas saídas de água | **Alavanca 2** do outro lado da última ponte. Morcegos sobre a água. |
| **G · Minas Velhas** | 24×14 | terra · caverna com escoras de madeira · vigas:2 | quente `.3`, `lampiao` pendurados | trilhos (`piso2` com trilhos), `carrinho` cheio de pedras, `caixa`, `barril`, picaretas (`espada-parede` trocada) | Golems de pedra. **Alavanca 3** num carrinho no fim do trilho. 2 baús. Segredo: um trilho que entra na parede. |
| **H · Toca da Rainha (arena)** | 18×16 | rocha com teias · caverna · abobada:4 | roxa `.45`, `cristal` roxo | `teia` grandes nas paredes e no teto (sprites altos), `ovos-aranha` (bolinhas brilhantes, fofos), um trono de teia | **Rainha Aranha**. |

## Monstros

| Tipo | Quantos | Onde |
|---|---|---|
| Rato Gigante (nv 11) | 12 | túneis, celas |
| Aranha (nv 11–13) | 14 | túneis, grutas, toca |
| Morcego (nv 11–12) | 8 | escadaria, canal |
| Gosma terracota (nv 11) | 6 | grutas |
| Sombra (nv 12–13) | 6 | poço de cristal |
| Golem de pedra (nv 13–14) | 3 | minas |
| **Total** | ~49 | |

As aranhas são redondinhas, com olhos grandes e brilhantes, e nunca peludas nem realistas. Quando morrem, viram fumaça como todos os monstros.

## Baús, chaves e segredos

- **10 baús:** túneis (3), poço (raro), grutas, canal, minas (2) e 2 segredos.
- **3 alavancas** baixam a grade `G` da toca (`alavanca ... abre=`, com as três apontando para a mesma grade, que só abre com as três).
- **Segredos:**
  - o trilho que entra na parede das minas
  - uma tocha apagada no labirinto: acendê-la (Usar) abre a parede ao lado

## Guardião · Rainha Aranha

Uma aranha grande e elegante, de tiara e oito olhos de cílios longos, que coleciona coisas brilhantes.

1. **Fase 1:** anda pelas paredes e pelo teto da toca (é sprite, desenhado na altura) e cospe teias que prendem o herói por 1 s. O aviso é ela parar e inflar.
2. **Fase 2 (50%):** desce para o chão e chama 4 aranhas pequenas. Os ovos racham.
3. **Fraqueza:** luz. A Luz do Caminho do Mago e as tochas acesas na arena a deixam tonta. Há 4 tochas apagadas na toca que os heróis podem acender (Usar).

Ao cair, solta o **fragmento 4** e a **Chave Real**. O carcereiro volta a ser gente e vende armaduras pesadas.
