# Castelo Lume: fases, números e marcos

Proposta de 2026-12-10, **para o usuário avaliar**. A narrativa completa está em `historia.md` e vale sobre este arquivo: no final, o Rei das Sombras é Aurel, o primeiro rei, e Malvar fica no Poço como guardião. Nada disto está no jogo. Os números são estimativas, a calibrar jogando.

## Tom
Aventura com coração: há o que perder, o vilão tem um motivo que dá para entender, humor só de vez em quando. Sem sangue, nada sombrio, nada infantil demais.

## Os motivos
- **Em jogo:** sem a Pedra da Aurora, o povo do castelo fica em pedra para sempre e a luz da Vila vai apagando.
- **Herói:** é da Vila. Desde criança, Dora acende o lampião da porta dele e conta a história da Pedra.
- **Dora:** guarda a história da Pedra, chama o herói e foi mestra de Malvar.
- **Malvar:** aprendiz dos guardiões, depois conselheiro do rei. Avisou que a Pedra enfraquecia e ninguém ouviu. Tentou tomar a força dela e a quebrou. Tem medo de ser esquecido.
- **Rei das Sombras (a virada):** a sombra da própria Pedra. Malvar acertou o problema e errou a solução.

## Diálogos (poucos)
- **Caixa de fala:** retrato, nome e até 2 linhas (cerca de 110 caracteres), com fila e sem pausar o jogo.
- **Cartão de capítulo:** até 3 frases, na abertura, no começo e no fim dos atos.
- **Quem entra depois:** um morador resume o que já aconteceu.
- Textos numa chave `historia` em `src/mundo/tabelas.php`.

## Textos de hoje a reescrever
Cartas, pergaminhos e diários do Malvar (`ala0`, `ala6`, `ala1001`, `ala1005`), falas dos Guardiões (`combate.js`, `chefes2.js`), telas de final (`balcao.js`) e alguns itens em `tabelas.php`. A lista pode estar incompleta.

## A) As fases

### Ato 1: A Pedra da Aurora (níveis 1 a 12)
Cartão de abertura, na primeira entrada na Vila. A Dora chama o herói: a Pedra se partiu, o castelo virou pedra e a luz da Vila vai apagando.

**1 · Pátio e Jardins**: céu aberto, estábulos, labirinto de cerca viva e a fonte do jardim como marco.
- **História:** o herói atravessa a ponte e encontra os primeiros moradores em pedra, em poses do dia a dia. O Rei das Gosmas tomou o jardim. Vencido, o Pátio clareia e a Chave de Bronze abre a porta norte.
- **Marcante:** aprender a lutar; a primeira estátua que conta a história sem palavras.
- **Chefe:** Rei das Gosmas (nv 3 · rec 3).
- **Texto novo:** um pergaminho reescrito: "Malvar disse que era só um ajuste na Pedra… e a luz foi embora."

**2 · Cozinhas e Adegas**: quente, banquete, adegas escuras, corredores dos criados.
- **História:** é onde o Vô Bento, avô do Pipo, virou pedra provando a sopa. O Goblin Ladrão leva a chave da Despensa, e uma alavanca na Adega Fria apaga a lareira para mostrar o esconderijo. Vencido o Cozinheiro de Pedra, o Vô Bento volta e abre a sopa na Vila: o primeiro morador salvo.
- **Marcante:** perseguir o ladrão; o primeiro resgate que se vê na Vila.
- **Chefe:** Cozinheiro de Pedra (nv 5 · rec 4).

**3 · Biblioteca e Torre**: clara e silenciosa, estantes, a torre em espiral.
- **História:** Malvar leu "o livro roxo", e o Grimório Vivo acordou. Três páginas brilhantes abrem a torre.
- **Descoberta:** no Arquivo Proibido, a primeira pista de que a luz não acaba: é levada.
- **Marcante:** a subida pela rampa da torre.
- **Chefe:** Grimório Vivo (nv 7 · rec 6).
- **Texto novo:** "Anotação de Malvar: a luz da Pedra está sendo levada para baixo. E as sombras do castelo estão maiores que os donos."

**4 · Subterrâneo**: labirinto escuro, celas, minas e o Poço de Cristal.
- **História:** as celas guardam quem reclamou de Malvar. Três alavancas abrem a toca da Rainha Aranha, e as tochas acesas a deixam tonta. As Sombras rondam o Poço. Vencida, o carcereiro Bruno volta.
- **Marcante:** a primeira ala-labirinto; a luz como arma.
- **Chefe:** Rainha Aranha (nv 8 · rec 7).
- **Texto novo:** um pergaminho do Bruno no Poço: "Os cristais estão mais pálidos a cada inverno. E as sombras da borda não acompanham quem passa."

**5 · Salões Reais**: elegante, a Galeria dos Reis, o baile, a capela.
- **História:** a corte parou no meio da valsa. As 3 fitas abrem o baile, e o Cavaleiro de Ônix, leal ao rei, defende o salão por engano. Vencido, a princesa volta e indica o Trono.
- **Marcante:** a valsa no xadrez e os espelhos.
- **Chefe:** Cavaleiro de Ônix (nv 10 · rec 9).
- **Texto novo:** a fala da princesa reescrita: "Malvar avisou o meu pai sobre a Pedra. Ninguém o ouviu."

**6 · Sala do Trono**: dourado, solene, a Galeria do Malvar.
- **História:** os 5 fragmentos abrem o Portão do Trono. Malvar luta para não perder a Pedra.
- **Marcante:** a luta em 3 fases e o castelo inteiro acendendo.
- **Vencido:** ele encolhe e foge, e o rei volta. Malvar, ao ser vencido: "Ela ia apagar de qualquer jeito… eu só queria salvá-la."
- **Chefe final:** Malvar (nv 11 · rec 10).

### Ato 2: Os Espelhos da Vaidade (níveis 12 a 20)
Cartão: Malvar sobreviveu, fraco, e busca quatro espelhos antigos que dão força a quem é admirado.

**1001 · Mata Profunda**: rio, moinho, colmeia, a toca dos lobinhos.
- **História:** a carta de Malvar leva à estrada ao sul. O Carvalho Ancião, guardião da mata, foi acordado à força. Três alavancas de raiz abrem a clareira. Vencido, ele volta a dormir em paz e entrega o Espelho Verde.
- **Marcante:** a primeira ala grande a céu aberto.
- **Chefe:** Carvalho Ancião (nv 13 · rec 12).

**1002 · Lago Espelhado**: vila de pescadores ao entardecer, o farol, o mangue.
- **História:** um respiro com gente: o diário do Zeca e as barracas da Peixaria. O Caranguejo Ladrão leva a chave do farol. O Kraken de Cristal cresceu em volta do espelho que Malvar jogou no lago. Vencido, o Espelho Azul.
- **Marcante:** cortar os tentáculos para expor o Kraken.
- **Chefe:** Kraken de Cristal (nv 14 · rec 13).

**1003 · Formigueiro Real**: túneis de terra e câmaras.
- **História:** a Geleia Real abre o Salão Real. Na Câmara da Colônia, o enxame de 40 formigas sai das paredes. A Imperatriz guardava o espelho como joia. Vencido, o Espelho Dourado.
- **Marcante:** o enxame.
- **Chefe:** Imperatriz das Formigas (nv 16 · rec 15).

**1004 · Picos Gelados**: neve, a ponte de corda, a mina de cristal, o lago congelado.
- **História:** o Cristal do Gelo abre o ninho. O Dragão do Inverno guarda o último espelho. Vencido, o Espelho Branco.
- **Marcante:** os braseiros que enfraquecem o dragão.
- **Chefe:** Dragão do Inverno (nv 17 · rec 16).
- **Texto novo:** na primeira Sombra de chefe das Catacumbas, um aviso: "Uma cópia apagada do Carvalho Ancião. Alguém está juntando sombras."

**1005 · Torre dos Espelhos**: a fortaleza roxa, subida de verdade até o topo à noite.
- **História:** os 4 Espelhos abrem o topo. Malvar cresce com eles, e os espelhos se partem.
- **Descoberta:** o diário dele mostra o homem por trás.
- **Vencido:** ele foge mais uma vez. A Dora, na Vila: "Ele vai tentar fazer uma Pedra própria. E só eu sei como."
- **Chefe final:** Malvar, o Magnífico (nv 19 · rec 18). O nome continua, a menos que o usuário peça outro.
- **Texto novo:** o diário reescrito: "Ele sabe que estou mexendo na luz. À noite ouço os passos."

### Ato 3: A Pedra do Crepúsculo (níveis 20 a 44)
Cartão: a Dora sumiu, levada num balão. Na porta dela, uma fita azul e a frase: "Ele quer uma Pedra que nunca apague."
- **Fio do ato:** Malvar precisa de 4 Chamas antigas e da guardiã que sabe acendê-las. As fitas azuis da Dora marcam o caminho.
- **Entrada:** a Estação do Balão, na Vila.

**2001 · Deserto de Âmbar**: dunas, oásis, ruínas de um templo do Sol.
- **História:** o balão pousou nas ruínas, e a primeira fita está num obelisco. A Esfinge das Areias guarda a Chama do Sol há séculos e recusou Malvar. Ao vencê-la, o herói ganha a Chama e vê a rota do balão desenhada na areia.
- **Marcante:** a areia movediça e o primeiro bilhete da Dora: "Estou bem. Ele não é cruel, é teimoso. Sigam as fitas."
- **Chefe:** Esfinge das Areias (nv 24 · rec 23).

**2002 · Oficina do Relojoeiro**: a cidade-oficina de engrenagens e a torre do relógio.
- **História:** um respiro com moradores-autômatos. O Relojoeiro de Latão não é mau: foi contratado para construir "um corpo de pedra e luz". Vencido, ele cede a Chama de Latão (o coração das máquinas) e mostra a planta do Colosso.
- **Marcante:** as esteiras, e descobrir o que Malvar está construindo.
- **Chefe:** Relojoeiro de Latão (nv 29 · rec 28).

**2003 · Vulcão Rugidor**: rios de lava, comportas, a forja antiga.
- **História:** a Chama do Vulcão está no coração da montanha, guardada pelo Titã de Magma. O herói percebe que o vulcão esfria de baixo para cima: a segunda pista de algo embaixo. Vencido o Titã, a Chama.
- **Marcante:** a lava que fere, as comportas, os monstros que deixam lava.
- **Chefe:** Titã de Magma (nv 34 · rec 33).

**2004 · Ilhas nas Nuvens**: pontes entre ilhas, cata-ventos, uma vila de pastores do céu.
- **História:** o balão de Malvar está ancorado aqui. Os pastores contam que ele subiu sozinho para a Cidadela.
- **Reviravolta:** o Grifo da Tempestade não guarda a Chama para Malvar, e sim **contra** ele. Ao vencê-lo, o herói tem as 4 Chamas e percebe que a porta da Cidadela só abre com elas: Malvar contava com isso.
- **Marcante:** a ventania nas pontes e o bilhete da Dora: "Malvar fala dormindo: 'o rei de baixo'."
- **Chefe:** Grifo da Tempestade (nv 39 · rec 38).

**2005 · Cidadela do Crepúsculo**: palácio de vidro acima das nuvens, feixes de luz que giram.
- **História:** a porta se abre com as Chamas. Malvar: "Obrigado por trazê-las." O Colosso desperta. A Dora, presa, recita as palavras antigas e a Pedra falsa vacila: é a fase 3.
- **Vencido:** a Dora é salva e as Chamas acendem a Pedra da Aurora inteira. Mas a luz escorre para o fundo do Poço de Cristal. Malvar vai preso para a jaula da praça.
- **Marcante:** o **resgate** e o gancho do Ato 4.
- **Chefe final:** Colosso do Crepúsculo (nv 43 · rec 42).

### Ato 4: O Rei das Sombras (níveis 44 a 60)
Cartão: sob o castelo vive a sombra da própria Pedra. Bebeu a luz por séculos e agora quer a superfície.
- **Entrada:** pelo Poço de Cristal (uma saída nova na ala 4).
- **Malvar:** fica na jaula da Vila e fala de dentro dela depois de cada general.
- **Vila:** cada general vencido apaga um sinal das sombras (o entardecer longo, as manchas na praça, as flores fechadas).

**3001 · Poço Profundo**: cristais apagados, escuridão.
- **História:** o herói desce e descobre de onde vêm as Sombras. A Sombra da Rainha Aranha é a primeira dos generais. Vencida, um cristal reacende no Poço lá em cima.
- **Marcante:** acender cristais para lutar.
- **Chefe:** Sombra da Rainha Aranha (nv 47 · rec 46).

**3002 · Salão Afundado**: um salão de baile que afundou na terra, espelhos partidos.
- **História:** uma sala segura com os murais dos fundadores conta que eles selaram a sombra da Pedra embaixo do castelo. A Sombra do Cavaleiro de Ônix ainda dança a valsa. Vencida, as manchas da praça encolhem.
- **Marcante:** a revelação de quem é o Rei.
- **Chefe:** Sombra do Cavaleiro de Ônix (nv 50 · rec 49).

**3003 · Rio de Magma Profundo**: lava sob o castelo, que escurece onde a sombra bebe.
- **História:** é aqui que o vulcão esfriava. A Sombra do Titã tenta beber a lava.
- **Marcante:** a lava do Ato 3 mais fechada; as comportas agora apagam sombras.
- **Chefe:** Sombra do Titã de Magma (nv 53 · rec 52).

**3004 · Caverna Congelada**: gelo e braseiros acesos pelos fundadores.
- **História:** os braseiros antigos ainda seguram a sombra.
- **Reviravolta:** vencida a Sombra do Dragão, o selo do Trono aparece. Só quem estudou a Pedra sabe lê-lo: é preciso soltar Malvar.
- **Marcante:** voltar à Vila com outro olhar; Malvar: "O Trono tem um selo que só eu leio. Abram esta jaula."
- **Chefe:** Sombra do Dragão do Inverno (nv 56 · rec 55).

**3005 · Trono das Sombras**: abóbada de cristais apagados, 4 pilares.
- **História:**
  - Os heróis abrem a jaula na Vila. Malvar viaja com eles, lê o selo e luta ao lado deles.
  - No Trono, o Rei das Sombras ataca. Malvar escoltado reacende os pilares. Na fase 3 ele entrega o caco da Pedra do Crepúsculo que guardou: "Pegue a minha luz. Ela nunca foi minha."
  - Vencido, a coroa roubada volta para a Pedra, as sombras somem e a Vila volta ao normal.
- **Marcante:** a redenção de Malvar e o final.
- **Chefe final:** Rei das Sombras (nv 59 · rec 58).

Cartão final: "Aurel descansa. Malvar acende o lampião no fundo do Poço. A Vila não esquece mais nenhum nome."



## B) Redução de dano

**Hoje** (`combate.js:242`, `itens.js:30` e `:37`):
- `dano × (1 − 0,02 × Vigor) × (1 − defesa dos itens)`.
- A defesa dos itens soma a armadura, as peças e a relíquia, com teto de 0,6 (`defesaMax`).
- O Vigor não tem teto: com 50 de Vigor o golpe vai a 1, e com mais de 50 a conta dá zero ou menos. O piso de 1 é o que segura.
- Depois vêm, multiplicando: o Provocar, a Muralha, a Tartaruguinha, o Escudo Arcano, o escudo do Guardião (80% de frente) e o Bloqueio Perfeito.
- Antes de tudo, `comNivel` (10% por nível de diferença).

**Proposta (uma fórmula, sem teto):**
- **Pontos de Defesa:** `D = 2 × Vigor + 100 × (defesa dos itens + relíquia)`. A defesa dos itens é a mesma conta de hoje, só sem o teto.
- **Redução:** `D / (D + 5 × (nível do monstro + 10))`.
- O "+10" impede que o herói de nível baixo fique forte demais.
- `tabelas.php`: `'defesa' => ['porVigor' => 2, 'porItem' => 100, 'k' => 5, 'soma' => 10]`.
- Saem `defesaPorVigor` e o `defesaMax` da defesa.

**Conferência:**
- Herói no nível N, monstro no mesmo nível.
- **Equilibrado:** Vigor = N + 5, Cota de Malha e Botas de Ferro do nível, Incomum +1 (×1,56).
- **Só Vigor:** Guardião com todos os pontos em Vigor (8 + 2N), sem armadura.
- **Máximo:** só Vigor, mais armadura e botas Lendárias +3 (×3,68).

| Nível | Equilibrado: D e redução | Só Vigor, sem armadura | Máximo realista |
|---|---|---|---|
| 1 | 16 · **22%** | 20 · 27% | 54 · 50% |
| 11 | 87 · **45%** | 60 · 36% | 189 · 64% |
| 19 | 135 · **48%** | 92 · 39% | 297 · 67% |
| 43 | 281 · **51%** | 188 · 42% | 623 · 70% |
| 59 | 378 · **52%** | 252 · 42% | cerca de 850 · 71% |

- **Ninguém fica imortal.** Mesmo no máximo, com a Tartaruguinha (12%), o golpe passa com cerca de 25%.
- **A armadura volta a valer:** só Vigor protege menos que o equilibrado.

**O que muda no código:**
- `ferirHeroi` usa `de?.nivel` (nos espinhos e na lava, o nível da ala).
- `bonusEquipado` e `bonus` param de cortar a defesa.
- `textoBonus` passa a mostrar "+N de defesa" em vez de porcentagem. Muda na loja, na mochila e na Gestão.
- `comNivel` continua no dano recebido. É a cor do perigo no nome do monstro, e o peso a mais pelo nível do monstro na fórmula é pequeno.

**Heróis e itens salvos:** nada é convertido.
- Os itens guardam só tipo, nível, raridade e melhoria; os pontos saem da mesma tabela.
- Quem tem muito Vigor perde um pouco de proteção, por exemplo de 60% para cerca de 45%. É a correção que se queria.



## C) Progressão fluida, sem teto por chefe

**XP do nível n para o n+1: `130 × n`.** Continua fazendo sentido: a XP dos monstros também cresce em linha com o nível, então cada nível pede mais ou menos o mesmo número de monstros.
- Total até o nível 12: cerca de 8.600. Até 20: 24.700. Até 44: 123.000. Até 60: 230.000.
- XP por fase: Ato 1 cerca de 1.400, Ato 2 cerca de 3.200, Ato 3 cerca de 19.700, Ato 4 cerca de 21.400.
- **Correção necessária:** o Ato 3 pede 5 níveis por fase e o Ato 2 pede 1,6.
  - Para a fase não ficar 3 vezes mais longa, os monstros e os chefes do Ato 3 dão XP ×2,5, e os do Ato 4 ×1,8 (`xpAto` em `tabelas.php`).
  - O chefe dá cerca de 20% da XP da fase.

**Quem se adianta ou fica atrás:** já existe a correção. A XP do monstro muda 10% por nível de diferença, com piso de 30% (`premiar`, `combate.js:931`).
- Quem está atrás ganha mais e alcança.
- Quem está muito à frente ganha pouco, mas pode seguir.
- Sem teto, quem repete fases sobe um pouco mais rápido; os chefes difíceis seguram o ritmo.

**Heróis salvos:** como a XP guardada é a do nível atual, um herói antigo poderia subir vários níveis de uma vez com a conta nova.
- Ao carregar, limitar a XP a `130 × nível − 1`. Ele "fica como está".

**Nível recomendado na tela:**
- Na porta do chefe e no objetivo: "Recomendado: nível 33 (você: 30)", na cor de perigo (cinza, branco, laranja, vermelho).
- No minimapa: o nome da ala e a faixa de nível.

**Duração das lutas (revisão para o celular):** 4 a 5 minutos é longo para segurar o aparelho deitado.
- **Chefes do meio:** cerca de 2 min sozinho.
- **Chefes finais:** cerca de 3,5 min sozinho, 3 min em grupo.
- **Regra de grupo para todos:** `vida × (0,3 + 0,7n)`.
- **Ao morrer:** o chefe volta só ao começo da fase em que estava, e nas arenas finais a arma e a armadura não caem.

**Vida dos chefes:** dano útil por segundo no nível recomendado × duração.
- O dano útil usa o build equilibrado, com arma Incomum +1 e Fogo, 1,5 golpe por segundo, 40% do tempo batendo e ×0,9 por estar 1 nível abaixo.
- **Chefes do meio:** cerca de 120 s. Por exemplo, a Rainha Aranha no nível 8 fica com cerca de 2.200 de vida (hoje 950).

| Chefe final | nv · rec | Dano útil por segundo no rec | Vida (1 herói, cerca de 210 s) |
|---|---|---|---|
| Malvar (Trono) | 11 · 10 | cerca de 22 | **cerca de 4.500** |
| Malvar, o Magnífico | 19 · 18 | cerca de 39 | **cerca de 8.000** |
| Colosso do Crepúsculo | 43 · 42 | cerca de 123 | **cerca de 26.000** |
| Rei das Sombras | 59 · 58 | cerca de 205 | **cerca de 43.000** |

- O dano dos chefes: um golpe grande tira de 12% a 20% da vida do herói equilibrado. Conferir com a fórmula da parte B.
- **Calibrar na Gestão** antes de fechar.



# Ato 3: os monstros

## 1. Os 15 monstros do Ato 3 (todos com desenho novo e um poder cada)

**O que os monstros de hoje já fazem** (`tabelas.php` e `combate.js`): corpo (vem até o herói), enxame, mergulho, sombra (some e reaparece atrás), disfarce (parado como enfeite), parado batendo de perto (o tentáculo) e a chave levada pelo ladrão (`leva=`). Nenhum dos poderes abaixo repete esses.

**Como programar:**
- Cada poder é uma chave `poder` no monstro em `tabelas.php`, com uma função pequena em `combate.js`, no mesmo molde de `disfarce` e `some`.
- Todos têm aviso visível de 0,6 a 1 s antes: brilho, inchar, um círculo ou uma linha no chão.

| Ala | Monstro | Poder | Como o jogador responde |
|---|---|---|---|
| 2001 Deserto | Escorpião de Âmbar | Ferrão que envenena o herói (dano por segundo por 4 s); a cauda brilha verde antes | Esquivar quando a cauda brilha, ou poção |
| 2001 | Cacto Errante | Incha e solta 8 espinhos em anel | Afastar-se ou esquivar no inchaço |
| 2001 | Tatu-Couraça | Enrola e rola em linha reta (a linha aparece no chão); enrolado não leva dano, e ao bater na parede fica tonto | Sair da linha e bater quando ele estiver tonto |
| 2002 Oficina | Soldado de Corda | Escudo na frente: só leva dano por trás e pelos lados | Contornar (com o amigo, um puxa pela frente e o outro bate) |
| 2002 | Rato de Corda | Corre até o herói e se desmonta num estalo em área, com círculo de 1 s | Sair do círculo (é melhor acertá-lo de longe) |
| 2002 | Coruja de Latão | Mira (uma linha fina aparece) e dispara um parafuso rápido em linha reta | Sair da linha |
| 2003 Vulcão | Salamandra de Brasa | Anda na lava e deixa um rastro de brasa no chão por 2 s, que fere como a lava | Não pisar no rastro; atraí-la para fora da lava |
| 2003 | Gota de Magma | Ao cair, divide-se em 2 gotinhas (uma vez só) | Ficar com golpe em área (Giratório, Bola de Fogo) |
| 2003 | Sapo de Magma (no lugar do Morcego Fagulha, que repetia o mergulho) | Cospe uma bolha em arco, com a sombra marcando onde cai, e ali fica uma poça de lava por 3 s | Sair da sombra |
| 2004 Nuvens | Carneiro de Nuvem | Abaixa a cabeça e dá uma cabeçada que joga o herói 2 casas para trás | Esquivar de lado (perto da borda, mais cuidado) |
| 2004 | Ave do Trovão | Marca um círculo debaixo do herói, e 1 s depois cai um raio | Sair do círculo |
| 2004 | Medusa do Céu | A cada 5 s brilha e cura os monstros perto dela | Derrubá-la primeiro |
| 2005 Cidadela | Sentinela de Vidro | Brilha por 2 s e, enquanto brilha, devolve flechas e dardos | Parar de atirar no brilho, ou bater de perto |
| 2005 | Prisma Voador | Três linhas de aviso em leque e, depois, três raios | Ficar entre as linhas |
| 2005 | Lanterna Viva | Gira um cone de luz; quem entra nele acorda todos os monstros da sala | Passar fora do cone, ou derrubá-la de longe antes |

**Balanço da ala de lava (2003):**
- **Poças com prazo e teto:** as poças e o rastro duram de 2 a 3 s, com no máximo 6 casas de lava temporária por vez em toda a ala.
- **Espaço de luta:** a lava fixa ocupa no máximo 30% do chão de cada sala de combate.
- **Nada nasce perto da lava:** nenhum monstro nasce a menos de 2 casas de lava, para o herói ter onde lutar.
- **Bandos menores:** ali, cada monstro escrito vira 2, e não 3 (`bando` por ala). Isso compensa o dano do chão.

# Ato 4: Malvar e o Rei

## 2. Ato 4: Malvar solto só antes do último chefe

**Durante as alas 3001 a 3004:**
- Malvar fica preso na jaula da praça.
- **Os selos dessas alas saem.** Elas abrem como no Ato 2: chaves e alavancas da própria ala.
- Cada general dá uma chave `sombra1..4`, que abre a ala seguinte. Ao cair, também some um sinal das sombras na Vila.
- **Malvar fala de dentro da jaula.** É o npc com fala por progresso (`historia.falas.malvar` em `tabelas.php`):
  - Antes da 3001: "Lá embaixo há selos que não são meus. Desçam, e voltem."
  - Depois do 1º general: "A Rainha também? Ele copia o que é forte."
  - Depois do 3º: "Ele está grande demais. Logo vão precisar de mim."
  - Depois do 4º: "O Trono tem um selo que só eu leio. Abram esta jaula."

**O momento da soltura:**
1. Vencido o 4º general, o objetivo vira: "O Trono das Sombras está selado. Volte à Vila e solte Malvar."
2. A porta da jaula é `porta jaula x,y chave=sombra1+sombra2+sombra3+sombra4`. A porta com várias chaves já existe.
3. Se o grupo for antes à 3005, o selo avisa: "Um selo antigo. Só quem estudou a Pedra sabe ler."
4. Na Vila, Usar na jaula abre a porta e mostra o cartão:
   > "Malvar está livre. Ele vai com vocês até o Trono das Sombras."

   Fica gravado no grupo (`G.abertas`). Quem entra depois ganha o Malvar sem precisar abrir.
5. Malvar segue o herói pela viagem do santuário até a 3005. Aparece só na Vila e na 3005.
6. **Na 3005:** o selo (`porta K chave=malvar`, que só abre com ele de pé a até 3 casas) fica **logo depois da Antecâmara com o santuário**. Assim a maior parte da ala se faz com ele lutando ao lado (a escolta até os pilares) até o Rei.

**O companheiro não muda** (relatório anterior): o modelo dos mercenários, um Malvar por aparelho com o dano dividido por n, ajoelhar em vez de cair de vez, a luz que define o dano no Rei, e sem ocupar a vaga do mercenário.

## 3. Malvar como companheiro

**O que já existe nos mercenários** (`combate.js`, linhas 1064 a 1152):
- Seguem o herói nas vagas atrás dele (`VAGAS`). Vão até o monstro acordado mais perto ou atiram de longe.
- Andam em linha reta, só parando na parede (`mundo.parede`), sem achar caminho. Se ficam a mais de 12 casas, reaparecem perto do herói.
- Quando um monstro encosta, ele bate neles (`apanha`). Com vida 0, vão embora de vez.
- Ficam na ficha (`f.mercenarios`, no máximo 1) e são recriados a cada ala, por isso passam de uma ala para a outra.
- O dano deles conta como do herói, e os amigos os veem (marco 29).
- Não tratam escadas de forma especial (é o pulo para perto do herói que resolve) e ignoram a lava.

**O que reaproveitar:**
- O `passoMercs` inteiro: seguir, escolher o alvo, recuar e reaparecer.
- Malvar luta como mago: atira de longe, com o dardo roxo.

**O que muda para ele:**
- **Não fica na ficha.** Ele vem do estado do grupo (a jaula aberta em `G.abertas`) e aparece só na Vila e na 3005.- **Não ocupa a vaga de mercenário:** os dois podem ir juntos.
- **Não vai embora quando cai.** Com vida 0, ajoelha por 20 s ("Ainda... não. Me deem um instante.") e levanta com metade da vida. Na Vila e no santuário, recupera tudo.
- **Lava:** não leva dano, como os mercenários.
- **Desenho:** os três desenhos do Malvar já existem como chefe. Faltam:
  - os movimentos de andar e de atacar;
  - o desenho de morador no 3D detalhado (`gente3d.js`), para a jaula. Este é o desenho novo mais caro.

**1 jogador e grupo:**
- Cada aparelho tem o **seu** Malvar, seguindo o seu herói.
- Os amigos **não** veem o Malvar dos outros: o envio da posição dele fica de fora. Assim cada um vê só um.
- O dano dele é dividido pelo número de heróis na ala. No total, o grupo ganha a ajuda de um Malvar só.
- **Quem entra depois, sem ter soltado:** como a soltura é do grupo, já tem o Malvar.

**O acesso ao chefe depende dele:** o selo da 3005 (`porta K chave=malvar`, em `Ala::DE_FORA`) só abre com ele de pé a até 3 casas.

**Para não deixar os chefes fáceis:**
- O dano dele é baixo, cerca de um mercenário mago do mesmo nível.
- A força dele está na **luz**. Os chefes do Ato 4 levam só 35% do dano fora da luz dele e o dano cheio dentro (a mesma conta de `malvar.luz` da ala 6).
- Os chefes miram nele de vez em quando: é preciso cuidar dele, e isso é mais trabalho, não menos.

## O Rei das Sombras

**O Rei das Sombras:** nível 50, vida cerca de 43.000 sozinho (parte C), regra de grupo 0,3 + 0,7 × n, golpe maior cerca de 110.
- **Tamanho e jeito (decisão do usuário em 2026-12-12):** 4 a 5 vezes a altura do herói; lento; golpes grandes e fortes, de área. A arena (3005) é muito alta, em escala de castelo, para o herói se sentir pequeno.
- **Fase 1:**
  - Malvar ergue a luz a cada 12 s, por 5 s, num raio de 3 casas.
  - O Rei lança sombras em linha, com aviso, e chama 3 sombras.
  - A "mão de sombra" mira o Malvar, com um círculo de aviso. O Provocar do Guardião puxa o Rei.
- **Fase 2 (66%):**
  - A arena escurece. Malvar caminha até um pilar marcado, e os heróis o protegem.
  - O Rei se divide em 3; só o verdadeiro tem a coroa acesa. Reaproveita os espelhos da ala 6, com o sinal trocado: lá era a sombra, aqui é a coroa.
- **Fase 3 (33%):**
  - O Rei suga os pilares, que apagam um a um.
  - Malvar: "Pegue a minha luz. Ela nunca foi minha." Ele joga o caco da Pedra do Crepúsculo na coroa, e o Rei fica exposto, levando dano dobrado por 8 s a cada 20 s.
  - Aos 15%, o "último fôlego": sombras em pares e o chamado sem parar, até o teto.
- **Vencido:** a coroa se desfaz em luz que volta à Pedra, as sombras somem e a Vila volta ao normal.

## Marcos propostos

| # | Marco | Pronto quando |
|---|---|---|
| 37 | Defesa nova, XP `130 × nível`, nível recomendado na tela (sem teto) | Heróis salvos mantêm o nível; ninguém fica imortal; os testes passam |
| 38 | Chefes mais fortes, regra de grupo `0,3 + 0,7n`, volta por fase | Atos 1 e 2 cronometrados na Gestão: meio ~2 min, finais ~3,5 min |
| 39 | Caixa de fala, cartões e textos dos atos 1 e 2 no tom novo | Herói novo vê a abertura uma vez; a fala não é apagada por avisos |
| 40 | Ponte para o ato 3: Dora some, Estação do Balão, níveis dos pets revistos | Vencer o Magnífico e ver o cartão do ato 3 |
| 41 | Poderes até o fim (5 em uso por vez) | Trocar poderes na ficha e usar no celular |
| 42 | Lava e piso perigoso | Andar fere, pular não, monstro comum não entra |
| 43–47 | Alas 2001 a 2005, uma por marco (monstros e chefe nos três desenhos) | Teste e planta passam; chefe vencido |
| 48 | Jaula na Vila, sinais das sombras | Malvar preso nos três desenhos |
| 49–52 | Alas 3001 a 3004 com os generais | Cada general apaga um sinal na Vila |
| 53 | Soltura e Malvar companheiro | A jaula abre com as 4 chaves; o selo só abre com ele perto |
| 54 | Trono das Sombras e o Rei | Vencer com 1 e com 2 heróis |

## Em aberto
1. XP ×2,5 no ato 3 (recomendado) ou fases mais longas?
2. Chefes finais com ~3,5 min e do meio com ~2 min (recomendado, pelo celular) ou 4 a 5 min?
3. "Malvar, o Magnífico" ou "Malvar, o Refletido" na tela?
