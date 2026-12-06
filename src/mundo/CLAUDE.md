# Regras ao mexer nas alas (`src/mundo/`)

- Formato: `docs/alas/formato.md`. Conteúdo de cada ala: `docs/alas/alaN-*.md`. Visual: `docs/visual.md` e `docs/referencias/alaN-*.png`.
- Uma ala é escrita **uma vez, à mão pela IA**, seguindo o documento dela. Nunca gere a grade com sorteio nem com script de geração. Um script que só ajuda a conferir (contar, desenhar) pode.
- Escreva primeiro a planta em blocos (salas e corredores), depois a grade, depois a decoração sala por sala e por fim os objetos de jogo.
- Toda sala tem luz, alguma coisa na parede e alguma coisa no chão. Salas grandes têm um marco visível de longe.
- Depois de qualquer mudança: `php tests/run.php` e a planta em `localhost:8090/webrpg/ferramentas/planta.php?ala=N`.
- Ao mudar uma ala que já está em jogo, posições de monstros e baús salvas nas campanhas podem ficar em parede: o leitor deve ignorar objetos salvos que caíram fora do chão.
- Números (vida, dano, XP) não ficam aqui: ficam em `tabelas.php`.
