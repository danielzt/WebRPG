# Balanceamento dos Atos 1 e 2: nível e build por fase

Avaliação feita em 2026-12-10, com os números de `src/mundo/tabelas.php` e as alas daquela data. É um retrato: se a XP, os monstros ou os itens mudarem, as tabelas precisam ser refeitas. Nada no jogo foi alterado.

## 1. Resumo

1. **Até a ala 4 a progressão funciona.** O herói chega aos Guardiões perto do nível deles.
2. **Da ala 5 em diante falta XP.** Matando tudo uma vez, sozinho, o herói enfrenta o Cavaleiro (nível 19) no 12 e o Malvar do Ato 2 (nível 30) no 20. Termina o jogo no 21, com o teto em 30.
3. **O build intermediário pesa muito da ala 2 em diante.** Sem itens, as lutas duram de 2 a 6 vezes mais.
4. **O Vigor pode deixar o herói quase imortal.** Cada ponto tira 2% do dano, sem teto. Com 50 pontos, todo golpe tira só 1 de vida. Um Guardião que põe tudo em Vigor chega lá no nível 21.

## 2. Nível por fase

"Recomendado" é o Guardião menos 2 níveis, menos nas fases 1 e 2 (0 e 1 a menos). Com 2 níveis a menos o herói bate 20% a menos e leva 20% a mais. "Hoje" é o que a simulação dá.

| Ato | Fase | Monstros | Guardião (nv) | Recomendado no Guardião | Hoje, matando 100% | Hoje, matando 60% |
|---|---|---|---|---|---|---|
| 1 | 1 · Pátio e Jardins | 1–4 | Rei das Gosmas (4) | 4 | 5 | 4 |
| 1 | 2 · Cozinhas e Adegas | 4–7 | Cozinheiro de Pedra (7) | 6 | 7 | 6 |
| 1 | 3 · Biblioteca e Torre | 7–11 | Grimório Vivo (11) | 9 | 9 | 7 |
| 1 | 4 · Subterrâneo | 11–14 | Rainha Aranha (14) | 12 | 11 | 9 |
| 1 | 5 · Salões Reais | 15–18 | Cavaleiro de Ônix (19) | 16 | **12** | **11** |
| 1 | 6 · Sala do Trono | 20 | Malvar (20) | 18 | **13** | **12** |
| 2 | 1001 · Mata Profunda | 20–22 | Carvalho Ancião (22) | 20 | **15** | **13** |
| 2 | 1002 · Lago Espelhado | 22–24 | Kraken de Cristal (24) | 22 | **16** | **14** |
| 2 | 1003 · Formigueiro Real | 24–26 | Imperatriz das Formigas (26) | 24 | **17** | **16** |
| 2 | 1004 · Picos Gelados | 26–28 | Dragão do Inverno (28) | 26 | **19** | **17** |
| 2 | 1005 · Torre dos Espelhos | 28–30 | Malvar, o Magnífico (30) | 28 | **20** | **18** |

Para chegar ao recomendado hoje é preciso refazer alas (os monstros renascem em 30 minutos), cumprir missões e pedidos ou jogar as Catacumbas. O nível 30 pede 171 mil de XP; uma passada pelas 11 fases, com os Guardiões, dá cerca de 60 mil.

## 3. Build intermediário

### 3.1 Pontos, por classe

Meio a meio, um ponto em cada por nível. No nível N: principal = N + 6, segundo = N + 5. Isso basta para usar qualquer item do nível do herói.

| Classe | Pontos | Armadura | Peças |
|---|---|---|---|
| Guerreiro | Força e Vigor | Cota de Malha | Botas de Ferro, Calça Acolchoada, Manoplas, Anel de Rubi |
| Guardião | Vigor e Força | Cota de Malha | Botas de Ferro, Calça Acolchoada, Manoplas, Anel de Rubi |
| Arqueiro | Agilidade e Vigor | Gibão de Couro | Botas Leves, Calça de Couro, Luvas de Couro, Anel de Rubi |
| Mago | Inteligência e Vigor | Manto Encantado | Calça Acolchoada, Anel de Rubi (botas e luvas pedem Força ou Agilidade) |

Em todas: arma **Incomum**, tudo **+1** no Ferreiro, peças comuns ou melhores e **Encanto de Fogo**. A loja vende tudo isso.

### 3.2 Por fase

| Fase | Nível | Itens (nv) | Relíquia | Pet sugerido | Habilidades novas (Guerreiro, Guardião, Arqueiro) |
|---|---|---|---|---|---|
| 1 | 4 | 4 | nenhuma | nenhum | 1ª e 2ª |
| 2 | 6 | 6 | Coroa Torta do Rei | Vaga-lume (nv 3) | 3ª |
| 3 | 9 | 9 | Colher de Pau | Raposinha (nv 5) | 4ª e 5ª |
| 4 | 12 | 12 | Colher de Pau | Coruja (nv 8) ou Tartaruguinha (nv 11) | 1ª melhorada |
| 5 | 16 | 16 | Fio de Seda | Tartaruguinha | 2ª e 3ª melhoradas |
| 6 | 18 | 18 | Espora de Ônix | Tartaruguinha | 4ª melhorada |
| 1001 | 20 | 20 | Bigode do Malvar | Lobinho (nv 17) ou Dragãozinho (nv 20) | 5ª melhorada |
| 1002 | 22 | 22 | Bigode do Malvar | Dragãozinho | |
| 1003 | 24 | 24 | Bigode do Malvar | Dragãozinho | |
| 1004 | 26 | 26 | Bigode do Malvar | Fênix (nv 25) | |
| 1005 | 28 | 28 | Bigode do Malvar | Fênix | |

O Mago libera em outros níveis: 1, 3, 4, 5, 7, 8, 9 e 10.

**Ouro:** trocar as 6 peças, pôr +1 e encantar custa de uns 760 (fase 1) a 3.900 (fase 1005). No nível de hoje, cada fase rende de 550 a 3.200. Dá para renovar o equipamento a cada duas fases; os pets caros pedem repetir fases.

### 3.3 A luta com o Guardião

Cada célula: **segundos para vencer / golpes que o herói aguenta**. Só o ataque básico, sem parar e sem errar; sem habilidades, poções, pet nem mercenário. A luta de verdade demora mais (esquivas, fases, Pose, proteção do Kraken): use os números para comparar, não como duração.

**No nível recomendado, com o build:**

| Fase | Guerreiro | Guardião | Arqueiro | Mago |
|---|---|---|---|---|
| 1 | 4 / 12 | 8 / 12 | 5 / 10 | 7 / 10 |
| 2 | 11 / 13 | 20 / 14 | 12 / 11 | 17 / 11 |
| 3 | 11 / 21 | 19 / 23 | 10 / 16 | 16 / 16 |
| 4 | 10 / 25 | 18 / 26 | 9 / 18 | 15 / 17 |
| 5 | 11 / 34 | 20 / 36 | 9 / 22 | 18 / 19 |
| 6 | 10 / 48 | 18 / 51 | 7 / 30 | 16 / 26 |
| 1001 | 11 / 54 | 19 / 57 | 7 / 41 | 16 / 32 |
| 1002 | 12 / 58 | 21 / 61 | 7 / 48 | 18 / 35 |
| 1003 | 12 / 62 | 22 / 66 | 8 / 54 | 19 / 39 |
| 1004 | 13 / 68 | 23 / 73 | 8 / 59 | 20 / 44 |
| 1005 | 15 / 70 | 26 / 75 | 9 / 61 | 23 / 48 |

**No nível de hoje, com o build:**

| Fase | Guerreiro | Guardião | Arqueiro | Mago |
|---|---|---|---|---|
| 1 | 4 / 14 | 7 / 15 | 4 / 12 | 6 / 12 |
| 2 | 9 / 17 | 16 / 18 | 9 / 13 | 14 / 13 |
| 3 | 11 / 21 | 19 / 23 | 10 / 16 | 16 / 16 |
| 4 | 12 / 20 | 22 / 21 | 12 / 14 | 19 / 14 |
| 5 | 38 / 15 | 67 / 16 | 33 / 10 | 58 / 10 |
| 6 | 41 / 17 | 73 / 18 | 35 / 12 | 63 / 11 |
| 1001 | 41 / 26 | 73 / 27 | 32 / 16 | 63 / 14 |
| 1002 | 48 / 24 | 85 / 25 | 36 / 16 | 73 / 13 |
| 1003 | 52 / 23 | 92 / 24 | 37 / 15 | 79 / 13 |
| 1004 | 53 / 25 | 94 / 26 | 34 / 18 | 81 / 14 |
| 1005 | 63 / 22 | 112 / 23 | 40 / 17 | 96 / 13 |

## 4. O que isso quer dizer para a jogabilidade

- **Degrau na ala 5.** A luta fica três vezes mais longa que a da ala 4. É o ponto onde uma criança pode travar.
- **No nível certo, é muito difícil cair para um Guardião** (30 a 75 golpes no fim), por causa do Vigor. Hoje a falta de XP esconde isso. Subir a XP sem limitar o Vigor deixa o jogo fácil.
- **Guardião (classe)** demora quase o dobro do Guerreiro, sozinho. Em grupo isso pesa menos.
- **Arqueiro** é o mais rápido para vencer no fim; a Agilidade deixa de acelerar o ataque aos 25 pontos.
- **Mago** é o mais frágil no fim, e fica sem botas nem luvas.

## 5. Sugestões (não aplicadas, a decidir)

1. **Teto na defesa por Vigor** (por exemplo 50%). Fazer antes de mexer na XP.
2. **Curva de XP:** `xpPorNivel` de 20 para 8 (um número em `tabelas.php`). Matando tudo, o herói chegaria aos Guardiões nos níveis 6, 9, 11, 14, 16, 17, 19, 20, 22, 24, 26: alcança o recomendado até a ala 5 e ainda fica de 1 a 2 abaixo da ala 6 em diante.
3. **Para fechar o Ato 2:** dar mais XP nas alas 1001–1005, ou baixar o nível dos monstros e Guardiões de lá para terminar em 28.

## 6. Como foi calculado

Simulação com o leitor de alas do jogo: monstros com o bando de 3 e os elites, o enxame do Formigueiro, a XP reduzida ou aumentada pela diferença de nível, mortos do nível mais baixo para o mais alto. Herói sozinho.

Ficaram de fora: missões (cerca de 1.050 de XP no total), pedidos do mural, ajudantes chamados pelos Guardiões, monstros que renascem, bônus de grupo (+5% por classe diferente) e Catacumbas. Nada disso foi conferido jogando. O comentário de 2026-12-08 em `tabelas.php` (herói no nível 11 na ala 4) bate com a simulação.

## 7. Progressão decidida (2026-12-10), ainda não implementada

**Atualização de 2026-12-10, que vale sobre o que está abaixo nesta seção:**

- **Sem teto de nível por Guardiões vencidos:** só se mostra o nível recomendado.
- **Sem limite de defesa por Vigor** (e sem o `defesaMax` da defesa): Defesa = 2 × Vigor + 100 × defesa dos itens; redução = Defesa / (Defesa + 5 × (nível do monstro + 10)).
- **Ato 3 com 5 fases**, não 6. Níveis dos Guardiões e vida dos chefes em `historia-fases.md`.

Substitui as sugestões da seção 5. As seções 1 a 4 descrevem o jogo como está hoje.

### 7.1 Decisões do usuário

- Continuar ganhando poderes depois do Ato 1, usando só 5 por vez.
- No máximo 5 a 6 fases por ato.
- Nível 20 no fim do Ato 2, chegar ao Ato 4 perto do 45 e teto 60. Isso substitui o "Ato 3 até o 30".
- Guardiões de nível mais baixo e mais fortes.
- Teto de nível por Guardiões vencidos; a XP que passar fica guardada: **sim**.
- Heróis já salvos **ficam como estão**.

### 7.2 Níveis por ato

| Ato | Fases | Níveis | Por fase | Teto ao vencer cada Guardião | Nível do Guardião |
|---|---|---|---|---|---|
| 1 | 6 | 1 → 12 | 1 a 2 | 3, 5, 7, 9, 11, 12 | 3, 5, 7, 8, 10, 11 |
| 2 | 5 | 12 → 20 | 1 a 2 | 14, 15, 17, 18, 20 | 13, 14, 16, 17, 19 |
| 3 | 6 | 20 → 44 | 4 | 24, 28, 32, 36, 40, 44 | 23, 27, 31, 35, 39, 43 |
| 4 | 5 | 44 → 60 | 3 a 4 | 47, 50, 53, 56, 60 | 46, 49, 52, 55, 59 |

O Ato 3 passa dos 2 a 3 níveis por fase: é o preço de ficar em 6 fases ("pode passar um pouco").

### 7.3 Proposta de como fazer

- **Antes de tudo:** teto de 40% na defesa por Vigor e `defesaMax` dos itens de 0,6 para 0,45.
- **XP do nível n para o n+1:** `130 × n` (hoje `20 × n²`). Cada fase do Ato 3 precisa dar uns 16.400 de XP e cada fase do Ato 4 uns 21.400 (no Ato 2, uns 3.200).
- **Habilidades:** 10 por classe até o 20 (níveis 1, 2, 3, 5, 7, 9, 12, 14, 17, 20), 5 espaços, troca na ficha. Mais 2 no Ato 3 (25 e 35), mais 3 no Ato 4 (50, 55, 60) e um 6º espaço no 45.
- **Guardiões:** mais vida e dano. Os números precisam de nova simulação.
- **Monstros acima do nível 20:** mais vida, senão caem com um golpe (o dano do herói cresce mais rápido que a vida deles).

### 7.4 Em aberto

- **Heróis salvos acima do novo teto** mantêm o nível e não sobem até o teto passar deles. Nas fases abaixo, eles ficam fortes demais; é o efeito aceito de deixá-los como estão.
- **Itens** também se esgotam cedo. Sugestão ainda não avaliada: uma raridade nova por ato.
- **Controle:** hoje as magias 7 e 8 do Mago não têm botão (os 5 espaços resolvem).
