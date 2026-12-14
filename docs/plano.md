# WebRPG: RPG de ação cooperativo num castelo em 3D

Plano para implementar em outras sessões. O nome do jogo é **Castelo Lume** (confirmado pelo usuário em 2026-12-09; "Pedralta" foi descartado). "WebRPG" é só o nome do repositório.

**Documentos:** este plano (o todo) · [`alas/`](alas/README.md) (cada ala em detalhe e o formato do arquivo) · [`visual.md`](visual.md) (direção de arte, paletas, painel) · [`referencias/`](referencias/) (imagens-meta e o código que as gerou).

- **Repositório próprio:** `danielzt/WebRPG`, em `Z:\Dev\Repos Games\WebRPG`, separado do Family Games desde 2026-12-06. Vai ser publicado em `verticegames.com/webrpg/`. O Family Games só tem um cartão com link para `../webrpg/`, em `public/screens/hub-criar.js`.

- **Estudo visual:** canvas "WebRPG — telas do jogo", https://claude.ai/artifact/HAqiC4WgR9SSZxxx9PSLxp. A página "1ª versão" tem 7 telas de fluxo (explorando, combate, vendedor, criar herói, mapa e viagem, subiu de nível, entrar), com o visual descartado mas o conteúdo das telas valendo. As páginas "3 estilos pixelados" e "Cenários no estilo A" têm o visual escolhido.
- **Datas das decisões:** 2026-12-06, ao longo de várias conversas no mesmo dia.
- **Referência de estilo:** Wizordum, um jogo de tiro de fantasia no estilo dos anos 90, com mapas em 3D e inimigos em sprite 2D. Pegamos o **jeito de jogar e de ver**, mas não o tom: nada pesado nem diabólico, é **aventura**. Também não pegamos nada do jogo em si: nomes, monstros, mapas e arte são nossos.
- **Público:** o jogo pede a senha `zana` porque ter monstros já não é para crianças. Os monstros não são assustadores, não tem sangue e nada de conteúdo sexual. O monstro derrotado some numa nuvem de fumaça.
- Itens marcados *Sugestão, falta confirmar* são decisões minhas que o usuário ainda não aprovou.

---

## 1. Decisões tomadas

| Tema | Decisão |
|---|---|
| Estilo | **Estilo A, "Aventura 16-bit"** ([visual.md](visual.md)): pixelado, quente, colorido, com contorno escuro nos sprites. |
| Visual | **3D de verdade com three.js**, com mapas em 3D (alturas, escadas, teto alto). Moradores, baús e objetos também são 3D, com o 2D no modo simples (decisão de 2026-12-09). Premissa: tudo que for criado é feito em 2D, 3D simples e 3D detalhado. O menu "Nitidez" tem pixelado, médio e liso (padrão desde 2026-12-12). O menu "Desenho" tem 3D detalhado, 3D e 2D (2026-12-10, [visual.md](visual.md), "3D detalhado"). A mão e a arma na 1ª pessoa também são 3D, e os feitiços do Mago têm efeitos próprios ([visual.md](visual.md), "A mão, as armas e as magias"). Heróis e monstros são bonecos 3D de blocos; **todo monstro também tem a versão 2D**, usada no modo simples (menu, ou sozinho se os fps caírem abaixo de 40), decisão de 2026-12-08 ([visual.md](visual.md), "Monstros em 2D e 3D"). Imagem em baixa resolução ampliada, com visual pixelado. A biblioteca foi aprovada pelo usuário. |
| PC | Também roda **no navegador do PC, com teclado** (seção 5). O mesmo jogo e a mesma campanha: dá para jogar junto, um no celular e outro no PC. |
| Tela | No celular, o jogo roda **deitado e em tela cheia**. É um app próprio, todo deitado, inclusive as telas de entrar e criar herói. A tela 7 do primeiro estudo, em pé, foi descartada. |
| Combate | **Em tempo real**, sem turnos, sem a escolha "lutar ou fugir" e sem dado: fugir é correr. |
| Cooperativo | **Opção A:** cada celular roda o próprio combate, e o servidor guarda o mundo e soma os danos (seção 9). |
| Fases | **A IA cria a Vila e as 6 alas**, uma única vez, salvas como texto. Não há gerador nem sorteio (seção 4). |
| Partida | **Salva**, com uma campanha que continua outro dia. A sala é apagada depois de 90 dias sem uso. |
| Monstros | **Persistentes:** ficam onde estavam e com a vida que tinham. Renascem com o tempo. O nível acompanha a ala, e **a cor mostra o perigo**. |
| Morrer | Volta ao começo com metade da vida. Os itens ficam onde ele caiu. |
| Senha | `zana`. O aparelho lembra depois do primeiro acerto. |
| Classes | 4: Guerreiro, Guardião, Mago e Arqueiro. O Mago tem várias magias, e os outros têm habilidades destravadas pelo nível. |
| Atributos | Força, Vigor, Inteligência e Agilidade. |
| Economia | Vendedores (NPCs) e baús. |
| História | Tem fim. Depois dele, há conteúdo opcional (seção 13). |
| Casa e pescaria | Decisão de 2026-12-09: a **casa do grupo fica no próprio mapa da Vila** (não é uma ala nova), **uma por grupo**, mobiliada com o ouro de quem compra e mostrada a todos. A **pescaria é num lago da Vila**, ligado ao fosso (marcos 30 a 32). |
| Livros e casa à venda | Decisão de 2026-12-10: na casa, **tudo é comprado** e cada canto vazio mostra uma **plaquinha de venda**; um **Livro dos Monstros** e um **Livro dos Pets** mostram em silhueta o que falta e em 3D, girando, o que já foi descoberto (marcos 33 a 35). |
| Quintal dos pets | Decisão de 2026-12-10: o pet comprado é do herói **para sempre**; um anda com ele e os outros ficam no **quintal da casa**, onde dá para ver o que cada um faz e escolher outro (marco 36). |
| Quem anda | Decisão de 2026-12-10: o pet segue o herói **como o mercenário** (mantém distância, não fica na frente, passeia sem sair de perto); os moradores **passeiam perto do lugar deles** e param quando o herói chega. Números em `petAnda` e `moradorAnda` (`tabelas.php`). |
| Cara da Vila | Decisão de 2026-12-10: as casas são de **enxaimel com telhado**, as janelas acendem à noite, há toldos, bandeirinhas e interiores decorados. Telhado, toldo, varal, chaminé e telheiro são **cenário montado em código** (`vila3d.js`), como as paredes: iguais nos três desenhos. |
| Arena dos Desafios | Decisão de 2026-12-12: uma **arena** (ala 1000) em que um organizador da Vila leva o grupo a **ondas frenéticas de monstros já vencidos, com pelo menos um chefe em toda onda**. Libera ao vencer o Rei das Gosmas. Dificuldade fácil, média e difícil (cada uma com seu número de ondas, nível e quantidade), gerada pelo nível dos heróis. Morrer encerra e volta à Vila, mas os amigos podem ressuscitar sem tempo limite. Um cristal no canto leva de volta à Vila. Detalhes em [`alas/ala1000-arena.md`](alas/ala1000-arena.md); marco 55. |
| Um herói, um lugar | Decisão de 2026-12-10: se o mesmo herói entrar de novo (outra aba ou aparelho), a página anterior é desconectada e não salva mais nada. |

## 2. O que torna o jogo legal

| Gancho | Como aparece |
|---|---|
| **Um objetivo claro** | Recuperar os 5 fragmentos da Pedra da Aurora e enfrentar Malvar. O objetivo atual fica sempre no topo da tela. |
| **Lugares que dão vontade de explorar** | Salões com colunas e teto alto, escadarias, sacadas, alas de quartos, um labirinto de cerca viva. Portas com chave, passagens secretas, baús. |
| **Ação gostosa** | Golpes e magias com resposta forte: o número do dano saltando, o monstro piscando, a tela tremendo de leve, o som. Muitos monstros diferentes, que é onde o Wizordum foi criticado. |
| **Ficar mais forte de um jeito que se vê** | A arma nova aparece na mão, a habilidade nova entra nos botões, e a ala que antes era difícil vira fácil. |
| **Risco que vale a pena** | Monstros de cor mais forte dão mais XP e itens melhores. Morrer custa buscar o saco, mas não apaga o progresso. |
| **Jogar junto** | As classes se completam. O botão "Ajuda!" chama os amigos, e uma seta mostra o caminho até você. |
| **Sessões de 20 a 40 min** | Os santuários servem para viajar entre as alas, e cada sessão rende alguma coisa: um nível, um item, uma porta aberta, um chefe. |

## 3. História e o castelo

**O Castelo Lume.** Malvar, o conselheiro do rei, quebrou a Pedra da Aurora em 5 fragmentos para ficar com o poder dela. O castelo adormeceu: os moradores viraram estátuas e as criaturas tomaram conta. Os heróis chegam pela vila para trazer a luz de volta. O tom é de aventura com coração, sem ser sombrio nem infantil (decisão de 2026-12-10). A história completa está em `historia.md`; fases, números e marcos propostos em `historia-fases.md`.

**Objetivo:** cada ala tem um **Guardião**, o chefe que guarda um fragmento e a chave da ala seguinte. Com os 5 fragmentos, a Sala do Trono se abre para enfrentar Malvar. Uma ala liberada fica mais clara, e os moradores que voltam a ser gente viram vendedores e personagens da história.

**Como a história chega ao jogador:** falas curtas dos moradores, de 2 ou 3 linhas cada, pergaminhos achados nos baús e uma tela de capítulo ao entrar numa ala nova.

| # | Ala | Cor (paredes e monstros) | Nível | Como é | Guardião |
|---|---|---|---|---|---|
| 0 | Vila e Portão | — | — | O ponto de partida, sem monstros. Tem os vendedores e o mural. | — |
| 1 | Pátio e Jardins | musgo `#7F8C6A` | 1–4 | Pátio aberto, estábulos e um labirinto de cerca viva. | Rei das Gosmas |
| 2 | Cozinhas e Adegas | arenito `#A8835A` | 4–7 | Salão de banquete, despensas, adegas e os corredores dos criados. | Cozinheiro de Pedra |
| 3 | Biblioteca e Torre | ardósia `#6B7F9E` | 7–11 | Salões de estantes, escadarias e uma torre em espiral. | Grimório Vivo |
| 4 | Subterrâneo | terracota `#A55D45` | 11–15 | A ala-labirinto, com túneis, celas e poços. | Rainha Aranha |
| 5 | Salões Reais | ametista `#8C6F9A` | 15–19 | Salão de baile, galerias, sacadas e a capela. | Cavaleiro de Ônix |
| 6 | Sala do Trono | dourado | 20 | Um salão enorme e uma luta em três fases. | Malvar |
n**Cada ala em detalhe** (salas, decoração, monstros, segredos, Guardião): [`docs/alas/`](alas/README.md).

**Jogador fraco numa ala forte:** pode entrar, mas vê um aviso na porta, e os monstros acima do nível dele são muito mais fortes (seção 7). Na prática, ele precisa voltar às alas mais fracas antes de avançar.

**Duração estimada:** de 8 a 12 horas para terminar a história em grupo.

## 4. Como as alas são feitas

A **Vila e as 6 alas** são escritas pela IA, uma única vez, como texto em `src/mundo/alaN.txt`, e ficam no repositório. O usuário não desenha nada. Ele joga e pede ajustes ("o salão do banquete está pequeno"). Não há gerador nem sorteio: as outras opções (gerador procedural, 20 mapas sorteados) foram descartadas.

- **Cada ala tem um documento** em [`docs/alas/`](alas/README.md), com tamanho, paleta, esboço da planta, a lista de salas com a decoração de cada uma (quadros, tochas, tapetes, piso, móveis, plantas, estátuas), monstros, baús, chaves, segredos, moradores e o Guardião. A IA que escreve a ala segue o documento.
- **Tamanho livre por ala**, do que a ala pede: de 44×36 (Vila) a 84×80 (Subterrâneo).
- **Formato do arquivo:** [`docs/alas/formato.md`](alas/formato.md). Tem uma grade de caracteres (paredes, chão, portas, colunas, janelas, quadros, tochas, tapetes, alturas), salas como retângulos com piso, parede, teto, luz e cores, e a lista de objetos.
- **Teste automático** (`tests/alas.php`, regras em `formato.md` §5): tudo alcançável da chegada, chaves antes das portas, contagens, monstros longe dos santuários.
- **Planta de conferência:** `localhost:8090/webrpg/ferramentas/planta.php?ala=N` desenha a ala vista de cima, com as salas coloridas e os objetos.

## 5. Tela e controles (telas 1 e 2 do canvas)

- **three.js:** o arquivo `three.module.min.js` fica em `public/vendor/three/`, sem npm e sem build, e o service worker guarda uma cópia. A versão fica fixa no nome da pasta.
- **Imagem:** a cena é desenhada em cerca de 150 linhas de altura (a largura segue a tela; `?h=` muda para testar) e ampliada sem suavizar, para o visual pixelado. Há névoa com a distância, a luz das tochas é pintada nas paredes, e só os efeitos usam luz de verdade (bola de fogo, raio).
- **Sprites:** monstros, moradores, objetos, a arma na mão e os projéteis são desenhados em código (SVG ou pixel art em canvas) e transformados em textura ao carregar o jogo. O mesmo monstro é **pintado na cor da ala**.
- **No PC:** roda numa janela de qualquer tamanho, com a cena em 16:9 e faixas nas sobras. Não pede tela cheia nem gira nada (F11 fica a cargo do jogador). As telas de entrar, criar herói, loja e mapa funcionam com mouse e teclado.
- **Tela cheia e deitado (celular):**
  - Ao tocar em "Jogar", o jogo pede tela cheia e trava deitado (`requestFullscreen` e `screen.orientation.lock('landscape')`), o que funciona no Android.
  - No iPhone esses recursos não existem. Instalado como app, ele já abre sem a barra do navegador, e uma tela pede "Gire o celular".
  - O jogo tem o **próprio manifest**, com `"orientation": "landscape"` e o escopo em `/webrpg/`. Assim o Family Games continua travado em pé. As telas de entrar e criar herói também funcionam deitadas.
  - **Precisa ser testado nos dois sistemas na fase 1.**
- **Controles no PC (teclado):**
  - `W` `S` andar, `A` `D` andar de lado, `←` `→` (ou `Q` `E`) girar
  - `Espaço` pular, `J` atacar (segurar repete), `1` e `2` habilidades, `R` poção, `F` usar (porta, baú, conversar), `Shift` correr (segurar), `C` esquiva (o Guardião segura para o escudo), `H` pedir ajuda
  - `M` mapa, `I` mochila, `Esc` menu
  - mouse: clicar na cena prende o mouse (`pointer lock`); ele gira e olha para cima e para baixo, e o clique ataca. `Esc` solta. O teclado sozinho tem que bastar.
  - a mira assistida é a mesma do celular
  - o painel troca os botões de toque por uma linha com as teclas
  - o jogo descobre se é toque ou teclado pelo primeiro uso, e não pelo aparelho
- **Controles no celular:**
  - polegar esquerdo: joystick para andar e andar de lado
  - polegar direito: arrastar para girar
  - mira na altura automática (o ataque vai para o monstro mais perto do centro), mais uma leve ajuda na mira para o lado
  - botões à direita: **Atacar** (segurar repete), 2 habilidades, **Poção** e **Usar** (porta, baú, conversar), e **Ajuda!** quando estiver lutando
  - sem pulo no começo: os desníveis se vencem por escadas e rampas
- **Controle (gamepad), no celular ou no PC** (decisão de 2026-12-08):
  - lido pela Gamepad API dentro de `controles.js`, no mapeamento padrão (Xbox/PlayStation por Bluetooth ou USB)
  - analógico esquerdo anda, o direito gira e olha para cima e para baixo
  - `A` pular, `B` esquiva (segurar: escudo), `X` ou `RT` atacar (segurar repete), `Y` usar
  - `LB` `RB` habilidades 1 e 2, direcional `←` `↑` `→` `↓` habilidades 3 a 6, `LT` poção
  - `L3` liga a corrida até soltar o analógico, `R3` pedir ajuda, `Select` ficha, `Start` menu
  - usar o controle esconde os botões de toque, como o teclado
  - nas telas abertas (menu, ficha, loja, conversa) o direcional passa de botão em botão, `A` aperta e `B` fecha
  - com um controle ligado, o menu de pausa mostra o mapa dos botões
- **Painel (HUD):**
  - barra do grupo no topo
  - objetivo no centro, em cima
  - minimapa no canto
  - embaixo: vida, mana, XP e ouro
  - a arma da classe na mão, balançando ao andar

## 6. Heróis (telas 4 e 6)

Os atributos começam em 3. A classe dá +2 no seu atributo principal, e você distribui mais +5. A cada nível ganha +2 pontos. O nível máximo é 20, e a XP para o próximo nível é `20 × nível²`.

| Atributo | Em tempo real |
|---|---|
| **Força** | Dano de corpo a corpo. Armaduras e armas pesadas pedem um mínimo de Força. |
| **Vigor** | Vida máxima `10 + 4×VIG + 3×nível`, e diminui o dano recebido. |
| **Inteligência** | Mana `2×INT + nível`, e o poder das magias. |
| **Agilidade** | Velocidade de andar e de atacar, uma **esquiva** (um pulinho de lado, com recarga) e uma chance de desviar de projéteis. No Arqueiro, também o dano com arco. |

| Classe | Ataque básico | Habilidades (nível 1 · 3 · 5 · 7 · 9) |
|---|---|---|
| **Guerreiro** (Força) | Golpe em arco de perto, acerta quem está na frente | Golpe Forte · Investida (avança e derruba) · Fúria · Golpe Giratório · Golpe Final |
| **Guardião** (Vigor) | Maça de perto, e **segurar o escudo** bloqueia o dano da frente | Provocar (os monstros vão nele) · Bloqueio perfeito · Muralha (protege quem está perto) · Segunda Chance · Golpe de Escudo (atordoa) |
| **Arqueiro** (Agilidade) | Flecha que voa, e segurar dá um tiro carregado | Tiro Duplo · Armadilha · Flecha Envenenada · Passo Leve (fica invisível) · Chuva de Flechas |
| **Mago** (Inteligência) | Dardo Arcano, um projétil barato | 7 magias, teclas 1 a 7 (decisão de 2026-12-08): Cura (1) · Bola de Fogo (3, em área) · Lentidão (4) · Cura em Grupo (5, cura o Mago e os amigos perto; a cura vai pelo servidor) · Escudo Arcano (7) · Dardo Venenoso (8) · Relâmpago (9, salta entre monstros) |

- **Habilidades:** o Mago gasta mana. Os outros usam recarga em segundos.
- **Níveis 12, 15 e 18:** você escolhe uma habilidade para ficar mais forte.
- **Raridade dos itens pela cor do nome:** branco, verde, azul e dourado. A arma equipada aparece na mão, na tela.

## 7. Monstros persistentes, por cor e por nível

- **Gravados no servidor:** cada monstro tem tipo, nível, posição, vida, se está vivo e qual é a sua área de origem. Quem volta encontra o mesmo monstro, inclusive ferido.
- **Renascer** (decisão do usuário em 2026-12-10): um monstro morto renasce na área de origem **30 minutos depois, no tempo real**, haja ou não alguém na ala, e nunca com um herói à vista. **Enquanto o Guardião da ala estiver vivo, nada nela renasce** (decorações quebradas seguem a mesma regra). Os Guardiões não voltam.
- **Cor e nível:** são cerca de 9 desenhos de monstro (Gosma, Rato Gigante, Morcego, Goblin, Aranha, Golem, Armadura Viva, Livro Voador, Sombra), cada um **pintado na cor da ala** e com o nível dela. A gosma verde do Pátio é fraca, e a vermelha do Subterrâneo é forte.
- **O nível faz diferença:** cada nível de diferença muda o dano em 10%, para os dois lados. O nome sobre o monstro tem cor:
  - **cinza:** fácil
  - **branco:** do seu nível
  - **laranja:** de 2 a 3 níveis acima
  - **vermelho:** 4 níveis ou mais acima, e é melhor voltar
- **Comportamento** (cada tipo tem um):
  - **corpo a corpo:** vem até você
  - **à distância:** atira e mantém distância
  - **investida:** avisa e corre em linha reta
  - **enxame:** pequenos e em bando
  - **atiradores de feitiço:** projéteis lentos, que dá para desviar
- Cada ataque do monstro tem um **aviso** (pisca, levanta o braço), para dar tempo de desviar ou bloquear. O jogo é de ação, mas justo.
- **Guardiões:** cada um tem 2 ou 3 fases, com ataques diferentes e uma fraqueza.

## 8. Combate em tempo real

- **No celular:** o combate roda no próprio celular, a 60 quadros por segundo: projéteis, colisão, inteligência dos monstros e dano.
- **No servidor:** o celular manda os eventos a cada consulta, cerca de 2 vezes por segundo: "acertei o monstro 412 em 14", "levei 6", "o monstro 412 morreu", "o monstro 413 está em (x, y)". O servidor guarda o mundo.
- **Feedback:** número de dano, monstro piscando, um tremor leve na tela, vibração no celular (`navigator.vibrate`, onde existir) e sons simples.
- **Morrer:** o herói volta ao santuário com metade da vida e da mana. O saco com a arma, a armadura e as poções fica onde ele caiu (o ouro não cai: fica guardado na campanha), e só o dono pega. O herói volta com o equipamento inicial e não perde XP. *Sugestão, falta confirmar: voltar ao último santuário aceso da ala.*

## 9. Cooperativo (opção A)

- **O que o servidor guarda:** a posição dos heróis, a vida e a posição dos monstros, as portas, os baús, a história, os sacos de quem morreu e os avisos. Cada celular manda o que mudou e recebe o que os outros mudaram, a cada **500 ms** enquanto está no jogo, ou **200 ms** quando há amigo na mesma ala. Cada um manda também a velocidade, e quem recebe continua andando o amigo nela até a próxima consulta, para ele não andar aos trancos.
- **Monstro atacado por dois:** a **vida é a mesma para os dois**, porque o servidor soma os danos e devolve a vida atual. Mas **cada celular move o monstro do seu jeito**, e na tela de cada um ele persegue aquele herói. É um sincronismo imperfeito, aceito pelo usuário.
- **Quem manda na posição do monstro gravada:** o celular do herói mais perto dele. Os outros só mandam dano.
- **Amigos na tela:** aparecem como sprite da classe, com o nome em cima, e o celular suaviza o movimento entre uma consulta e outra. Os ataques e as magias de um amigo aparecem como efeito visual, mas o dano real é o que o servidor somou.
- **Pedir ajuda:** os amigos da mesma ala recebem um aviso e uma seta com direção e distância.
- **O que é compartilhado e o que é de cada um:**
  - **do grupo:** mapa visto, portas, alas liberadas, santuários acesos, a história e o mural
  - **do grupo também:** os baús (o primeiro que abre dá o ouro a todos; a poção e a chave ficam com quem abriu)
  - **de cada herói:** XP, ouro, itens e o saco
- **XP:** todo herói na mesma ala ganha o XP inteiro quando um monstro morre, tenha acertado ou não (decisão do usuário). O item que cai e a contagem do pedido do mural continuam só para quem acertou.
- **Mochila:** sem limite de tamanho (decisão do usuário; o servidor só recusa mais de 1000 itens, para se proteger).
- **Ouro (decidido em 2026-12-06):** cada herói tem a sua bolsa, mas todo ouro encontrado (monstro, baú, Guardião) vai **inteiro para cada herói da campanha**, sem dividir pelo número de heróis. Fica guardado na campanha (`campaigns.state`), não na ficha.
- **Trapaça:** não há anticheat além de limites simples, como dano máximo por segundo e velocidade máxima. É um jogo de família.

## 10. Vendedores, santuários e ouro (tela 3)

- **Vila (ala 0):**
  - **Mercador:** poções, pergaminhos e itens da faixa das alas liberadas. Também compra itens por metade do preço.
  - **Ferreiro:** melhora uma arma ou armadura até +3.
  - **Curandeira:** recupera a vida e a mana na hora, por ouro.
  - **Mural de Pedidos:** missões curtas que dão ouro e XP.
- **Santuários** (1 ou 2 por ala): sala segura, onde não há combate.
  - ali você descansa e volta quando morre
  - ao tocar num santuário, ele fica **aceso**, e você pode **viajar** entre os santuários acesos e a Vila (tela 5)
  - em cada ala liberada, aparece um vendedor com itens da ala
- **Baús:** de 6 a 12 por ala (até 10 à vista e os escondidos do marco 16), com mais chance de item da classe de quem abre. Os baús escondidos atrás de segredos são melhores.
- **Itens que pedem atributo:** um item que você ainda não pode usar aparece em vermelho, por exemplo "Pede Força 5 (você: 4)" (tela 3).

## 11. Como o servidor funciona

### 11.1 Servidor próprio

É um app separado do Family Games, com a mesma tecnologia: PHP 8.2+ e SQLite (PDO), API JSON e polling. Algumas peças pequenas são **copiadas** do Family Games e adaptadas, em vez de compartilhadas entre os repositórios: `Db.php` (transação), `ApiError`, o roteador da API, o laço de consulta e o helper `h()` do front.

- **Campanhas, não salas:** a tabela `campaigns` guarda o código, a criação, o último acesso e o estado leve. Ninguém "começa a partida": entrar na campanha já é jogar.
- **O herói é do jogador, não do mundo** (decidido em 08/12/2026). A tabela `jogadores` (token e código de 6 letras) é dona dos heróis; o navegador guarda o token do jogador (`lume.jogador`). O código, mostrado na tela Meus heróis, leva os heróis a outro aparelho (os heróis de lá e de cá se juntam). Sem senha própria: a senha geral continua valendo.
- **Heróis:** a tabela `heroes` (jogador, mundo atual, nome, classe, ficha em JSON, token). O fluxo é senha → **Meus heróis** → onde jogar (onde já jogou, jogando agora, chave ou nova) → a campanha → jogar. Trocar de herói só nessa tela, nunca no meio do jogo.
  - O herói está em **um mundo por vez**. A ficha guarda o que é dele (nível, XP, atributos, poções, mochila, arma e armadura) e a parte do mundo atual (ala, posição, santuário, chaves, fragmentos e saco). Ao trocar de mundo (`api/entrar`), essa parte fica em `heroi_mundo` e, voltando, ele continua de onde parou; num mundo novo, começa na Vila.
  - **O ouro vai junto** com o herói. **Herói forte pode entrar em mundo novo** (jogo de família).
  - Até 8 heróis por campanha, contando quem já jogou nela. Apagar a campanha não apaga mais o herói: ele fica sem mundo e escolhe outro.
  - **Migração:** os heróis de antes ficaram sem dono, no mundo onde estavam; cada navegador manda os tokens que guardava (`lume.campanhas`) e o jogador novo adota os que ainda não têm dono. Herói sem dono e sem uso por 90 dias é apagado.
- **Campanha aberta ou fechada:** a aberta aparece no lobby em *Jogando agora* enquanto alguém joga; a fechada tem uma chave de 6 letras e só entra quem a digitar.
- **Nome do jogador:** o Family Games roda no mesmo domínio (`verticegames.com`), então o jogo pode ler o nome salvo por ele no aparelho e já preencher a tela.
- **Senha:** `zana`, a proteção contra as crianças, conferida no servidor no lobby, ao criar campanha, ao abrir uma e ao criar herói. O aparelho guarda a senha depois do primeiro acerto.
- **Apagar:** uma campanha some depois de **90 dias** sem ninguém entrar.
- **Renascimento:** a consulta da ala renasce o que morreu há mais de 30 minutos (tempo real), se o Guardião dela já caiu.
- **Placar próprio:** o tempo da campanha até derrotar Malvar e o andar mais fundo nas Catacumbas.
- **Intervalo da consulta:** 500 ms enquanto o jogo está aberto, e 200 ms com amigo na mesma ala (`tabelas.php`, `consulta`). Decidido em 08/12/2026 para os amigos andarem quase em tempo real.

### 11.2 Estado e tamanho

- **Mapas das alas:** são arquivos fixos do repositório. O celular baixa cada um **uma vez** e guarda. Eles nunca vão no polling.
- **`campaigns.state`** (JSON) guarda os heróis, o progresso (portas, baús, santuários, fragmentos), os sacos e os avisos.
- **Monstros:** ficam numa tabela à parte, `castle_monsters` (campanha, ala, id, tipo, nível, x, y, vida, viva, renasce_em). Cada consulta só lê os da ala do herói e só grava os que mudaram. O id é a casa de origem; sem linha, o monstro está cheio na origem.
- **Cada consulta** manda os eventos e a posição do herói, e recebe os heróis da mesma ala, os monstros que mudaram desde a última consulta e os avisos.

### 11.3 Arquivos (neste repositório)

```
WebRPG/
├─ AGENTS.md, CLAUDE.md    ← regras para a IA (CLAUDE.md só importa o AGENTS.md)
├─ public/                 ← raiz web (/webrpg/)
│  ├─ index.html, app.js, api.js, style.css
│  ├─ manifest.webmanifest (deitado), sw.js
│  ├─ vendor/three/        ← three.module.min.js, versão fixa
│  └─ js/
│     ├─ telas.js          ← entrar, criar herói, loja, mapa, nível, mochila, mural
│     ├─ controles.js      ← toque (joystick, botões) e teclado, numa interface só
│     ├─ mundo3d.js        ← montar a ala em 3D a partir do texto, câmera
│     ├─ vila3d.js         ← telhados, toldos, varais e chaminés da Vila
│     ├─ combate.js        ← projéteis, monstros, dano
│     └─ arte.js           ← texturas e sprites em código (vindos de docs/referencias)
├─ src/
│  ├─ Db.php, Api.php, Campanhas.php, Herois.php, Monstros.php
│  └─ mundo/
│     ├─ CLAUDE.md            ← regras ao mexer nas alas
│     ├─ Ala.php              ← lê alaN.txt (usado pelo servidor, pelo teste e pela planta)
│     ├─ ala0.txt … ala6.txt  ← as alas criadas pela IA
│     └─ tabelas.php          ← monstros, itens, habilidades, preços, falas
├─ tests/run.php, tests/alas.php, tests/regras.php
├─ tools/planta.php        ← desenha a planta de uma ala (só no PC: /webrpg/ferramentas/)
├─ deploy/apache.conf
└─ docs/plano.md, docs/visual.md, docs/deploy.md, docs/alas/, docs/referencias/
```

O cliente também precisa ler a ala. Para não manter dois leitores, `Ala.php` pode gerar um JSON da ala (`api.php?ala=N`) que o celular baixa e guarda. O texto continua sendo a fonte.

### 11.4 Gestão (decidida em 2026-12-10)

Área escondida para gerenciar e testar. **Não aparece no jogo:** na tela "Seus heróis em outro aparelho", digitar o código `292910` no campo do outro aparelho abre a Gestão na hora. Quem confere é o servidor (os códigos de jogador só têm letras, então não há confusão).

- **Heróis:** todos, com nível, ouro, jogo e último acesso. Editar nome, nível, XP, ouro, poções e atributos (também para menos); dar, equipar e remover itens; pets, relíquias e missões; ala, chaves e fragmentos; jogar com o herói, duplicar (a cópia vai para o aparelho de quem está na Gestão) e apagar.
- **Assistir** (herói jogando agora): a ala dele em 3D, atualizando a cada consulta, com botão para a câmera atrás (3ª pessoa) ou nos olhos dele (1ª, com a arma na mão). O jogador não percebe nada; enquanto é assistido, o aparelho dele consulta no ritmo rápido (o de amigo na ala). Não mostra o que só existe no aparelho dele (os movimentos do Guardião, magias e efeitos das habilidades).
- **Jogos:** heróis, Guardiões vencidos, renascer monstros, encher baús, fechar portas, apagar santuários, zerar (heróis guardam nível, itens e ouro) e apagar.
- Quem estiver jogando com o que mudou é desconectado (o token troca), senão o aparelho salvaria por cima.

## 12. Ordem de construção (marcos)

Um marco por sessão de trabalho, ou menos. Status: ⬜ a fazer · 🔶 feito, esperando o usuário conferir · ✅ conferido. Cada um termina **jogável ou testável**, com um critério de pronto que o usuário confere. Não começar o seguinte antes de o anterior passar. As dicas de "como trabalhar com a IA" estão no `AGENTS.md`.

| # | Marco | Pronto quando | Status |
|---|---|---|---|
| 0 | **Esqueleto.** `public/` com o manifest deitado, Docker para rodar no PC, o servidor mínimo (Db, Api, `ApiError`) copiado do Family Games, `tests/run.php`, `deploy/apache.conf` e `docs/deploy.md`. | `php tests/run.php` passa, e `/webrpg/` abre uma página que diz "olá" pela API. | ✅ conferido em 2026-12-06 (local, Docker). Para publicar, seguir `docs/deploy.md` no servidor. |
| 1 | **Leitor de ala.** `Ala.php`, o teste das alas, a planta, e uma `ala9.txt` de exemplo pequena (a de `formato.md` §6). | O teste aponta os erros de uma ala quebrada de propósito, e a planta desenha a de exemplo. | ✅ conferido em 2026-12-06: `php tests/run.php` passa (a ala de exemplo e 13 alas quebradas de propósito) e a planta desenha a `ala9`. Também tem a rota `api/ala?n=N`. |
| 2 | **Protótipo 3D.** three.js montando a `ala9` com as texturas de `arte.js`, a câmera, os controles de toque e de teclado, e um monstro parado que dá para acertar. | Fica igual a `estilo-a-salao.png`, roda liso num celular simples, abre deitado no Android e no iPhone, e anda com o teclado no PC. **É aqui que se decide se o caminho é este.** | ✅ conferido em 2026-12-06: performance ótima no celular Android. **Falta testar no iPhone** (abrir deitado, aviso de girar). |
| 3 | **Ala 1 escrita.** A IA escreve `ala1.txt` a partir de `docs/alas/ala1-patio.md`. | O teste passa, a planta bate com o esboço, e andar pela ala parece `ala1-patio.png`. | ✅ conferido em 2026-12-06. `src/mundo/ala1.txt` escrita e o teste passa. O 3D ganhou céu, muralha com ameias, cerca viva, água, grade, verga nas portas e os desenhos da ala 1. Abrir em `/webrpg/` (a ala 1 é a padrão; `?ala=9` volta à sala de exemplo). |
| 4 | **Herói e combate solo.** Senha, campanha, criar herói (4 classes), ataque e esquiva, monstros com aviso e comportamento, dano, XP, morrer com o saco. | Dá para ir da chegada até o Rei das Gosmas sozinho e vencer. | 🔶 pronto para testar. Telas de entrada (`public/js/telas.js`), números em `src/mundo/tabelas.php`, campanhas e fichas no servidor (`src/Campanhas.php`, senha `zana`), jogo da ala em `public/js/combate.js`: as 4 classes com ataque e 1ª habilidade, esquiva/escudo, poções, monstros que acordam em grupo e avisam antes de bater, XP e níveis com pontos (tecla I), baús, chave e grade, passagens secretas, santuários, cair e voltar com o saco, e o Rei das Gosmas em duas fases. Falta jogar de verdade a ala inteira com um herói nível 1 e acertar os números. Deixado para depois: monstros com a cor da ala, a fraqueza do Rei à água, portas da arena fechando na luta, habilidades do nível 3. |
| 5 | **Persistência.** Monstros, baús e portas gravados no servidor, renascer, santuários. | Sair e voltar outro dia mantém o mundo. | 🔶 pronto para testar. `src/Mundo.php` e a rota `api/mundo`, consultada a cada 3 s e quando algo acontece: monstros com vida e posição em `castle_monsters` (sem linha = cheio na origem), renascendo depois de 30 min de jogo na ala e nunca a menos de 10 casas de um herói; portas, santuários acesos e Guardiões vencidos passam a ser do grupo, em `campaigns.state`. Baús, chaves, ouro e o saco continuam de cada herói. Testado em `tests/mundo.php` e no navegador. |
| 6 | **Cooperativo.** Amigos na tela, vida compartilhada, quem manda na posição, pedir ajuda, polling de 500 ms. | Dois aparelhos (um celular e um PC) jogam a ala 1 juntos. | 🔶 pronto para testar. `api/mundo` a cada 500 ms: amigos na tela (desenho da classe, nome e vida, suavizados), a vida do monstro é uma só (cada aparelho manda o dano e o servidor soma; quem acertou ganha XP e ouro inteiros), a posição do monstro vem do herói mais perto, pedir ajuda (H ou botão AJUDA) com aviso e seta. Testado com dois navegadores no PC; falta o teste com um celular e um PC. Atalho: cada aparelho luta com a sua cópia do Guardião (quem acertou ganha quando um vence). |
| 6.1 | **Acesso pelo navegador e lobby** (`docs/plano-acesso-e-sons.md`, parte 1). | Um PC cria uma campanha fechada; um celular entra pela chave, cria o próprio herói e não escolhe o do PC. | 🔶 pronto para testar. Lobby com suas campanhas, jogando agora (as abertas), entrar por chave e nova campanha; a chave aparece no topo durante o jogo. Testado com três navegadores no PC. |
| 6.2 | **Sons básicos** (`docs/plano-acesso-e-sons.md`, parte 2). | Cada ação da ala 1 tem som, e o aviso do monstro se ouve antes do golpe. | 🔶 pronto para ouvir. `public/js/sons.js`: cerca de 30 sons gerados no navegador (sem arquivos), com volume pela distância e lado; tecla M ou botão SOM desliga. Testado no navegador sem tela (os sons disparam); falta você ouvir e ajustar. |
| 6.3 | **Herói do jogador** (§11.1). | Os heróis de antes aparecem em Meus heróis no navegador que os criou, e um herói joga em dois mundos levando nível, itens e ouro. | 🔶 pronto para testar. `jogadores` e `heroi_mundo` em `src/Campanhas.php` (rotas `jogador`, `meus`, `entrar`, `juntar`), a tabela `heroes` refeita uma vez sem apagar com a campanha, e as telas novas em `public/js/telas.js`. Testado em `tests/jogadores.php` (inclui a migração de um banco velho) e no Chrome sem tela, com um navegador antigo adotando o herói. |
| 7 | **Vila e progresso.** `ala0.txt`, vendedores, ferreiro, mural, níveis até o 9, itens com raridade, viagem entre santuários. | Um ciclo completo: ala 1 → vila → comprar → voltar mais forte. | 🔶 pronto para testar. `src/mundo/ala0.txt` (a Vila, segura, onde o herói novo começa), moradores com balcão (F): Mercador (poções, armas e armaduras, compra pela metade), Ferreira (+1 a +3), Curandeira (cura por ouro) e Mural (pedidos de caça e de quebrar, do grupo). Itens com raridade pela cor (`public/js/itens.js`, testado em `tests/js`), que caem de monstros e baús; mochila na ficha (I). Viagem pelo santuário entre a Vila e os santuários acesos, e as portas `X` trocam de ala. Nível até o 9. Depois, na mesma etapa: as 5 habilidades de cada classe (níveis 1, 3, 5, 7 e 9, teclas 1 a 5 ou botões no celular), com monstro tonto, lento e envenenado; o saco de quem cai guarda a arma e a armadura; e o mural é do grupo (o que um faz conta para todos, e entregar dá o ouro a todos e o XP a quem entrega). Também nesta leva: monstros em bando de 3, quase tudo quebra (`quebraveis`) e a flecha em 3D. |
| 8 | **Ala 2**, com Guardião, falas e pergaminhos. | Teste, planta, referência e o Cozinheiro vencível. | 🔶 pronto para testar. `src/mundo/ala2.txt` (64x37: a altura caiu de 56 para não sobrar espaço; a porta do Pátio dá na Despensa; as adegas ficam no mesmo nível, sem descer meia casa). A porta norte do Pátio só abre com a Chave de Bronze. Corredores dos criados em labirinto, 8 baús (dois segredos: atrás do armário da Copa e dentro da lareira, que a alavanca da Adega Fria apaga), o Goblin Ladrão com a Chave da Despensa, gosmas de sabão, golens de gelo e 2 santuários. O Cozinheiro de Pedra: pães em arco com sombra, caldeirão que solta gosmas, investida com as panelas (tonto se errar) e fica lento perto dos fornos; dá o fragmento 2 e a Chave de Prata. Liberada a ala, o Vô Bento (avô do Pipo) aparece na taverna da Vila e vende sopa, e a loja sobe de nível. A porta para a ala 3 avisa "em breve". Falta: os moradores petrificados das Cozinhas não falam ainda, e a lareira continua acesa depois da alavanca (só a passagem abre). |
| 9 | **Ala 3.** | Idem, com a torre de rampas funcionando. | 🔶 pronto para testar. `src/mundo/ala3.txt` (37x51 em vez de 60x64; o Observatório fica ao sul da torre, ligado ao topo da rampa, e a porta para a ala 4 sai do Salão Norte). A porta norte da Grande Cozinha abre com a Chave de Prata. Salões de estantes (as estantes `L` ganharam textura de livros), Sala de Leitura com o quadro torto, Galeria dos Copistas, Mezanino (altura 4, com escada), Arquivo Proibido atrás da estante, 9 baús e 2 santuários. A torre abre com as três páginas brilhantes; a rampa de 2 casas dá uma volta na coluna subindo de 1 a 8. Monstros novos: Livro Voador e Sombra (some e reaparece atrás do herói); golem de papel. O Grimório Vivo: voa em círculo atirando letras em fila e arrancando páginas que viram livros; aos 60% pousa no atril e as runas acendem em anéis alternados (fique nas apagadas) e ele leva 50% mais dano; aos 25% fecha a capa (onda de choque com aviso, pule) e voa mais rápido. Fogo dá dano em dobro (Bola de Fogo e flechas que passam pelos braseiros). Dá o fragmento 3 e a Chave de Ônix. Liberada a ala, Mestre Anselmo, o bibliotecário, aparece na Vila e vende pergaminho de mana. Nível até o 11, sem habilidades novas (elas vêm no marco 11). Nesta leva também: monstros com vida ×1,5, dano ×1,6, mais rápidos e de aviso mais curto, e Rei e Cozinheiro bem mais duros. Falta: monstros na torre (morcegos e livros vindo de cima). |
| 10 | **Ala 4.** | Idem. Medir o desempenho, que é a ala maior e mais escura. | 🔶 pronto para testar. `src/mundo/ala4.txt` (64x48 em vez de 84x80, 63 monstros com o bando). Entra-se pela porta norte da Biblioteca com a Chave de Ônix e desce a escadaria até as Celas. Três alavancas (centro dos túneis, outro lado do canal, fim do trilho das minas) sobem a grade da Toca; uma tocha apagada no labirinto abre um nicho. Rainha Aranha: anda pela borda e cospe teia que prende 1 s (antes ela incha); na metade desce e chama 4 aranhas a cada 9 s; as 4 tochas da toca, acesas com Usar, a deixam tonta (no lugar da "Luz do Caminho" do Mago, que ainda não existe). Dá o fragmento 4 e a Chave Real (a ala 5 diz "em breve"). Teto de nível 15. Na Vila aparece Bruno, o carcereiro, com armaduras pesadas. Falta medir o desempenho no celular. |
| 11 | **Ala 5**, níveis até o 20 e habilidades melhoradas. | Idem. | 🔶 pronto para testar. `src/mundo/ala5.txt` (60x42 em vez de 76x64, 42 monstros com o bando). Entra-se pela porta das Minas da ala 4 com a Chave Real. A Galeria dos Reis fica por cima do Salão de Baile, com duas escadarias saindo do Vestíbulo (sem sacadas abertas, para ninguém atirar no Cavaleiro de fora). Armadura Viva: parada como enfeite até o herói chegar a 2,4 casas. As 3 fitas (Galeria, Quartos pela Capela, Jardim) estão com armaduras chefinhas e abrem o baile. Cavaleiro de Ônix: valsa só nas casas escuras (3 tempos parado, avança 2 casas em cruz; a 60%, 1 na diagonal e joga a espada que volta), golpe em cruz com aviso nas casas, investida que, se bater num espelho, o deixa tonto e levando dano em dobro; a 25% chama 2 armaduras. Dá o fragmento 5 e a Chave da Porta Dourada (a ala 6 diz "em breve"); a princesa volta a ser gente no Vestíbulo. Teto de nível 20. Habilidades melhoradas: 10 níveis depois de liberar, cada uma ganha um + (dano e cura ×1,4, duração ×1,3, raio ×1,2, recarga ×0,75). Os ajudantes de todo Guardião agora somem quando ele cai. |
| 12 | **Ala 6 e Malvar**, o final e o placar. | A luta em 3 fases com 1 e com 4 heróis, e o final mostrado. | 🔶 pronto para testar. `src/mundo/ala6.txt` (32x75; a Sala do Trono tem os 28x40 do documento). Pela Porta Dourada dos Salões (Chave da Porta Dourada): Antecâmara dos Espelhos (último santuário), Galeria do Malvar, e o Portão do Trono, que abre com os 5 fragmentos (as chaves `frag1..frag5`, que o jogo confere nos fragmentos do herói). Malvar: vida × (0,6 + 0,4 × heróis na ala). Fase 1: orbes em leque com aviso, a guarda dourada desce das sacadas e a Pose (só nela leva dano cheio; fora, 35%). Fase 2 (66%): some nos 4 espelhos dos cantos, só o verdadeiro tem sombra; os falsos atiram raios, o tapete ondula (pule ou saia dele); quebrar o verdadeiro o derruba tonto no tapete; com os 4 quebrados, fase 3. Fase 3 (33%): voa atrás dos heróis, chuva de coroas com sombra, investida de capa e "Minha coroa!" (para de costas, dano dobrado); perto da luz dos 5 pedestais ele aparece e apanha mais, longe fica apagado e apanha menos; mais rápido abaixo de 10%. Final: ele encolhe e foge, os baús do estrado e o rei aparecem, a janela do fim mostra o placar. O placar (tabela `placar`, rota `POST placar` com token) grava o tempo da criação da campanha até vencer Malvar e os heróis; fica num quadro na taverna da Vila. Ainda não: o salão escurecer na fase 3, a cúpula se abrir, as portas fecharem no meio do tapete, a Chave das Catacumbas servir para algo (marco 13), e testar com 4 heróis de verdade. |
| 13 | **Depois do fim.** Pesadelo, Catacumbas e acabamento (música por ala, sons, animações). | A combinar. | 🔶 Catacumbas prontas para testar: a porta no muro leste da Vila abre com a Chave das Catacumbas (vencer Malvar). `src/mundo/Catacumbas.php` monta cada andar ao acaso com uma semente por andar (o mesmo para todo o grupo): salas ligadas por corredores, a primeira segura com o santuário e a escada de volta à Vila, a mais longe com a escada que desce. O andar K é a ala 6+K (até a 999). Monstros de nível 15+K, mais tipos e mais monstros a cada andar (até 14 escritos, 42 com o bando), 3 baús, e o tema gira entre as alas da história. O placar ganhou "Mais fundo nas Catacumbas" (tabela `fundo`). Acabamento pronto para testar: música por ala (gerada no navegador, um tema por `musica=`), monstros dando pulinhos ao andar e respirando parados, lareiras (casa `F`) com fogo que apaga com a alavanca, estátuas que voltam a ser moradores e falam, retratos do Malvar na ala 6, e na luta final as portas fecham no meio do tapete, o salão escurece na fase 3 e clareia com a luz da manhã no fim. Correções: o Guardião tem uma vida só para o grupo (id `guardiao` no servidor; a do Malvar cresce 40% por herói na ala), quem não estava na luta herda a chave e o fragmento, morrer não dá poção nova (as 3 da volta saem do saco), e a torre da ala 3 tem monstros. O Pesadelo fica para uma versão futura. Depois: os amigos são bonecos de blocos (`public/js/bonecos.js`) que mostram para onde olham; campanha com até 8 heróis; menu (botão MENU, Tab) com câmera em 1ª ou 3ª pessoa (V; na 3ª o próprio herói aparece), som e sair para a lista; botão PULAR no celular e as magias em duas colunas. Grupo grande: o servidor decide quantos heróis contam numa ala quando alguém entra nela vazia (os que jogaram nos últimos 10 min, até 8) e todos usam o mesmo número: bando de 3 + ⌊(n−2)/2⌋ monstros, cada um com vida ×(1 + 0,25·(n−1)) e dano ×(1 + 0,08·(n−1)); o Guardião ganha 40% de vida por herói na ala quando a luta começa. Bússola no alto da tela (180° à frente, N/L/S/O): o losango dourado aponta o objetivo (a saída seguinte, a porta do Guardião ou ele, nunca as chaves) e os círculos azuis os amigos na mesma ala, com a distância; fora da vista ficam presos na borda. No menu, a música liga e desliga à parte do som. Ataques animados (`public/js/golpes.js`): o guerreiro faz um combo de 3 (corte diagonal, revés largo, golpe de cima que empurra), o guardião 2 de maça e uma batida de escudo que deixa tonto; o arqueiro puxa a flecha e o mago gira o cajado. A arma gira em volta da mão, com rastro, uma pausa curta no acerto e o dano no instante do corte; o boneco (3ª pessoa e amigos) faz o mesmo golpe. Ícones do app (`tools/icones.py`) e botão "Instalar o jogo" na tela de campanhas. Revisão: a lateral da cabeça dos bonecos sem olho e bochecha na quina (parecia uma boca no lado); a arma em 1ª pessoa gira na grade do desenho (pixels iguais), tem antebraço até a borda da tela, preparação antes do corte e rastro em leque. Mundo mais vivo, sem luz nova: tochas, velas e braseiros tremulam, a água e as nuvens andam, os moradores respiram e 70 ciscos de poeira (pólen a céu aberto) flutuam em volta do herói. Depois: a céu aberto, árvores, arbustos, flores, feno e lençóis balançam com o vento (o sprite entorta no shader, a base parada, com rajadas); nuvens soltas andam na frente do céu pintado (tingidas no entardecer e à noite); de dia, um bando de passarinhos em V cruza o céu a cada 15 a 40 s; fagulhas sobem das tochas, lareiras, fornos e braseiros mais perto (os 6 mais perto, 8 cada); à noite, vaga-lumes piscam em volta do herói. Correção: a chave de um monstro ladrão (`leva=`) é do grupo: vai para quem está na ala quando ele cai, tenha acertado ou não, e para quem chega depois enquanto ele não renasce (antes, se um amigo o derrubasse, os outros ficavam sem a chave e sem o ladrão por 30 min). Correção: os bonecos estavam espelhados (a arma na mão esquerda, o escudo na direita); agora a direita do boneco é a direita mesmo, e os golpes foram espelhados junto. Depois: monstros em 3D (`public/js/monstros3d.js`), os 9 comuns e a armadura de enfeite, com a altura do desenho 2D (o mesmo acerto); o 2D continua como modo simples (menu "Monstros", ou sozinho com menos de 40 fps). Depois, os Guardiões e os espelhos do Malvar também em 3D. Música de luta: enquanto a barra do Guardião está na tela, toca o tema `chefe` (`sons.js`: lá menor, 150 bpm, melodia escrita, baixo pulsando, bumbo e caixa) e depois volta o tema da ala. |
| 14 | **Pets** (pedido do usuário em 2026-12-08). A Tratadora Lia na Horta da Vila vende bichinhos que seguem o herói, não morrem e os monstros não atacam. Um vai junto por vez. | Comprar um pet, ver ele seguir em 1ª e 3ª pessoa, curar ou atacar sozinho, e o amigo ver o seu pet. | 🔶 pronto para testar. `tabelas.php` (`pets`): Vaga-lume (cura 5% da vida a cada 6 s, 60 ouro), Raposinha (morde o monstro acordado mais perto, 35% do dano do ataque, depois de 1 Guardião), Coruja Sábia (12% da mana e 3% da vida a cada 5 s, depois de 2) e Dragãozinho (bola de fogo de longe, 80% do dano, depois de 3). O pet fica um pouco à frente e à direita do herói, para aparecer na 1ª pessoa, e só ataca monstro já acordado (não puxa bando). Desenho 2D em `arte.js` e modelo 3D em `monstros3d.js` para cada um. A ficha ganhou `pets` (os comprados) e `pet` (o que vai junto), conferidos em `Campanhas::conferirFicha`; vão de um mundo para outro com o herói. Os amigos veem o pet (`pet` na posição de `api/mundo`), mas a ajuda dele roda só no aparelho do dono. |
| 15 | **Encantos da Ferreira** (pedido do usuário em 2026-12-08). | Encantar a arma, ver o nome mudar ("Espada de Fogo nv 3") e o efeito no monstro. | 🔶 pronto para testar. Na Ferreira Ruta, embaixo das melhorias: Fogo (+25% de dano, desde o começo), Gelo (o monstro fica lento por 2 s, depois de 1 Guardião) e Veneno (30% do dano por segundo durante 4 s, depois de 2). Um encanto por vez, só na arma, e o preço sobe com o nível dela (`itens.encantos`). Vale para o ataque básico (golpe, flecha e dardo), não para as habilidades. O item ganhou o campo `e`, conferido no servidor e em `itens.js`. Ficou de fora: encanto de armadura. |
| 16 | **Mais segredos por ala** (pedido do usuário em 2026-12-08). | Achar cada esconderijo novo, com o teste das alas passando. | 🔶 pronto para testar. Um esconderijo novo atrás de uma passagem `S` em cada ala, e dois na ala 6 (que não tinha nenhum), cada um com um baú `segredo`, uma vela e um pergaminho engraçado: ala 1, o Esconderijo do Esconderijo (parede norte do esconderijo do Celeiro); ala 2, o do Vô Bento (parede oeste da Adega dos Vinhos); ala 3, o Cofre do Rei (canto nordeste do Átrio); ala 4, a Cela Esquecida (fundo leste das Celas); ala 5, a Sacristia Escondida (canto sudoeste da Capela); ala 6, o Camarim do Malvar (ao lado do retrato no canto da Galeria) e a Despensa do Rei (oeste da Antecâmara). Abrir um baú escondido avisa "Segredo achado! N de M nesta ala". O teto de baús por ala subiu de 10 para 12. |
| 17 | **Equipamento completo e relíquias** (escolhido pelo usuário em 2026-12-08). | Comprar e equipar botas, calça, luvas e anel, ver o bônus na mochila e na Ferreira, e equipar a relíquia de um Guardião vencido. | 🔶 pronto para testar. Quatro espaços novos na ficha, cada peça com dois tipos (`itens.pecas`): Botas Leves (velocidade) e de Ferro (defesa), Calça de Couro (defesa) e Acolchoada (vida), Luvas de Couro (ataque mais rápido) e Manoplas (dano), Anel de Rubi (vida) e de Safira (mana). Raridade, nível, atributo pedido e melhorias da Ferreira valem como na armadura; velocidade e rapidez somadas têm teto. Caem de monstros e baús (metade arma, metade armadura ou peça) e o Mercador vende no nível 1 e no mais alto da loja. Relíquias (`reliquias`): cada Guardião vencido dá a sua a todo o grupo, como a chave (quem já tinha vencido recebe ao entrar): Coroa Torta do Rei (vida, poções curam mais), Colher de Pau do Cozinheiro (dano, vida), Marcador de Página Encantado (mana, ataque mais rápido), Fio de Seda da Rainha (defesa, velocidade), Espora de Ônix (velocidade, dano) e Bigode Postiço do Malvar (dano, defesa, vida). Uma equipada por vez, na mochila. Ao cair, as peças novas e a relíquia ficam com o herói: só a arma e a armadura vão para o saco, como antes. |
| 18 | **Monstros elite, pets que crescem e bônus de grupo** (escolhido pelo usuário em 2026-12-08). | Achar um monstro elite (dourado, maior, "Elite" no nome) e ganhar o item garantido; ver o pet virar adulto; ganhar mais XP com classes diferentes na ala. | 🔶 pronto para testar. Elite (`elite`): 1 em cada 20 monstros, escolhido por uma conta fixa sobre a ala e a casa (`Ala::comElites`), então o servidor e todos os aparelhos marcam os mesmos; vida ×2,5 (também no servidor), dano ×1,4, XP e ouro ×3, 30% maior, tingido de dourado, e quem lutou ganha um item garantido, um degrau de raridade acima. Pet adulto (`petAdulto`): cada monstro vencido com o pet junto conta (`petVitorias` na ficha); com 200 ele fica adulto, 30% maior e ajuda 25% mais. A Tratadora mostra as vitórias, e os amigos veem o pet adulto. Bônus de grupo (`grupoClasses`): cada classe diferente na ala, além da sua, dá 5% de XP a mais. |
| 19 | **Mapa da ala e contador de segredos** (escolhido pelo usuário em 2026-12-08). | Abrir o mapa (N, botão MAPA ou "Mapa da ala" no menu), ver a parte já andada, e o contador de segredos e baús no mapa e no menu. | 🔶 pronto para testar. `public/js/mapa.js`: o mapa mostra só as casas que o herói já viu (uma busca de até 6 casas pelo que não bloqueia, de 0,3 em 0,3 s; portas e passagens fechadas escondem o que há atrás), guardadas neste aparelho por herói e ala (`lume.visto:*`). Paredes, chão, água, grades, cercas, portas, saídas em verde, passagens secretas abertas em roxo, santuários, baús (abertos apagados, escondidos em roxo), moradores, o Guardião ainda não vencido, os amigos e o herói como uma seta. O contador ("Segredos achados: 1 de 3 · Baús abertos: 5 de 9") aparece no mapa e no menu. No controle, o mapa abre pelo menu (Start). |
| 20 | **Levantar o amigo caído** (escolhido pelo usuário em 2026-12-08; a troca de ouro e itens é a linha "20 (parte)"). | Com dois aparelhos: um herói cai, o outro chega perto, aperta Usar ("levantar") e o primeiro volta ali mesmo. | 🔶 pronto para testar. Quem cai com amigos na ala espera 12 s em vez de 3 (a tela diz que um amigo pode levantar). O amigo a até 1,6 casa aperta Usar e fica perto por 2,5 s (`reviver`); o evento `reviver` passa pelo servidor (`revividos`, entregue uma vez) e quem caiu volta onde estava com 30% da vida, pegando o próprio saco na hora. Caído, o herói manda vida 0 aos amigos. Testado com duas abas no Chrome sem tela. |
| 21 | **Missões dos moradores e dia e noite na Vila** (escolhido pelo usuário em 2026-12-08). | Falar com a Dora, o Pipo, o Mercador e o Vô Bento, cumprir as etapas e receber os prêmios; ver a Vila de dia, ao entardecer e à noite, com a Mercadora Noturna. | 🔶 pronto para testar. Quatro missões de duas etapas (`missoes`), contadas na ficha (`contas`, `missoes`, `lidos`, `achados`): A história da Pedra (Dora: ler 3 e depois 8 pergaminhos diferentes), Os brinquedos do Pipo (achar o urso, o pião, o cavalinho e a boneca, objetos `brinquedo` novos nas alas 1 a 4), Caçada aos dourados (Mercador: vencer 3 e depois 8 elites) e A sopa perfeita (Vô Bento: 15 gosmas e 6 golens). Cada etapa dá XP e ouro, e a última dá um item Lendário do nível do herói (anel, botas, luvas ou calça). Dia e noite (`dia`): um relógio de 20 min igual para todos; a Vila é montada de dia, ao entardecer ou à noite conforme a hora em que se chega (`naHora` em `mundo3d.js`: céu, luz e névoa das salas a céu aberto; a forja continua quente). À noite aparece na praça Zélia, a Mercadora Noturna, com uma arma e duas peças raras sorteadas por noite, iguais para todos. Ficou de fora: o céu mudar com o jogador parado na Vila (pediria refazer a luz já pintada nas paredes). |
| 22 | **Mercenários** (pedido do usuário em 2026-12-08). | Contratar 1 (era até 5; limite e preço mudados em 2026-12-08) com o Capitão Brás, na taverna da Vila; vê-los seguir o herói e lutar; um mercenário que cai vai embora de vez. | 🔶 pronto para testar. O Capitão oferece um candidato de cada classe (guerreiro, guardião, arqueiro e mago), com o nível do herói de -1 a +1 e preço pelo nível (`mercenarios`). Eles são bonecos de blocos como os amigos, com nome e vida em cima, e seguem em fila atrás do herói. Guerreiro e guardião vão até o monstro acordado mais perto e batem; arqueiro e mago atiram flecha e dardo de longe; o mago também cura o herói a cada 8 s. Monstro acordado encostado bate neles. Com vida 0, o mercenário vai embora. O santuário, a curandeira e a Vila curam todos. Ficam na ficha (`mercenarios`, até 1, conferidos no servidor) e viajam com o herói. O dano deles conta como do herói (XP, ouro e itens). Ficou de fora: os amigos não veem os mercenários dos outros. |
| 23 | **Minimapa** (pedido do usuário em 2026-12-08). | Ver o minimapa no canto, ligar e desligar com M ou pelo menu. | 🔶 pronto para testar. No canto de cima à direita, as casas já vistas num quadrado de 21 casas em volta do herói (norte para cima), com os mesmos ícones do mapa grande (`desenharMini` em `mapa.js`), redesenhado 10 vezes por segundo. A tecla M e a opção "Minimapa" do menu ligam e desligam, e a escolha fica no aparelho (`lume.minimapa`). O som, que era no M, passou para o K. |
| 14.1 | **Pets pelo nível do herói** (pedido do usuário em 2026-12-09). | Na Tratadora, um herói de nível 1 ou 2 só leva pets de enfeite; os que ajudam aparecem com "Pede nível N" até ele chegar lá. | 🔶 pronto para testar. 11 pets, bem mais caros e liberados pelo nível do herói (`nivel`), não mais pelos Guardiões vencidos. Só enfeite (níveis 1 e 2): Pintinho, Gatinho e Coelho Saltitante. Os que ajudam: Vaga-lume (3), Raposinha (5), Coruja Sábia (8), Tartaruguinha (11, segura 12% do dano), Esquilo Ligeiro (14, +30% de ouro), Lobinho de Folha (17, mordida forte), Dragãozinho (20) e Fênix (25, fogo forte de longe), de 150 a 20.000 de ouro. Os novos têm desenho 2D e modelo 3D. Quem já tinha um pet continua com ele. |
| 29 | **Catacumbas, Luz do Caminho, Malvarzinho, mercenários dos amigos e música do Ato 2** (pedido do usuário em 2026-12-09). | Descer às Catacumbas e vencer a Sombra do andar 5; jogar o Desafio da Semana (pelo santuário, depois do Malvar) e ver o tempo no placar da taverna; usar a Luz do Caminho do Mago (tecla 8); ganhar o Malvarzinho ao vencer Malvar, o Magnífico; ver os mercenários do amigo; ouvir a música de cada lugar do Ato 2. | 🔶 pronto para testar. **Catacumbas:** a cada 5 andares o covil de uma Sombra (um chefe do Ato 2 em rodízio, escurecido e mais forte a cada vez, com o roteiro dele; `sombrio` em `tabelas.php`, `Campanhas::guardiao` e `defGuardiao`), que guarda um baú raro; andares especiais pela conta do andar: a Câmara do Tesouro (6 baús, monstros mais fortes), o andar escuro (quase sem tochas) e o andar do bando (muitas gosmas e ratos). **Desafio da Semana** (ala 998): um andar fundo que muda toda segunda-feira, com uma Sombra de nível 30 no fim; o tempo desde a entrada vai para o placar da taverna (fica o melhor de cada campanha). **Luz do Caminho:** a 8ª magia do Mago, no nível 10: um globo de luz por 15 s que deixa os monstros perto lentos, impede as sombras de sumir e deixa a Rainha Aranha tonta. **Malvarzinho:** o pet do fim do Ato 2 (não se compra), só enfeite. **Mercenários dos amigos:** vão junto na posição do herói e aparecem no aparelho dos amigos, com nome, vida e golpes. **Música:** um tema escrito para cada lugar do Ato 2. Também: o herói pode subir vários níveis de uma vez (o servidor não recusa mais), e o nome Castelo Lume está confirmado. |
| 24–28 | **Ato 2: A Vingança de Malvar** (pedido do usuário em 2026-12-09, com a revisão dele: nomes de chefe no estilo do Ato 1, o formigueiro no lugar do circo, armadilhas e um enxame). | Seguir a estrada ao sul da Vila depois de vencer Malvar e passar pelos cinco lugares até o fim do Ato 2. | 🔶 pronto para testar. Cinco alas novas (1001 a 1005), cada uma com documento em `docs/alas/`, mapa escrito à mão, três monstros novos (desenho 2D e modelo 3D), armadilhas de espinhos em poucos lugares escolhidos, dois esconderijos e um chefe com roteiro próprio em `public/js/chefes2.js`: **Mata Profunda** (rio, moinho, colmeia e toca; três alavancas abrem o portão de raízes) com o **Carvalho Ancião** (raízes, castanhas, fogo dói mais); **Lago Espelhado** (vila de pescadores ao entardecer, farol, mangue; um caranguejo ladrão leva a chave do píer) com o **Kraken de Cristal** (tentáculos que o protegem, jatos, redemoinho); **Formigueiro Real** (túneis e câmaras; na Câmara da Colônia um enxame de 40 formigas sai das paredes, e no meio está a Geleia Real que abre o Salão Real) com a **Imperatriz das Formigas** (ondas de operárias, ácido, cava e sai do chão); **Picos Gelados** (abismo com a ponte de corda, mina de cristal, lago congelado; o Cristal do Gelo abre o ninho) com o **Dragão do Inverno** (sopro em leque, voo com chuva de gelo, fraco perto dos braseiros); **Torre dos Espelhos** (subida de verdade: térreo, terraço e topo; o portão do topo pede os quatro Espelhos) com **Malvar, o Magnífico** (onda de choque, a Pose, reflexos, raios, e no fim encolhe e foge), que fecha o Ato 2 com a tela final. Cada chefe dá um Espelho da Vaidade e uma relíquia. O teto de nível subiu para 30. Testado no Chrome sem tela: cada chefe acorda, muda de fase e é vencido, e o enxame solta as 40 formigas. Depois entraram a música própria de cada lugar e o placar do Ato 2 (na taverna e na tela do fim; o tempo conta desde a criação do mundo, como no Ato 1, e quem terminou antes de o placar existir não aparece). |
| 30 | **Lago e pescaria na Vila** (pedido do usuário em 2026-12-09). | No píer do lago a noroeste da Vila, Usar de frente para a água, esperar a boia afundar, apertar Atacar no "!", segurar para puxar e soltar quando o peixe briga; pegar um peixe e ver o ouro, o aviso de recorde e o caderno com o Seu Tião. Andar recolhe a linha. | 🔶 pronto para testar. O lago (sala `K` com `pesca`) e o píer de tábua no mapa da Vila, ligados ao fosso; as árvores do caminho mudaram de lugar. `public/js/pesca.js` faz as contas (sorteio e briga; números em `tabelas.php`, `pesca`): 12 peixes com tamanho sorteado (os grandes são raros), 3 só à noite, e tralhas de vez em quando. Tudo pelo `controles.js` (Usar e Atacar: toque, teclado e controle). A vara toma o lugar da arma, a boia e a linha aparecem na água, e uma barra baixa mostra o que fazer, quanto falta para puxar e o quanto a linha aguenta. O peixe vira ouro no servidor (`POST peixe`, que confere espécie, tamanho, hora, estar na Vila e um intervalo), o maior de cada espécie vai para a ficha (`peixes`, conferido em `conferirFicha`) e o maior do grupo vira o recorde da campanha (nome do herói e tamanho), que o pescador mostra. Desenho 2D de cada peixe, das tralhas, da boia, da vara e do pescador em `arte.js`. |
| 31 | **Casa do grupo na Vila** (pedido do usuário em 2026-12-09). | Entrar pela porta a oeste da praça, ver o quarto, a sala com lareira e a sala dos troféus; Usar num canto, comprar um móvel e ver o ouro baixar; um amigo ver o mesmo móvel; comprar a cama e dormir nela. | 🔶 pronto para testar. O bloco de fachada a oeste da praça virou a casa (por fora, igual), com três cômodos de tábua e vigas, `casa` e `segura`. Sete cantos `movel` com 3 ou 4 opções cada, de 100 a 20000 de ouro (`tabelas.php`, `casa`). Quem compra paga do próprio ouro; o servidor (`POST movel`, numa transação) confere o preço e o ouro, e o móvel fica no estado da campanha, que os amigos recebem pelo `api/mundo`. A cama enche vida, mana e mercenários. O que está dentro fica num grupo escondido com o herói longe, e de longe a porta aparece fechada (`public/js/casa.js`). |
| 32 | **Troféus e aquário** (pedido do usuário em 2026-12-09). | Na Sala dos Troféus, ver a miniatura de cada Guardião vencido pelo grupo no pedestal dele (3D, ou o desenho no modo simples); ver no aquário da sala os peixes recordes do grupo nadando. | 🔶 pronto para testar. 11 pedestais com `trofeu=` (Ato 1 e Ato 2), a miniatura girando com a animação do modelo de `monstros3d.js`, ou o desenho 2D no modo simples (troca junto com o resto). O aquário é um vidro azul em cima de um móvel, com um peixe de cada recorde do grupo, maior quanto maior o recorde, indo e voltando. Ficam de fora (para depois): jogos da taverna e baú compartilhado. |
| 30–32 (ajustes) | **Ajustes do usuário** (2026-12-09): placas em cima das portas, casa com o dobro do tamanho e uma sala só de troféus, pescaria como no Minecraft (só acertar o momento, sem briga) e móveis e pedestais também em 3D. Substitui a briga com o peixe descrita no marco 30. | Ler as placas, andar pela casa nova, pescar com um toque na hora certa e trocar "Desenho" entre 3D e 2D no menu. | 🔶 pronto para testar. A Taverna mudou para o sul, a leste da estrada, para a casa crescer sem mudar o tamanho do mapa. Usa o 3D de `objetos3d.js` e `mao3d.js`. |
| 33 | **Ponte do píer** (pedido do usuário em 2026-12-10: dava uma volta para chegar na pescaria). | Da rua, atravessar a ponte entre os dois lampiões e estar no píer em poucos passos. | 🔶 pronto para testar. Ponte de tábua sobre o fosso (11–12, linha 4), o píer maior (sala `K`, 13×4) com banco, flores e dois lampiões na entrada. |
| 34 | **Casa com tudo à venda** (pedido do usuário em 2026-12-10). | Entrar na casa nova, ver as plaquinhas com o nome e o preço, comprar alguns móveis e vê-los no lugar nos três desenhos. | 🔶 pronto para testar. 13 cantos novos (20 ao todo, de 80 a 30000 de ouro). Canto vazio mostra a plaquinha (não atrapalha a passagem), com o nome e a faixa de preço nas 3 mais perto; o botão Usar diz "comprar" ou "trocar". Tudo que a casa vende ganhou o 3D detalhado (`public/js/objetos-detalhados3d.js`). Quem já tinha móveis continua com eles. |
| 35 | **Livro dos Monstros e Livro dos Pets** (pedido do usuário em 2026-12-10). | Na Sala dos Troféus, Usar (F) em cada livro, folhear, ver silhuetas e, depois de vencer um bicho ou ganhar um pet, a figura 3D girando com as anotações. | 🔶 pronto para testar. `public/js/livros.js`: capa com índice por ala, 2 bichos por página no PC (1 no celular), uma folha dupla dourada para cada Guardião; nos pets, como conseguir cada um. Descoberto: a conta de vencidos da ficha (desde o marco 21) ou o Guardião da ala já vencido; pet, o que o herói tem. As moradas vêm das alas (`api/tabelas`, `moradas`). Cada herói vê o próprio livro. |
| 36 | **Quintal dos pets** (pedido do usuário em 2026-12-10). | Comprar dois pets, ver o primeiro no quintal, olhar para ele (nome e o que faz), apertar Usar e os dois trocarem. | 🔶 pronto para testar. Quintal cercado de grama ao lado da Sala (porta nova em 9,22, placa "Quintal", e um portãozinho que dá para a praça). As cercas vazadas (esta e a da Horta) viraram uma fileira só. Os pets do herói que não estão com ele passeiam ali nos três desenhos; olhando para um, aparece o nome e a habilidade; Usar (F) leva ele, e o que estava com você fica no quintal. O servidor nunca apaga um pet que o herói já tem. Cada um vê os próprios pets. |
| 55 | **Arena dos Desafios** (pedido do usuário em 2026-12-12). Os números 37 a 54 estão propostos em `historia-fases.md`. | Com o Rei das Gosmas vencido, falar com o organizador na Vila, escolher dificuldade, monstros e chefes, lutar todas as ondas e voltar pelo cristal; com dois aparelhos, os dois na mesma onda, um levantando o outro. | 🔶 pronto para testar. `src/Arena.php`, `src/mundo/ala1000.txt`, `public/js/arena.js`, números em `tabelas.arena`. Jogado num navegador sem janela do começo ao fim (um herói); falta o usuário conferir no celular, com dois aparelhos e nos três desenhos. |
| 20 (parte) | **Dar ouro e itens a um amigo** (pedido do usuário em 2026-12-08, adiantado do marco 20). | Na mochila, dar ouro e um item para um amigo na mesma ala, e o amigo receber com o aviso de quem deu. | 🔶 pronto para testar. Na mochila, com um amigo na ala, aparece "Dar a um amigo": quem recebe (se houver mais de um), ouro em 10, 50, 100 ou 500, e "Dar" ao lado de cada item. O evento `presente` em `Mundo::consultar` passa o ouro na hora (só o que o herói tem) e guarda o item, conferido com `conferirItem`, em `presentes` da campanha até o amigo consultar (até 50 esperando). Só a consulta regular do jogo leva os presentes (`presentes: true`), porque a da troca de ala e a de sair não leem a resposta. Falta do marco 20: ressuscitar o amigo. |

## 13. Depois da história

- **Final:** vencer Malvar mostra o castelo aceso e os créditos, e grava no placar o tempo total e os heróis.
- **Catacumbas:** uma porta na Vila leva a andares montados ao acaso com peças das alas, cada vez mais difíceis e sem fim. O placar grava o andar mais fundo.
- **A história não é infinita.** As Catacumbas são o que fica infinito, para quem quer continuar.

### 13.1 Plano do pós-jogo (decidido em 2026-12-08)

Quando Malvar cai, o grupo tem hoje só as Catacumbas.

**Decidido com o usuário (2026-12-08):** o Ato 2 vem direto depois dos marcos abaixo. Catacumbas com chefes e Pesadelo ficam para depois do Ato 2, se ainda fizerem falta: são um modo diferente de jogo e não precisam vir antes. Antes do Ato 2 entram as ideias que o usuário escolheu, nesta ordem (cada uma um marco, com o "pronto quando" em §12):

| # | Marco | O que é |
|---|---|---|
| 17 | **Equipamento completo e relíquias** | Quatro peças novas além da arma e da armadura: botas, calça, luvas e anel, cada uma com o seu bônus (velocidade, defesa, rapidez no ataque, vida e mana). Cada Guardião vencido dá uma relíquia única, com um bônus próprio, equipada num espaço só dela. |
| 18 | **Monstros elite, pets que crescem e bônus de grupo** | 1 em cada 20 monstros nasce elite: dourado, maior, mais forte, com mais XP e item garantido. O pet fica adulto depois de vencer bastante monstro junto com o herói (maior e mais forte). Cada classe diferente na ala dá XP a mais para todos. |
| 19 | **Mapa da ala e contador de segredos** | Uma tecla e um botão abrem a planta da parte da ala já vista, com santuários, portas e os segredos achados; a pausa mostra "segredos 2/3, baús 7/9" por ala. |
| 20 | **Ressuscitar o amigo e troca de itens** | Segurar Usar perto do amigo caído o traz de volta com parte da vida, em vez de ele voltar ao santuário. Dar um item da mochila (e ouro) para um amigo na mesma ala: já feito, ver §12. |
| 21 | **Moradores com missões e dia e noite na Vila** | Missões em várias partes, contadas pelos moradores (a Dora e os pergaminhos da Pedra, o Pipo e os brinquedos perdidos), com prêmios únicos. A Vila passa por manhã, tarde e noite, com vaga-lumes e uma vendedora noturna. |


**Ato 2: A Vingança de Malvar (marcos 24 a 28; revisto pelo usuário em 2026-12-09).** Malvar fugiu do tamanho de um rato e quer crescer de novo com os quatro **Espelhos da Vaidade**. Uma carta pregada na estrada ao sul da Vila (que abre com a Chave das Catacumbas, de vencer Malvar) começa a caçada. Cada chefe guarda um Espelho, que abre o lugar seguinte; o último lugar pede os quatro. Pedidos do usuário nesta revisão: nomes de chefe no estilo do Ato 1 (nada infantil), lugares bem diferentes entre si (o circo virou um formigueiro), armadilhas em poucos lugares escolhidos de cada mapa e um enxame de dezenas de formigas.

| # | Ala | Lugar | Monstros novos | Chefe | Como é a luta | Destrava |
|---|---|---|---|---|---|---|
| 24 | 1001 | **Mata Profunda**: rio com ponte e vau, moinho, colmeia, toca e a clareira de raízes (3 alavancas abrem o portão) | Cogumelo Saltitante, Lobinho de Folha, Abelha Gorducha | **Carvalho Ancião**, guardião da mata, acordado por um feitiço | Raízes brotam do chão com aviso; na metade, castanhas em arco e lobinhos. Fogo dói mais | Espelho Verde; o pet Esquilo Ligeiro (+30% de ouro) na Tratadora |
| 25 | 1002 | **Lago Espelhado**: vila de pescadores sobre pontes de tábua | caranguejo, sapo, peixe-voador | **Kraken de Cristal** | Tentáculos saem da água com aviso; cortar os tentáculos o deixa exposto; jatos de água | Espelho Azul |
| 26 | 1003 | **Formigueiro Real**: túneis de terra, câmaras e a Câmara da Colônia | formiga operária (em enxames de dezenas), formiga soldado, besouro | **Imperatriz das Formigas** | Chama ondas de formigas; ácido em arco; na metade, cava e reaparece | Espelho Dourado |
| 27 | 1004 | **Picos Gelados**: neve, gelo, ponte de corda e cavernas de cristal | cabra-montesa (investida), morcego de cristal, urso de gelo | **Dragão do Inverno** | Sopro de gelo em leque, voo com chuva de gelo; braseiros acesos o enfraquecem | Espelho Branco |
| 28 | 1005 | **Torre dos Espelhos**: a fortaleza de vidro roxo do Malvar, a subida e o topo (pede os quatro Espelhos) | reflexo, gárgula, armadura espelhada | **Malvar, o Magnífico** (gigante) | Pisa com onda de choque e faz a Pose nos espelhos; no fim encolhe e foge correndo | Fim do Ato 2 e o placar |

Técnico (feito no marco 24):
- **Números das alas:** o Ato 2 vai de 1001 a 1005 (`Ala::MAX_ALA` = 1005); as Catacumbas ficam de 7 a 999 (`Catacumbas::ULTIMA`).
- **Chefes:** o roteiro de cada um fica em `public/js/chefes2.js` (o `combate.js` chama `criarChefe2`), com os números em `tabelas.php` (`guardioes`).
- **Armadilhas:** o objeto `armadilha x,y` (espinhos que sobem e descem, `armadilha` em `tabelas.php`), poucas por mapa e em lugares de propósito.
- **Nível:** o teto sobe para 30 (`nivelAgora` e `nivelMaximo`).
- **Monstros:** cada um com desenho 2D e modelo 3D (`docs/visual.md`). **Cada lugar tem o seu documento** em `docs/alas/` antes da grade.

**Para depois do Ato 2, se fizer falta:** Catacumbas com um Guardião Sombrio a cada 5 andares, andares especiais e desafio semanal; o Pesadelo (o castelo de novo, 10 níveis acima, nível 30 e itens Míticos); conquistas na ficha.

**Progressão nova (decisão do usuário em 2026-12-10, ainda não implementada):** nível 20 no fim do Ato 2, perto de 45 ao chegar ao Ato 4, máximo 60, sem teto por Guardião (a tela mostra o nível recomendado); Ato 3 com 5 fases; poderes até o fim, usando 5 por vez; sem limite de defesa por Vigor, com redução por fórmula; heróis salvos ficam como estão. Detalhes em `historia-fases.md` e `balanceamento.md` §7.

**Rei das Sombras gigante (decisão do usuário em 2026-12-12, ainda não implementada):**
- O Rei tem **4 a 5 vezes a altura do herói**.
- A última fase (3005, Trono das Sombras) é bem alta, como um castelo grande: o herói tem que **se sentir pequeno** lá dentro.
- O Rei **anda e se mexe devagar**, mas os golpes são **grandes e fortes, de área**.

**Vídeos de história (decisão do usuário em 2026-12-14, ainda não implementada):**
- Um vídeo no **início do jogo** e um a cada **Guardião vencido pela primeira vez**, contando a história.
- Tem que ser **bonito e fluido**, com **no máximo 60 segundos**.
- Proposta: cena desenhada pelo próprio jogo (sem arquivo de vídeo), nos três desenhos, com barras de cinema, fala embaixo e botão Pular. Cada cena é um roteiro curto (câmera, atores, falas) em `public/js/cena.js`.
- Primeiro protótipo: o fim da fase 1 do Ato 1 (Rei das Gosmas), **aprovado pelo usuário** em 2026-12-14. Rever sem lutar: `?ala=1&cena=rei-gosmas`.
- Também uma cena **ao chegar** no Guardião. O roteiro de todas, até o fim do Ato 2, está em `docs/videos.md`.
- Combina com o marco 39 (caixa de fala, cartões e textos).

**Ideias para avaliar (2026-12-14; o usuário gostou, nenhuma virou marco):**
- Profissões: horta, coleta de ervas e minérios, cozinha (peixe e horta viram comida com bônus), alquimia, oficina de móveis e brinquedos.
- Coleções: montarias, brinquedos, guarda-roupa (aparência de um item, atributos de outro), arqueologia, conquistas com título.
- Explorar: pontos de vista com a câmera passeando, mapas do tesouro, bichos raros.
- Vila: feira itinerante, corridas, amizade com moradores, corrida de pets, festas do ano (Natal), jogo da taverna.
- Em grupo: **Obra da Vila** (todos juntam material e a Vila muda), banquete, mural de fotos, baú do grupo, recados e gestos rápidos.
- Pacote sugerido, nesta ordem: coleta, horta, cozinha, Obra da Vila.

## 14. Problemas e riscos

- **Tamanho:** é de longe o maior jogo do projeto, maior que todos os outros juntos. O plano só funciona fase a fase.
- **Desempenho:** 3D no celular. A resolução baixa, a ala juntada em poucas peças e quase nenhuma luz de verdade devem bastar, mas **só o protótipo da fase 1 confirma**.
- **iPhone:** não tem tela cheia nem trava de orientação no navegador. Ele depende de o app estar instalado e de a pessoa girar o celular.
- **Cooperativo imperfeito:** cada um vê o monstro andar diferente. Entre família funciona, mas não é como um jogo online de verdade. O passo seguinte seria um servidor com WebSocket.
- **Mirar no touch é difícil:** a mira assistida é obrigatória, e os ataques dos monstros têm aviso.
- **Ficar igual às referências:** o three.js desenha diferente do raycaster das imagens. O marco 2 compara lado a lado com `estilo-a-salao.png` antes de seguir.
- **Arte:** muitos sprites, com animações de andar, atacar e cair, cerca de 9 desenhos de monstro, 6 chefes, moradores e a arma na mão de cada classe. Eles são desenhados em código, e pintar o mesmo monstro na cor da ala poupa boa parte. Se ficar fraco, uma alternativa é usar pacotes de arte livres (CC0), escolhidos pelo usuário.
- **Qualidade das alas:** a IA escreve, e o teste e a página da planta conferem. O usuário joga e pede ajustes. Cada ala pode levar algumas rodadas de ajuste.
- **Equilíbrio:** tempo real, 4 classes, níveis e cores. Todos os números ficam em `tabelas.php`, para ajustar jogando.
