# Direção de arte: estilo A, "Aventura 16-bit"

O usuário escolheu o **estilo A** entre três propostas (canvas de design: https://claude.ai/artifact/HAqiC4WgR9SSZxxx9PSLxp, páginas "3 estilos pixelados" e "Cenários no estilo A"). O jogo tem que ficar **igual às imagens de `docs/referencias/`**: são a meta visual, não uma inspiração solta.

| Imagem | Mostra |
|---|---|
| `estilo-a-salao.png` | O estilo base: salão de tijolo com estandartes, portal, colunas, tochas, piso de lajota e monstros |
| `ala0-vila.png` | Vila: céu, casas de enxaimel, muralha com ameias, moradores |
| `ala1-patio.png` | Céu aberto: muralha, cerca viva baixa, caminho de pedra, árvores, flores |
| `ala2-adega.png` | Escuro e quente: tábuas, vigas, barris, velas |
| `ala3-biblioteca.png` | Claro: estantes, mármore xadrez, janelas, livros voadores |
| `ala4-subterraneo.png` e `ala4-tunel-frio.png` | Labirinto escuro: corredor estreito, uma tocha, névoa fechada |
| `ala5-saloes-reais.png` | Elegante: quadros, tapete com franja, lustre, armaduras |
| `ala6-trono.png` | Final: tapete vermelho até o trono, Malvar, braseiros, lustre |

`cena-referencia.dc.html` é o código que gerou essas imagens (um raycaster em canvas 2D). **Não é o motor do jogo**, que usa three.js (veja `plano.md`), mas é a fonte de verdade de:
- texturas procedurais de 32×32: tijolo com musgo, lajota, pedra irregular, tábua, mármore, grama, estante, enxaimel, janela, portal, estandarte, quadros
- sprites em texto com paleta por letra (goblin, gosma, mago, baú, tocha, vela, morcego, rato, barril, livro, flores, árvore, trono, Malvar, armadura, lustre, mercador, braseiro) e a espada e o cajado na mão
- a forma de iluminar: luz de fundo mais luzes pontuais quentes, névoa exponencial e vinheta

Copie as funções de textura e sprite para `public/js/arte.js` e use-as como `THREE.CanvasTexture` com `NearestFilter`. Para gerar de novo as imagens: `node docs/referencias/renderizar.cjs docs/referencias/cena-referencia.dc.html`.

`painel-referencia.dc.html` é o painel (HUD) do estilo A, em HTML.

## Regras do visual

1. **Resolução baixa e ampliada.** Renderizar com cerca de 150 linhas de altura (a largura segue a proporção da tela; `?h=` muda para testar) e ampliar com `image-rendering: pixelated`. A espada na mão é desenhada em pixels de cerca de 1/32 da altura sobre a cena.
2. **Tudo é textura de 32×32 com `NearestFilter` de perto.** De longe, paredes, pisos e céu usam mipmap com `NearestMipmapLinearFilter` (pixel duro dentro de cada nível): sem isso o piso distante "ferve" ao andar, porque cada pixel da tela pega um ponto diferente da textura a cada quadro. Sprites ficam sem mipmap, para o contorno não sumir. Pelo mesmo motivo, as texturas têm manchas grandes (tufos, pedras) e pouco ruído pixel a pixel: ruído puro vira uma cor chapada de longe.
3. **Contorno escuro nos sprites** (`#2A1A14`), de 1 pixel, que é o que dá o ar de 16-bit.
4. **Luz pintada, não calculada.** Luz de fundo por sala, mais as tochas, velas e braseiros somados por vértice ou numa textura de luz da ala. Luzes reais do three.js só nos efeitos (bola de fogo, raio).
5. **Névoa sempre**, na cor da sala. É ela que faz o corredor escuro "sumir" e o pátio parecer grande.
6. **Cores quentes e saturadas.** Nada de cinza puro: a pedra do labirinto é cinza-arroxeada e a do subterrâneo é terracota.
7. **Monstros fofos.** Olhos grandes, formas redondas, nada de dentes afiados nem sangue. Derrotado, o monstro vira uma nuvem de fumaça.
8. **Fontes:** Pixelify Sans nos textos do jogo. Os números de dano saltam em branco com contorno escuro.

## Paleta por ala

| Ala | Parede | Piso | Teto ou céu | Tapete e acento | Luz e névoa |
|---|---|---|---|---|---|
| 0 Vila | reboco `#EADFC4`, vigas `#6B4A30`, muralha `#A8A090` | pedra `#9A8E7A`/`#B8AA90` | céu `#4FA8E8`→`#CFEFFF` | toldos vermelho, verde e azul | neutra 1.0 · `#D6ECF7` .03 |
| 1 Pátio | muralha `#B8A88A` com musgo `#7A9A52` | grama `#5FA35A`, caminho `#D2C29C` | céu | flores `#F28CA6` `#FFE08A` | neutra 1.05 · `#CFE8F5` .025 |
| 2 Cozinhas | arenito `#B08A62`; adega `#8E5A44` | lajota `#A0563F`/`#CDA77E`; tábua `#6A5040` | vigas `#3E2A1C` | vinho `#7A2A3A` | quente .8 (adega .36) · `#140C0A` .14 |
| 3 Biblioteca | pedra clara `#E6DCC8` | mármore `#F4F0E8`/`#8FB3D6` | pedra `#DCD0BA` | ardósia `#3A4E7A` | neutra 1.0 · `#EFE4D0` .035 |
| 4 Subterrâneo | terracota `#A55D45` | pedra `#6A4A40`/`#7E5A4C` | pedra `#5A3A30` | cristal `#6FE0FF`, cogumelo `#7BD389` | quente .26 · `#120808` .22 |
| 5 Salões | mármore lilás `#9C88B0` | xadrez `#E8DFF0`/`#8C6F9A` | pedra `#5A4A6A` | púrpura `#7E3A8E`, ouro `#E8B84A` | quente .72 · `#2A2036` .05 |
| 6 Trono | ouro velho `#C9A45A` | xadrez `#3A2A4A`/`#D8B860` | pedra `#5A4028` | vermelho `#A8243A`, ouro `#F2C14E` | quente .66 · `#24141C` .045 |

## Monstros pintados na cor da ala

Os 9 desenhos de monstro (Gosma, Rato Gigante, Morcego, Goblin, Aranha, Golem, Armadura Viva, Livro Voador, Sombra) usam uma paleta com uma **cor-base** trocável. A cor da ala substitui a cor-base, e as sombras e os brilhos são derivados dela (`×0.6` e `×1.4`). Os olhos e o contorno não mudam. Exemplo na referência: a gosma verde do Pátio e a gosma roxa dos Salões (`slimeP`).

## Monstros em 2D e 3D

Decisão do usuário (2026-12-08): **todo monstro tem que existir em 2D e em 3D.**

- **3D** (`public/js/monstros3d.js`, `MODELOS`): blocos com pixel art, como os bonecos dos heróis. O modelo usa só as letras da paleta do desenho 2D de mesmo nome, e por isso a cor da ala pinta os dois. A frente olha para onde o monstro anda ou, acordado, para o herói. O jogo ajusta o modelo para a **altura do desenho 2D**, e assim o acerto, o nome em cima e a fumaça são os mesmos nos dois.
- **2D** (`public/js/arte.js`, `SPRITES`): é o **modo simples**. No menu, "Desenho: 3D detalhado / 3D / 2D" (vale também para moradores e objetos). Sem escolha no menu, o jogo mede os fps jogando e, se ficar abaixo de 40 em 6 s, desce sozinho um degrau (detalhado, 3D, 2D) e avisa. A escolha fica no aparelho (`lume.simples`) e não muda nada para os amigos.
- O combate só fala com o corpo do monstro pela interface `tingir`, `piscar`, `trocar`, `opacidade` e `mexer` (`criarCorpo` em `combate.js`). Nunca mexa direto no material.
- `tests/js/monstros3d.test.mjs` confere que todo monstro e Guardião de `tabelas.php` tem as duas versões. Para ver os modelos lado a lado: `/webrpg/previa-monstros.html` (`?parado` de frente, `?cor=%23B07CFF` numa cor de ala).
- Os Guardiões também têm as duas versões: o Rei é a gosma de coroa, a Rainha a aranha de coroa, o Cavaleiro uma armadura escura, o Grimório um livro grande, e o Cozinheiro, o Malvar (que fica de costas no "Minha coroa!") e os espelhos têm modelo próprio. Projéteis, coroas caindo, orbes e outros efeitos continuam em 2D.

## Moradores e objetos em 3D

Decisão do usuário (2026-12-09): moradores, baús e demais objetos também são 3D.

- `public/js/objetos3d.js` (`OBJETOS`): voxels, 1 por pixel do desenho 2D, com as mesmas cores. Cada objeto é uma malha só. Gente e coisas finas engrossam o desenho, as redondas giram o desenho e os móveis são caixas.
- Decoração ou morador novo ganha modelo ali, senão `tests/js/objetos3d.test.mjs` falha. Teia, poça, borboleta, tocha de parede e efeitos continuam 2D.
- Para ver todos: `/webrpg/previa-objetos.html`.

## A mão, as armas e as magias

Decisão do usuário (2026-12-09): na 1ª pessoa, a mão e a arma são 3D, com um movimento bonito para cada arma, e os feitiços do Mago têm que ser bonitos.

- `public/js/mao3d.js`: peças com contorno escuro, desenhadas por cima do mundo. Cada golpe é uma lista de quadros-chave (`ANIMA`); os tempos continuam em `golpes.js`. No modo simples continua o desenho 2D.
- `public/js/magias.js`: faíscas em quadradinhos, brilhos, raios e os projéteis do Mago com rastro e explosão (`CORES_MAGIA`, uma cor por habilidade). Valem também no modo simples.
- Para ver os golpes quadro a quadro: `/webrpg/previa-mao.html`; em movimento: `?vivo=mago` (ou `guerreiro`, `guardiao`, `arqueiro`).

## Nitidez

Decisão do usuário (2026-12-10): o menu tem "Nitidez" com **pixelado** (150 linhas), **médio** (360) e **liso** (a resolução da tela, **o padrão** desde 2026-12-12). Num aparelho lento (abaixo de 40 fps), quem não escolheu a nitidez cai para o pixelado sozinho. As texturas continuam de 32×32 nos três. Fica guardado no aparelho (`lume.nitidez`).

## 3D detalhado

Decisão do usuário (2026-12-10): o menu "Desenho" tem três jeitos: **3D detalhado**, **3D** e **2D**. O detalhado vale para os moradores, os inimigos, os Guardiões e os pets.

- `public/js/gente3d.js`: cada morador com relevo, contorno, os apetrechos dele e um gesto (a Ferreira martela, o Rei coça a cabeça). 4 desenhos por morador. Morador novo sem o detalhado não passa em `tests/js/gente3d.test.mjs`.
- `public/js/inimigos3d.js`: cada inimigo, Guardião e pet com olhos e dentes em relevo, contorno e um movimento dele, nas cores do desenho 2D (a cor da ala pinta junto). Monstro ou pet novo sem o detalhado não passa em `tests/js/inimigos3d.test.mjs`.
- `public/js/objetos-detalhados3d.js`: os móveis e objetos detalhados (tudo que a casa vende, as plaquinhas, os pedestais e os livros), uma malha por objeto, com a paleta do desenho 2D. O que não está ali usa o 3D de voxels.
- Sem escolha no menu, começa no detalhado e, abaixo de 40 fps, desce um degrau por vez.
- Os heróis são sempre os detalhados, nos três modos.
- Para ver: `/webrpg/previa-npcs.html` e `/webrpg/previa-inimigos.html` (`?vivo` em movimento).

## Os heróis em 3D

Piloto de mais detalhe (2026-12-09), só nos 4 heróis; os moradores ficam como estão até o usuário aprovar.

- `public/js/bonecos.js`: peças em relevo com contorno escuro (`pecas.js`, as mesmas armas da mão). Cada parte que se mexe é assada numa malha só: no máximo 9 desenhos por herói (`tests/js/bonecos.test.mjs`).
- Para ver: `/webrpg/previa-herois.html` (`?vivo` em movimento, `?h=150` na resolução do jogo).

## Painel (HUD), deitado

Igual ao `painel-referencia.dc.html`:
- **canto de cima à esquerda:** quadro de madeira `#4A2F1E` com borda dourada `#E8B84A` e sombra `#2A1A10`, retrato da classe, nome, classe e nível, vida em 10 blocos vermelhos e XP numa barra verde
- **centro de cima:** o objetivo num pergaminho `#F3E3BF` com borda `#8A5A34`
- **canto de cima à direita:** minimapa com moldura dourada e o nome da ala com a faixa de nível
- **embaixo à esquerda:** joystick
- **embaixo à direita:** só ATACAR redondo grande vermelho `#B5402F`, ESQUIVA e PULAR, colados no canto. O meio da metade direita fica livre para arrastar e girar a câmera (proposta B do canvas https://claude.ai/artifact/33nN87HhvJUG1SZnMwk3sg)
- **embaixo no centro:** barra de ação de madeira com as magias liberadas e a Poção com contador; no PC mostra as teclas 1-5 e R
- **USAR:** no celular, redondo à esquerda da ESQUIVA; no PC, acima da barra e só quando aceso. Discreto sempre (serve para procurar passagem secreta) e aceso perto de baú, alavanca, pessoa, santuário ou estátua, com o nome da ação numa etiqueta acima dele
- **nomes em cima das pessoas:** morador com o nome (amarelo) e a função embaixo; amigos, mercenários (com a função) e, na 3ª pessoa, o próprio herói em azul; moradores e monstros só de perto
- **embaixo do ouro:** a casa do herói na ala (`x · y`, como em `alaN.txt`)
- **no PC:** o joystick e os botões somem, e aparece uma linha discreta com as teclas

## Decoração: o que faz cada sala ter cara

A lista completa de peças está em `docs/alas/formato.md` (casas `B P t W V E L F` e os `decor`). A regra para a IA que escreve as alas: **toda sala tem luz, alguma coisa na parede e alguma coisa no chão**, e as salas grandes têm um marco que se vê de longe.

| Peça | Onde usar |
|---|---|
| Tochas `t` | Corredores e salas de pedra, a cada 4 a 6 casas. Uma tocha apagada é pista de segredo. |
| Estandartes `B` | Salões e portões, sempre em pares ou fileiras, na cor da sala. |
| Quadros `P` | Salões, galerias, quartos. O tema conta a história: paisagens no começo, retratos de Malvar cada vez mais. |
| Tapetes `r` | Do portão ao marco da sala, sob mesas e camas, nos corredores nobres. Sempre retângulos. |
| Janelas `W` e vitrais `V` | Onde existe "fora": deixam entrar o céu e manchas de luz. |
| Lustres e candelabros | Salões de teto alto (lustre) e mesas (candelabro). |
| Estátuas de moradores | Pelo menos 2 por ala, em poses engraçadas. Contam a história sem texto. |
| Plantas | Vasos nos salões claros, cogumelos no escuro, árvores e flores a céu aberto. |
