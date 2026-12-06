# Ala 3 · Biblioteca e Torre

![Referência](../referencias/ala3-biblioteca.png)

| | |
|---|---|
| Arquivo | `src/mundo/ala3.txt` |
| Tamanho | 60×64 |
| Céu | teto alto. O topo da torre é a céu aberto, à noite, com estrelas. |
| Nível | 7–11 |
| Cor dos monstros | ardósia `#6B7F9E` |
| Marco | a torre em espiral, vista pelas janelas de toda a ala |
| Guardião | Grimório Vivo, no Observatório no topo da torre · **fragmento 3** e a **Chave de Ônix** (abre a ala 4) |

## Clima e paleta

Clara e silenciosa: mármore, estantes coloridas, luz fria de janela e manchas de sol no chão. É o oposto das adegas. Os perigos voam: livros e sombras. Os corredores entre as estantes formam um labirinto **claro**, onde se vê longe, mas é fácil se perder.

| Uso | Cor |
|---|---|
| Parede | pedra clara `#E6DCC8`, argamassa `#B8A88C` |
| Piso | mármore `#F4F0E8` e azul `#8FB3D6` |
| Estantes | madeira `#7A5434`, lombadas variadas |
| Tapetes | azul-ardósia `#3A4E7A`, franja `#E8B84A` |
| Detalhes | ardósia `#6B7F9E`, latão `#C9962E` |
| Luz | fria e neutra, `1.0` nos salões, `.6` na torre, névoa `#EFE4D0` em `.035` |

## Como o jogador anda

Entra pelo **Átrio** e chega aos **Salões de Estantes**, dois salões grandes ligados por corredores de estantes. A porta da torre está fechada por uma **fechadura de 3 selos**: cada selo é um livro brilhante escondido numa sala (Sala de Leitura, Mezanino e Arquivo Proibido). Com os 3 selos, a porta abre e a **rampa em espiral** sobe a torre (alturas de `1` a `8`, dando voltas) até o Observatório, onde está o Grimório Vivo.

## Esboço

```
 ####################################[X → ala 4 (descendo)]##
 # SALÃO DE ESTANTES NORTE       #  TORRE (12×12)            #
 # L L L L L  corredores         #   rampa 1→8 em espiral    #
 # L L L L L                     #   ┌──────────┐            #
 #####D########D##################   │ coluna   │ topo:      #
 # SALA DE LEITURA  #  MEZANINO  K   │ central  │ OBSERVATÓRIO
 # mesas, atris     #  4444 sacada   └──────────┘  (céu)     #
 #####D#############D#############################D##########
 # SALÃO DE ESTANTES SUL          # ARQUIVO PROIBIDO (S)     #
 # L L L L L   globo grande       # grades G, livros presos  #
 ######D#####################################################
 # ÁTRIO · estátuas de sábios · santuário 1   [X ← ala 2]    #
```

## Salas

| Sala | Tamanho | Piso · parede · teto | Luz | Decoração | Jogo |
|---|---|---|---|---|---|
| **A · Átrio** | 14×8 | mármore · pedra clara · abobada:4 | neutra `.95` | 4 `estatua-rei` de sábios com livros, `V` vitral azul, `vaso` grandes, tapete ardósia até a porta | **Santuário 1**. O bibliotecário petrificado carimbando um livro. |
| **B · Salão de Estantes Sul** | 22×14 | mármore · pedra clara · abobada:5 | neutra `1.0`, raios de sol (`luz`) das janelas | fileiras de `L` de 4 casas com corredores de 1, `globo` gigante no centro, `atril`, `pilha-livros`, `escada` de biblioteca (sprite), `W` janelas altas | Livros voadores em bando e morcegos. 2 baús. |
| **C · Salão de Estantes Norte** | 22×14 | igual ao B, tapete em cruz | neutra `1.0` | `L` em estrela partindo do centro, um `lustre` grande, `P` retratos de sábios (`quadros=retrato`) | Sombras (somem e aparecem). 1 baú. |
| **D · Sala de Leitura** | 12×10 | tábua · madeira · vigas:3 | quente `.8`, `lampiao` em cada mesa | `mesa` com `cadeira` em fileiras, `vela`, `pilha-livros`, `F` lareira pequena, `P` quadro de `mapa` do castelo | **Selo 1** numa mesa. Golem de papel (golem com `cor=#F3E3BF`). |
| **E · Mezanino** | 14×6, altura `4` | tábua · madeira · balaustrada automática · abobada:5 | neutra `.9` | `L` baixas, `atril`, `globo` pequeno, vista para o Salão Norte | Sobe-se por uma escada `1 2 3 4` dentro do Salão Norte. **Selo 2**. Arqueiros adoram. Baú comum. |
| **F · Arquivo Proibido** | 10×10, atrás de `S` | pedra · ardósia `#6B7F9E` · pedra:2,5 | fria `.35` | `G` grades em volta de estantes acorrentadas, `teia`, `vela` azul, `pilha-livros` caída | A pista é uma estante com um livro saindo, no Salão Sul. **Selo 3** e o **baú segredo**. Livros voadores fortes. |
| **G · Torre** | 12×12 | pedra · pedra clara · teto aberto por dentro | fria `.6`, tochas `t` a cada volta | rampa de 2 casas de largura subindo `1`→`8` em volta de uma coluna central `C` 4×4; `W` janelas a cada lado, mostrando o castelo; `B` estandartes azuis pendurados no vão | Morcegos e livros vindo de cima. **Santuário 2** num patamar na metade (altura `4`). |
| **H · Observatório (arena)** | 12×12, altura `8` | mosaico de estrelas · pedra clara baixa `T` · **céu noturno** | noite, `luz` fria `.55` | `globo` celeste enorme, telescópio (`decor` especial), `atril` com o grimório, `cristal` nas ameias | **Grimório Vivo**. |

## Monstros

| Tipo | Quantos | Onde |
|---|---|---|
| Livro Voador (nv 7–9) | 14, em bandos de 3 a 4 | salões, arquivo |
| Morcego (nv 7–8) | 6 | torre, salão sul |
| Sombra (nv 9–11) | 7 | salão norte, arquivo |
| Golem de papel (nv 9–10) | 3 | sala de leitura, mezanino |
| **Total** | ~30 | |

## Baús, chaves e segredos

- **9 baús:** átrio, salão sul (2), salão norte, sala de leitura, mezanino, torre, arquivo (segredo) e uma passagem atrás de um quadro torto na sala de leitura (segredo).
- **3 selos:** livros brilhantes (`chave selo1/2/3`). A porta da torre `K` pede os 3 (`chave=selo1+selo2+selo3`).
- **Segredos:**
  - a estante com o livro saindo, que leva ao Arquivo Proibido
  - o quadro torto da sala de leitura, com um baú

## Guardião · Grimório Vivo

Um livro gigante de capa roxa, com dentinhos de papel, que fala em rimas ruins.

1. **Fase 1:** voa em círculo, atira letras (projéteis em fila, que dá para desviar de lado) e arranca páginas que viram livros voadores pequenos.
2. **Fase 2 (60%):** pousa no atril e lê um feitiço. As runas no chão do observatório acendem em ondas, e é preciso ficar nas runas apagadas. Enquanto lê, fica parado e aberto, o momento de bater.
3. **Fase 3 (25%):** fecha a capa com força (onda de choque com aviso) e voa mais rápido.
4. **Fraqueza:** fogo. A Bola de Fogo do Mago dá dano em dobro, e os 4 braseiros do observatório acendem as flechas do Arqueiro que passam por eles.

Ao cair, solta o **fragmento 3** e a **Chave de Ônix**. O bibliotecário volta a ser gente e passa a vender pergaminhos de magia.
