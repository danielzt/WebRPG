# Ala 5 · Salões Reais

![Referência](../referencias/ala5-saloes-reais.png)

| | |
|---|---|
| Arquivo | `src/mundo/ala5.txt` |
| Tamanho | 76×64 |
| Céu | teto alto, com entardecer laranja e roxo em todas as janelas. O Jardim de Inverno é de vidro. |
| Nível | 15–19 |
| Cor dos monstros | ametista `#8C6F9A` |
| Marco | o lustre gigante do Salão de Baile, visto das sacadas e da galeria |
| Guardião | Cavaleiro de Ônix, no Salão de Baile · **fragmento 5** |

## Clima e paleta

Luxo congelado no meio de uma festa: mármore, espelhos, lustres, tapetes roxos, quadros por toda parte. A luz do entardecer entra pelas janelas e pinta o chão de laranja. A armadilha é elegante: **muitas armaduras de enfeite são Armaduras Vivas**. O jogador aprende a desconfiar delas e a ver o brilho roxo nos olhos antes de passar.

| Uso | Cor |
|---|---|
| Parede | mármore lilás `#9C88B0`, argamassa `#4A3A5A` |
| Piso | xadrez de mármore `#E8DFF0` e `#8C6F9A` |
| Colunas | `#EDE4F2` com capitel dourado |
| Tapetes | púrpura `#7E3A8E`, franja `#E8B84A` |
| Dourado | `#E8B84A` em molduras, lustres e corrimãos |
| Céu nas janelas | entardecer `#F2A078` → `#5B3F98` |
| Luz | quente `.72`, lustres fortes, névoa `#2A2036` em `.05` |

## Como o jogador anda

Entra pelo **Grande Vestíbulo**, com a escadaria dupla. O andar de cima (altura `4`) tem as **sacadas** e a **Galeria dos Reis**. O andar de baixo tem a **Capela**, os **Quartos Reais** e o **Jardim de Inverno**. O Salão de Baile fica no centro, com as portas trancadas por **3 fitas de seda** (uma rosa, uma dourada e uma azul) que estão com 3 Armaduras Vivas "chefinhas", uma em cada região. Com as 3 fitas, as portas do baile abrem, e começa a valsa com o Cavaleiro de Ônix.

## Esboço

```
 ######################[X → ala 6, Porta Dourada]#############
 # QUARTOS REAIS     # SALÃO DE BAILE (arena 24×20)  # JARDIM #
 # camas c/ dossel   # xadrez, lustre gigante,       # DE     #
 # guarda-roupa S    # palco dos músicos 4444        # INVERNO#
 #####D###############K#####################K######## (vidro)#
 # CAPELA (vitrais)  #   GALERIA DOS REIS (altura 4) # estufa #
 # santuário 2       #   quadros ║ armaduras ║ sacada#        #
 #####D###########################4###################D#######
 #        GRANDE VESTÍBULO · escadaria dupla 1234 4321        #
 #        espelhos, lustre, tapete      [X ← ala 4, elevador]   #
 ##############################################################
```

## Salas

| Sala | Tamanho | Piso · parede · teto | Luz | Decoração | Jogo |
|---|---|---|---|---|---|
| **A · Grande Vestíbulo** | 28×12 | xadrez, `r` tapete púrpura na escada · mármore · abobada:5 | quente `.8` | escadaria dupla `1 2 3 4` subindo pelos dois lados, `E` espelhos grandes, `lustre` grande, `C` colunas, `estatua-rei`, `vaso-flor` com flores roxas, a estátua de uma dama tropeçando no vestido | **Santuário 1** num nicho com `V` vitral. Armaduras Vivas paradas como enfeite (2). |
| **B · Galeria dos Reis** | 30×6, altura `4` | tábua escura · mármore · abobada:5 | quente `.7`, `candelabro` | corredor longo com `P` **quadros** dos reis dos dois lados (`quadros=nobre`), `armadura-decor` entre eles (metade são Armaduras Vivas), tapete púrpura comprido, sacadas `W` com vista para o Baile | Armaduras Vivas e sombras. **Fita rosa**. 2 baús. Retratos de Malvar pintados por cima dos reis (2 ou 3). |
| **C · Capela** | 12×14 | lajota · pedra clara · abobada:6 | colorida `.75` dos `V` | `V` vitrais altos nas duas paredes, `banco` em fileiras, órgão (`piano` grande), `vela` ×12, `lustre`, tapete até o altar | **Santuário 2**. Pergaminho 5: o rei escreve sobre o conselheiro. |
| **D · Quartos Reais** | 18×12 | tábua · reboco lilás · vigas:3 | quente `.6`, `lampiao` | `cama` com dossel ×2, `armario`, penteadeira com `E` espelho, `bau-decor`, tapetes redondos, `P` paisagens | Sombras. **Fita dourada** num guarda-roupa. Passagem `S` atrás do guarda-roupa → **baú segredo** (a coroa velha do rei, item dourado). |
| **E · Jardim de Inverno** | 14×20 | grama e `,` pedra · vidro (`W` em todas as paredes) · **céu** de entardecer | entardecer `.85` | `arvore` em vasos, `arbusto`, `flores` de todas as cores, `fonte` pequena, `banco`, `H` cerca baixa em canteiros, borboletas (`decor` pequeno animado) | Gosmas ametista e livros voadores que fugiram da biblioteca. **Fita azul**. 2 baús. |
| **F · Salão de Baile (arena)** | 24×20 | xadrez grande · mármore com `E` espelhos · abobada:6 | quente `.75`, 3 lustres | `lustre` gigante no centro (marco), palco dos músicos `4` com `harpa`, `piano` e estantes de partitura, `C` colunas em volta, `B` estandartes púrpura, `P` quadros entre os espelhos, casais de estátuas congelados dançando nas bordas | **Cavaleiro de Ônix**. Portas `K` pedem as 3 fitas. |

## Monstros

| Tipo | Quantos | Onde |
|---|---|---|
| Armadura Viva (nv 16–18) | 12, metade disfarçada de enfeite | vestíbulo, galeria, baile |
| Sombra (nv 15–17) | 10 | galeria, quartos |
| Gosma ametista (nv 15–16) | 8 | jardim |
| Livro Voador (nv 16–17) | 6 | jardim, galeria |
| Goblin mordomo (nv 17–19) | 6 | quartos, vestíbulo |
| **Total** | ~42 | |

## Baús, chaves e segredos

- **9 baús:** vestíbulo, galeria (2), capela, quartos (1 e o segredo), jardim (2) e um atrás de um `E` espelho no vestíbulo (segredo: o espelho não reflete o herói).
- **3 fitas** (`chave fita-rosa/fita-dourada/fita-azul`), cada uma com uma Armadura Viva chefe (`leva=`).
- **Segredos:**
  - atrás do guarda-roupa dos quartos
  - o espelho que não reflete, no vestíbulo

## Guardião · Cavaleiro de Ônix

Uma armadura preta e polida, com pluma roxa, que só luta dançando e se ofende se pisarem no pé dele.

1. **Fase 1:** só anda pelas casas escuras do xadrez, em passos de valsa (1, 2, 3, avança). Golpeia em cruz nas casas vizinhas, com aviso de brilho nas casas atingidas.
2. **Fase 2 (60%):** a música acelera, ele passa a andar em diagonal e arremessa a espada, que gira e volta.
3. **Fase 3 (25%):** chama 2 Armaduras Vivas como par de dança, e os lustres balançam (sombras se movendo no chão).
4. **Fraqueza:** quando erra uma investida e bate num espelho, fica tonto e com a guarda aberta.

Ao cair, solta o **fragmento 5**. A Porta Dourada no fundo do baile mostra os 5 encaixes e se abre para a Sala do Trono. A dama tropeçando volta a ser gente: é a princesa, que vira a personagem da história final.
