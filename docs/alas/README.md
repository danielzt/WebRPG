# As alas do castelo

O castelo tem a **Vila** (ponto de partida) e **6 alas** criadas pela IA, uma única vez, e salvas como texto em `src/mundo/alaN.txt`. Não há gerador nem sorteio: cada ala é pensada à mão (pela IA), com salas de nome próprio, decoração, segredos e uma história.

| # | Documento | Tamanho | Céu | Clima | Nível | Guardião e fragmento |
|---|---|---|---|---|---|---|
| 0 | [ala0-vila.md](ala0-vila.md) | 44×36 | dia | claro, alegre | — | sem combate |
| 1 | [ala1-patio.md](ala1-patio.md) | 72×64 | dia | aberto, colorido | 1–4 | Rei das Gosmas · fragmento 1 |
| 2 | [ala2-cozinhas.md](ala2-cozinhas.md) | 64×56 | teto | quente; escuro nas adegas | 4–7 | Cozinheiro de Pedra · fragmento 2 |
| 3 | [ala3-biblioteca.md](ala3-biblioteca.md) | 60×64 | teto; noite no alto da torre | claro, frio, silencioso | 7–11 | Grimório Vivo · fragmento 3 |
| 4 | [ala4-subterraneo.md](ala4-subterraneo.md) | 84×80 | teto baixo | escuro, labirinto | 11–15 | Rainha Aranha · fragmento 4 |
| 5 | [ala5-saloes.md](ala5-saloes.md) | 76×64 | teto alto; entardecer nas janelas | elegante, lustres | 15–19 | Cavaleiro de Ônix · fragmento 5 |
| 6 | [ala6-trono.md](ala6-trono.md) | 48×64 | teto altíssimo; noite nos vitrais | dourado, solene | 20 | **Malvar** |

O formato do arquivo está em [formato.md](formato.md). A direção de arte, as paletas e o catálogo de decoração estão em [../visual.md](../visual.md). As imagens de referência estão em [../referencias/](../referencias/).

## Como cada ala é feita

1. Ler o documento da ala, o `formato.md` e o `visual.md`.
2. Desenhar primeiro a **planta em blocos** (as salas como retângulos e os corredores), conferindo o esboço do documento. Depois preencher a grade casa a casa.
3. Pôr a decoração **sala por sala**, seguindo a lista do documento. Toda sala precisa de pelo menos: uma fonte de luz, uma coisa na parede (quadro, estandarte, tocha, janela, estante) e uma coisa no chão (tapete, móvel, planta, barril).
4. Pôr os objetos de jogo: chegada, santuários, chaves e portas, baús, monstros e o Guardião.
5. Rodar `php tests/run.php` (o teste das alas) e abrir `localhost:8090/webrpg/ferramentas/planta.php?ala=N` para olhar a planta de cima.
6. Andar pela ala no jogo, do começo ao Guardião, e ajustar.

## Ideias que valem para todas as alas

- **Moradores petrificados.** Malvar transformou os moradores em estátuas, sempre em poses engraçadas: o cozinheiro provando a sopa, o guarda bocejando, a dama tropeçando no vestido. Elas estão em todas as alas, contam a história sem texto e, quando o Guardião cai, algumas voltam a ser gente (`estatua ... vira=`) e viram vendedores ou dão falas.
- **A ala muda quando é liberada.** A luz de fundo sobe, a névoa clareia e algumas tochas apagadas acendem sozinhas. É o "devolver a luz" da história, e o jogador vê o resultado.
- **Retratos de Malvar.** A vaidade dele aparece aos poucos: um retrato pequeno no Pátio, mais alguns nas Cozinhas, e até os Salões Reais estão tomados. Na Sala do Trono são todos dele.
- **Um marco visível de longe.** Cada ala tem uma coisa grande que orienta o jogador: a fonte do jardim, a lareira do banquete, a torre, o poço de cristal, o lustre do baile, o trono.
- **Ritmo.** Alternar salas grandes (luta em grupo) com corredores (monstros um a um) e salas pequenas de respiro (baú, morador, pergaminho).
- **Segredos.** De 2 a 4 passagens `S` por ala, com o baú `segredo` atrás. A pista sempre está à vista: uma tocha apagada, um quadro torto, uma estante com um livro saindo.
