# Instruções para agentes

## O projeto

RPG de ação cooperativo em 3D, com visual pixelado (estilo "Aventura 16-bit"). Roda no navegador do **celular deitado** (toque) e do **PC** (teclado). O nome do jogo é **Castelo Lume** (confirmado pelo usuário em 2026-12-09; "WebRPG" é só o nome do repositório).

**Antes de mexer em qualquer coisa, leia:**
1. `docs/plano.md`: o todo, as decisões e os marcos (§12)
2. `docs/visual.md`: a direção de arte. O jogo tem que ficar igual às imagens de `docs/referencias/`.
3. Se for mexer numa ala: `docs/alas/README.md`, `docs/alas/formato.md` e o documento daquela ala

- **Tecnologia:** PHP 8.2+ com SQLite (PDO) no servidor, API JSON e polling HTTP (sem WebSocket). No cliente, JS puro (ES modules), sem build e sem npm. O three.js fica numa pasta com a versão fixa em `public/vendor/three/`.
- **Endereço:** `verticegames.com/webrpg/`. O Family Games (repositório `danielzt/FamilyGames`, em `Z:\Dev\Repos Games\FamilyGames`) só tem um link para cá. Peças pequenas dele (Db, ApiError, roteador da API, helper `h()`) são **copiadas** e adaptadas, não compartilhadas.
- **Senha:** o jogo pede a senha fixa `zana`, conferida no servidor.

## Como trabalhar (um marco por vez)

- O jogo é grande. Trabalhe **um marco de `docs/plano.md` §12 por vez**, e não comece o seguinte sem o usuário conferir o "pronto quando" do atual.
- Dentro de um marco, faça um sistema de cada vez e teste antes de juntar (por exemplo: o leitor de ala com o teste dele, depois a montagem 3D).
- Ao terminar um marco, atualize a coluna **Status** da tabela de `docs/plano.md` §12.
- Ao terminar, diga ao usuário como conferir: o comando do teste, a URL e o que olhar.
- Se uma decisão do plano não funcionar na prática, pare e pergunte ao usuário. Não troque de caminho sozinho (por exemplo, trocar o three.js por outra coisa).
- Decisões novas do usuário vão para `docs/plano.md`, na seção certa.

## Arquitetura e convenções

- **Nomes em português**, no código e nos arquivos (`ala`, `heroi`, `monstro`, `santuario`), como no Family Games. Termos técnicos consagrados continuam em inglês (`tick`, `token`).
- **Cliente:**
  - `public/js/` tem um arquivo por sistema (`mundo3d.js`, `combate.js`, `controles.js`, `arte.js`, `telas.js`).
  - O combate roda no cliente a 60 fps. O servidor só guarda o mundo e soma os danos (cooperativo opção A, `plano.md` §9).
- **Controles:** toque e teclado passam pela **mesma interface** em `controles.js` (andar, girar, atacar, habilidade 1 e 2, poção, usar, esquiva, ajuda). O resto do jogo nunca lê tecla nem toque direto.
- **Arte:**
  - Texturas e sprites são desenhados em código em `arte.js`, a partir das funções de `docs/referencias/cena-referencia.dc.html`.
  - Texturas de 32×32 com `NearestFilter`. Monstros pintados com a cor da ala.
  - **PREMISSA (decisão do usuário em 2026-12-10): tudo que for criado de novo no mundo (monstro, Guardião, pet, morador, móvel, objeto, item que aparece na cena) é feito nos três desenhos: 2D, 3D simples e 3D detalhado** (menu "Desenho"). Não está pronto com um deles faltando. Onde fica cada um:
    - **2D** (modo simples): o desenho de mesmo nome em `arte.js` (`SPRITES`).
    - **3D simples:** monstros e pets em `monstros3d.js` (`MODELOS`); moradores, móveis e objetos em `objetos3d.js` (`OBJETOS`, criados por `mundo.criarObjeto`).
    - **3D detalhado:** monstros e pets em `inimigos3d.js`; moradores em `gente3d.js`. Móveis e objetos em `objetos-detalhados3d.js` (os antigos que não estão lá ficam no 3D simples até o usuário pedir).
    - Os modelos usam as letras da paleta do desenho 2D, para a cor da ala pintar os três. A mão e o que ela segura têm `mao3d.js` e o 2D.
    - Os testes cobram os três nos monstros, pets e moradores (`tests/js/monstros3d.test.mjs`, `inimigos3d.test.mjs`, `gente3d.test.mjs`); ver `docs/visual.md`.
- **Alas:**
  - texto em `src/mundo/alaN.txt`, lido por um único leitor (`src/mundo/Ala.php`)
  - o cliente recebe a ala pronta em JSON pela API
  - **as alas nunca são geradas ao acaso**
- **Números do jogo** (vida, dano, XP, preços, tempos) ficam todos em `src/mundo/tabelas.php`, nunca espalhados.
- **Servidor:** toda gravação numa transação (`Db`). Erros de regra viram `ApiError` com mensagem em português.
- **Tom:** monstros fofos, sem sangue, nada de conteúdo sexual, nada sombrio demais. Aventura com coração, humor de vez em quando; Malvar tem um motivo que dá para entender (`docs/historia.md`).

## Gestão (área escondida): conferir a cada mudança no jogo

**Decisão do usuário em 2026-12-10: se mudar algo no jogo, confira a Gestão.** Ela vê e edita todos os heróis e jogos (`docs/plano.md` §11.4). Arquivos: `src/Gestao.php`, `public/js/gestao.js` e `tests/gestao.php`.

- **Aparece sozinho** (vem das tabelas): classe, item, raridade, encanto, pet, relíquia, missão, Guardião, ala pronta e chave escrita numa ala. Mesmo assim, abra a tela e confira que ficou certo.
- **Precisa mexer à mão:**
  - campo novo na ficha do herói: pôr na tela do herói (`Campanhas::conferirFicha` descarta o que não conhece, e a Gestão grava por ela)
  - espaço de equipamento novo: `NOME_ESPACO` em `gestao.js`
  - atributo novo: `ATRIBUTOS` em `gestao.js` e o piso em `Gestao::salvarHeroi`
  - dado novo do jogo (`campaigns.state` ou tabela nova): decidir se entra na tela do jogo e no "Zerar" (`Gestao::mundo`)
  - tabela nova ligada a um herói: apagar e duplicar herói (`Gestao`)
- A Gestão não aparece em nenhum menu, botão ou aviso do jogo: só abre digitando o código no campo "código do outro aparelho". Mantenha assim.

## Testes

- **No PC é Docker; em produção, PHP nativo** (`docs/deploy.md`). Suba com `docker compose up -d` e abra <http://localhost:8090/webrpg/>.
- `docker compose exec web php tests/run.php` (ou `php tests/run.php` onde houver PHP) roda tudo: as regras e o teste das alas (`docs/alas/formato.md` §5).
- `node --test tests/js` roda os testes unitários do JS (itens, loja, pedidos, desenhos, habilidades). Pede o Docker no ar, porque lê as tabelas de `localhost:8090`.
- Rode depois de qualquer mudança em `src/` ou numa ala. Lógica nova não trivial ganha um teste pequeno.
- Mudança visual: compare com a imagem de referência da ala e diga ao usuário o que conferir na tela.

## Como trabalhar com o git

- Faça as mudanças direto na pasta principal do projeto. Não use worktree.
- Deixe as mudanças sem commit na pasta principal, para o usuário testar.
- Só faça commit quando o usuário pedir, e sempre direto no `main`. Não crie branch, a menos que o usuário peça.
- Deploy: só quando o usuário pedir. O jeito de publicar ainda não foi montado: vai seguir o modelo do Family Games (`docs/deploy.md` de lá) e é parte do marco 0.
