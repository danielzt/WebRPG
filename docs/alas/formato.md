# Formato dos arquivos de ala

Cada ala é um arquivo de texto em `src/mundo/alaN.txt`, escrito pela IA uma única vez a partir do documento da ala (`docs/alas/alaN-*.md`). O celular baixa o arquivo, monta a ala em 3D e guarda uma cópia. O servidor lê o mesmo arquivo para saber onde ficam monstros, baús, portas e santuários.

A regra de ouro: **tudo o que se vê no mapa está no texto**. Nada é sorteado ao montar a ala, então a mesma ala é igual em todos os celulares.

## 1. Partes do arquivo

O arquivo tem seções com cabeçalho entre colchetes, nesta ordem. Linhas começando com `;` são comentários.

```
[ala]
numero = 2
nome = Cozinhas e Adegas
tamanho = 64x56          ; largura x altura da grade, em casas
cor = #A8835A            ; cor da ala: monstros e detalhes
nivel = 4-7
chegada = 3,52           ; casa onde o herói aparece ao entrar pela porta da ala anterior
dica = com o goblin ladrão, nas adegas   ; onde está a chave da arena (aparece no objetivo)
olhar = norte            ; para onde ele olha ao chegar
musica = cozinhas
; a silhueta, a céu aberto (public/js/vila3d.js): retângulos x,z,LxA em casas e varais de um ponto a outro
; em telhados e torres, opcionais: xAltura e #cor do telhado (torre com cor ganha chapéu) — 3,25,9x11x3.2#4A6A9E
; varais com @altura ganham um mastro em cada ponta; sino = x,z,altura#cor; mureta = 1 (borda em toda a água ~);
; base = x,z,altura (pedra que levanta o objeto daquela posição); jatos = x1,z1>x2,z2 (arco de água)
; telhados = 34,11,9x15    torres = 14,1,3x2    telheiros = 1,5,5x5    varais = 10,13>34,13

[mapa]
################ ...   ; exatamente "altura" linhas com "largura" caracteres cada

[salas]
; letra  x,y  LxA   propriedades
A  2,40  20x14  nome="Salão do Banquete" piso=tabua parede=arenito teto=vigas:3 luz=quente:.55 tapete=vinho
B  ...

[objetos]
; tipo   x,y   resto
bau      12,41  raro
monstro  goblin 30,20 grupo=g3
...
```

Uma casa mede 1×1 no mundo 3D. A altura padrão da parede é 2 casas, e cada sala pode mudar com `teto=`. A coordenada `x,y` começa em `0,0` no canto de cima à esquerda. O norte fica para cima no texto.

## 2. A grade `[mapa]`

Cada caractere é uma casa. O material (cor e textura) vem da sala que contém a casa, então a grade só diz **o que** a casa é.

### Paredes e coisas que bloqueiam

| Car. | Casa | Como aparece |
|---|---|---|
| `#` | parede | Com a textura da sala. Pode ter musgo, rachaduras ou rodapé, conforme a sala. |
| `C` | coluna | Coluna redonda, com capitel e base mais escuros. Ocupa a casa inteira. |
| `W` | parede com janela | Janela em arco nas faces que dão para o chão. Mostra o céu da ala (dia, entardecer ou noite). |
| `V` | parede com vitral | Como `W`, mas com vidros coloridos que pintam um pouco de cor no chão. |
| `B` | parede com estandarte | Estandarte na cor da sala (`estandarte=`), com o emblema dourado. |
| `P` | parede com quadro | Moldura dourada. O tema do quadro vem da sala (`quadros=`). |
| `t` | parede com tocha | A tocha acende uma luz quente em volta. É a forma normal de iluminar. |
| `E` | parede com espelho | Moldura prateada e reflexo azulado. Na Sala do Trono, os espelhos são parte da luta. |
| `L` | estante | Estante cheia de livros de cores variadas, da altura da parede. |
| `F` | lareira | Lareira de pedra com fogo e luz forte. Fica encostada numa parede. Se uma alavanca abre a casa do lado (abre=), o fogo apaga quando ela abre. |
| `G` | grade | Grade de ferro. Não deixa passar, mas deixa ver e atirar através. |
| `H` | cerca viva | Arbusto baixo de 1 casa de altura, com flores. Dá para ver por cima. |
| `T` | muralha | Muralha de pedra com ameias no alto. Usada a céu aberto. |
| `h` | casa da vila | Parede de enxaimel (reboco claro com vigas). `w` é a janela e `d` é a porta, decorativas. |
| `~` | água | Fonte, canal ou poço. Não dá para andar. Projéteis passam por cima. |
| `o` | buraco | Fosso sem fundo, com borda de pedra. Não dá para andar. |

### Chão e passagens

| Car. | Casa | Observação |
|---|---|---|
| `.` | chão | Com o piso da sala. |
| `r` | tapete | Tapete na cor `tapete=` da sala, com borda escura e franja dourada. Desenhe sempre retângulos. |
| `,` | caminho | Segundo piso da sala (`piso2=`): trilha de pedra no jardim, mosaico no salão, palha no estábulo. |
| `1`–`8` | chão elevado | Altura em quartos de casa (`4` é meia parede). Uma sequência `1 2 3 4` vira escada. Use para palcos, estrados, sacadas e a torre. |
| `D` | porta | Porta de madeira em arco, que abre ao tocar em **Usar**. |
| `K` | porta com chave | Pede uma chave. O objeto `porta` na lista diz qual. |
| `S` | passagem secreta | Igual à parede da sala, com um detalhe sutil (um tijolo mais claro, uma estante torta). Abre com **Usar**. |
| `X` | porta da ala | Leva à ala seguinte ou à anterior. O objeto `saida` diz para onde. |

Regras do chão elevado:
- De uma casa para a vizinha, a altura sobe ou desce **no máximo 2** (meia casa por passo seria um pulo). Diferenças maiores viram um degrau que não se sobe, como a borda de uma sacada.
- A borda de uma área elevada que dá para um desnível maior que 2 ganha uma balaustrada automática.
- Monstros a pé seguem as mesmas regras. Morcegos, livros voadores e sombras ignoram a altura.

## 3. As salas `[salas]`

Cada linha é um retângulo com uma letra (`A`–`Z` e depois `a`–`z`). Uma casa pertence à **última** sala que a contém, então uma sala pequena pode ser posta dentro de uma grande (um nicho, um estrado). Ela **herda** da sala de fora o que não disser (menos `nome` e `segura`). Toda casa de chão precisa estar dentro de alguma sala.

| Propriedade | Valores | Exemplo |
|---|---|---|
| `nome` | Nome que aparece no mapa e no aviso ao entrar | `nome="Galeria dos Reis"` |
| `piso` | `pedra`, `lajota`, `xadrez`, `marmore`, `tabua`, `grama`, `terra`, `palha`, `mosaico`, `ladrilho`, `canteiro` | `piso=xadrez:#E8DFF0:#8C6F9A` |
| `piso2` | Piso das casas `,` | `piso2=pedra:#D2C29C` |
| `parede` | `tijolo`, `pedra`, `arenito`, `ardosia`, `terracota`, `marmore`, `madeira`, `reboco`, `caverna` | `parede=marmore:#9C88B0` |
| `teto` | `vigas:N`, `pedra:N`, `abobada:N` (N é a altura, de 2 a 6) ou `ceu` | `teto=abobada:4` |
| `objetivo` | o texto do objetivo quando a ala não tem Guardião (os andares das Catacumbas) | `objetivo = Ache a escada que desce.` |
| `chaves` | como chamar as chaves da porta do Guardião no objetivo, quando faltam várias (padrão: chaves) | `chaves = fitas` |
| `ceu` | `dia`, `entardecer`, `noite` (só a céu aberto e nas janelas) | `ceu=noite` |
| `luz` | `fria`, `quente`, `neutra`, mais a luz de fundo de 0 a 1 | `luz=quente:.35` |
| `nevoa` | cor e força | `nevoa=#140C0A:.14` |
| `tapete` | cor do tapete `r`, mais a cor da franja | `tapete=#A8243A:#F2C14E` |
| `estandarte` | cor dos estandartes `B` | `estandarte=#2F5FA8` |
| `lambri` | Meia parede de madeira por dentro da sala (usada na Vila) | `lambri` |
| `quadros` | `paisagem`, `retrato`, `nobre`, `malvar`, `mapa`, `caca`, `natureza-morta` (pode mais de um) | `quadros=retrato,paisagem` |
| `segura` | A sala é santuário: sem combate, e os monstros não entram | `segura` |
| `cerca` | Textura das casas `H`: `viva` (padrão), `madeira`, `ferro` | `cerca=madeira` |
| `pesca` | A água `~` desta sala é de pescar: de frente para ela, Usar lança a linha (marco 30, só na Vila) | `pesca` |
| `casa` | A sala é a casa do grupo: o que fica dentro (móveis, troféus, aquário) só aparece com o herói nela ou perto da porta (marco 31) | `casa` |

Cores vêm em hexadecimal, e sem cor o motor usa a paleta da ala (`docs/visual.md`). Paleta e valores de luz e névoa por ala estão nos documentos de cada ala.

## 4. Os objetos `[objetos]`

Uma linha por objeto: o tipo, a posição e as propriedades. Sprites ficam no centro da casa, salvo quando a posição tem decimal (`12.3,8.7`).

| Tipo | Formato | Notas |
|---|---|---|
| `monstro` | `monstro <tipo> x,y grupo=<g> [nivel=N] [ronda=x,y]` | O nível padrão é o da sala na faixa da ala. Monstros do mesmo grupo acordam juntos. |
| `guardiao` | `guardiao <id> x,y arena=<sala>` | O chefe da ala. A arena fecha as portas durante a luta. |
| `bau` | `bau x,y [comum\|raro\|segredo] [olha=norte]` | `segredo` é o baú atrás de uma passagem `S`. |
| `chave` | `chave <id> x,y` | Pode ficar no chão, num baú (`bau ... chave=<id>`) ou com um monstro (`monstro ... leva=<id>`). |
| `porta` | `porta <id> x,y chave=<id>` | Descreve uma casa `K`. Várias chaves juntas com `+` (`chave=selo1+selo2+selo3`): a porta só abre com todas. `frag1`…`frag5` são os fragmentos da Pedra da Aurora, que o herói traz das outras alas (`Ala::DE_FORA`), e `coroa` a Chave das Catacumbas, de vencer Malvar. |
| `saida` | `saida x,y ala=N chegada=x,y [olha=norte] [chave=<id>]` | Descreve uma casa `X`. Com `chave=`, só passa quem tem a chave (a de Bronze abre a ala 2). Uma ala fora de `alasProntas` (tabelas) avisa "em breve". |
| `portal` | `portal x,y ala=N chegada=x,y [olha=norte]` | Só na Arena (ala 1000): o Cristal de Volta. Usar leva à outra ala; antes de vencer o desafio, pede confirmação. |
| `nascer` | `nascer x,y [chefe]` | Só na Arena: ponto invisível de onde saem os monstros das ondas (`chefe`: os chefes). |
| `santuario` | `santuario x,y` | O altar com a chama. A sala em volta deve ser `segura`. |
| `npc` | `npc <id> x,y fala="..." [depois=<guardião>] [hora=noite]` | Moradores, vendedores, estátuas que voltam a ser gente. Com `depois=`, só aparece quando o grupo vence aquele Guardião. Com `hora=` (só na Vila: `dia`, `entardecer` ou `noite`), só aparece nessa hora (marco 21). |
| `armadilha` | `armadilha x,y` | Espinhos no chão (Ato 2): sobem e descem num ciclo (`armadilha` em `tabelas.php`), tremem antes de subir e ferem quem está na casa (pulando, não). Poucas e em lugares de propósito: um caminho estreito, a frente de um baú, a entrada de um segredo. |
| `brinquedo` | `brinquedo <urso\|piao\|cavalinho\|boneca> x,y` | Um brinquedo perdido do Pipo (marco 21): Usar pega, conta na missão dele e some só para quem pegou. |
| `estatua` | `estatua <pose> x,y [vira=<npc>]` | Um morador petrificado numa pose engraçada. Com `vira=`, volta a ser gente quando a ala é liberada. |
| `pergaminho` | `pergaminho x,y texto="..."` | Pedaço da história. |
| `decor` | `decor <tipo> x,y [olha=...] [cor=...]` | Os sprites de enfeite listados abaixo. |
| `luz` | `luz x,y raio=N forca=N [cor=#...]` | Luz extra, sem objeto visível (um raio de sol, um brilho de cristal). Tochas, lareiras, velas e braseiros já trazem a própria luz. |
| `alavanca` | `alavanca <id> x,y abre=x,y` | Abre uma grade `G` ou uma passagem. Várias alavancas com o mesmo `abre=` precisam ser todas puxadas (o jogo diz quantas faltam). `desenho=` troca o sprite (ex.: `tochao`, uma tocha apagada que acende ao usar). Para o teste, uma alavanca conta como uma chave. A porta `X` da ala fica na altura do chão vizinho, então uma escadaria pode começar no alto. |
| `movel` | `movel <canto> x,y [olha=...]` | Um canto da casa do grupo (marco 31): `<canto>` é uma chave de `casa.moveis` em `tabelas.php` (as opções e os preços). Sem nada comprado, mostra uma plaquinha de venda que não bloqueia a passagem. Uma sala `casa` com `quintal` é onde passeiam os pets do herói (marco 36); ali, um vão de uma casa na cerca vira um portãozinho. `olha=` é para onde a frente do móvel aponta; no `quadro`, a parede onde ele vai. |
| `fragmento` | `fragmento N x,y` | O pedaço da Pedra da Aurora (só cai do Guardião, a posição é onde ele aparece). |

### Decoração (`decor`)

Sprites virados para a câmera, como os monstros. A IA deve usar à vontade: é isso que dá cara a cada sala.

- **Luz:** `vela`, `candelabro`, `lustre` (pendurado, com altura do teto), `braseiro`, `lampiao`, `cristal` (luz azul), `cogumelo` (luz verde fraca)
- **Móveis:** `mesa`, `mesa-longa`, `cadeira`, `banco`, `cama`, `armario`, `bau-decor`, `trono`, `atril` (livro aberto), `globo`, `piano`, `harpa`, `bigorna`, `forno`, `caldeirao`, `balcao`, `barraca` (com toldo listrado, `cor=`)
- **Coisas:** `barril`, `caixa`, `saco`, `pilha-livros`, `panelas`, `queijos`, `jarro`, `vaso`, `vaso-flor`, `feno`, `carrinho`, `bonecotreino`, `armadura-decor`, `espada-parede`, `escudo-parede`, `teia`, `ossos-de-peixe` (nada de ossos humanos), `ovos-aranha`
- **Natureza:** `arvore`, `pinheiro`, `arbusto`, `flores` (`cor=`), `cogumelos`, `pedras`, `poca`, `estrela-cadente` (só no céu)
- **Água e pedra:** `fonte`, `poco`, `estatua-rei`, `estatua-leao`, `pedestal` (para os fragmentos; com `trofeu=<guardião>`, na casa do grupo, a miniatura dele quando o grupo o vence), `aquario` (na casa do grupo: os peixes recordes nadando), `placa` (`texto=` e `olha=`: a placa em cima de uma porta, na casa `D`)
- **Específicos de uma ala:** `lencol` (varal que tapa a visão), `balde`, `telescopio`, `escada-biblioteca`, `partitura`, `borboleta` (animado), `picareta`, `trilho-fim`, `espelho-grande` (com `vida=N`, pode quebrar)

Monstros também aceitam `cor=`: a gosma de sabão e o golem de gelo da ala 2 são os mesmos desenhos pintados (`cor` no desenho, em `arte.js`, diz quais letras da paleta mudam).

Um `decor` com `vida=N` vira alvo: leva dano e quebra. É assim que os espelhos da luta com Malvar funcionam.

Além disso, quase toda decoração quebra com golpes e flechas: a lista e a vida de cada tipo ficam em `tabelas.php` (`quebraveis`). O que quebra fica quebrado para o grupo e volta junto com os monstros. Uma decoração que é pista de segredo leva a marca `unico` (`decor feno 65,9 cor=#E8D080 unico`) e não quebra.

Cada `monstro` escrito vira um bando de 3 (`bando` em `tabelas.php`): as cópias nascem nas casas de chão livres mais perto, na mesma sala.

## 5. Regras que o teste confere (`tests/alas.php`)

1. A grade tem exatamente o tamanho do cabeçalho, e a borda é toda bloqueada (só `X` pode ficar na borda).
2. Só aparecem caracteres da legenda.
3. Toda casa de chão está numa sala, e toda sala tem `piso`, `parede` e `teto`.
4. Da `chegada` se alcança toda casa de chão, sem subir mais de 2 de altura de uma casa para a vizinha, considerando que uma porta `K` só abre depois que a chave dela foi alcançada (busca em largura com as chaves). Ou seja, nenhuma chave fica atrás da própria porta.
5. Todo objeto fica numa casa de chão, e nenhum objeto fica em cima de outro que bloqueia (baú, mesa, barril).
6. Contagens dentro da faixa do documento da ala: baús (6 a 12, contando os escondidos), santuários (1 ou 2), Guardião (exatamente 1, menos na Vila), monstros.
7. Nenhum monstro a menos de 6 casas de um santuário, e nenhum dentro de uma sala `segura`.
8. Toda casa `K` e `X` tem o objeto que a descreve (`porta` e `saida`).
9. Alturas: como a regra 4 já anda sem pulos, todo chão elevado precisa de degraus. Uma sacada que é só de enfeite deve ser parede, não chão.
10. Toda chave usada numa `porta` existe, e toda chave existe para alguma porta.
11. A Arena (ala 1000) não segue as contagens das outras: nada de santuário, Guardião, monstro, baú, porta ou saída; exatamente 1 `portal`, pelo menos 8 `nascer` e 3 `nascer ... chefe`, todos a 6 casas ou mais da `chegada`.

## 6. Exemplo pequeno

Uma sala de 12×9 com um estrado, tapete, colunas, tochas e quadros:

```
[ala]
numero = 9
nome = Exemplo
tamanho = 12x9
cor = #8C6F9A
nivel = 1-2
chegada = 6,7
olhar = norte

[mapa]
###BPB#P####
#..........#
t.C.2222.C.t
#...2222...#
#...rrrr...#
t.C.rrrr.C.t
#...rrrr...#
#...rrrr...#
#####XX#####

[salas]
A 1,1 10x8 nome="Sala de Exemplo" piso=lajota parede=tijolo teto=vigas:2 luz=quente:.7 tapete=#7E3A8E:#E8B84A estandarte=#2F5FA8 quadros=paisagem,retrato
B 4,2 4x2 nome="Estrado"

[objetos]
saida 5,8 ala=0 chegada=20,3
saida 6,8 ala=0 chegada=20,3
decor trono 5.5,2.4
decor lustre 6,4
monstro gosma 3,4 grupo=g1
bau 9,1 comum
```

O estrado (`2`) fica meia casa acima do chão, o máximo que se sobe de uma vez. Um estrado `4` precisaria de degraus `2` em volta: sem eles, o teste reclamaria que o estrado não se alcança. A sala `B` não diz piso, parede nem teto, e por isso herda da sala `A`, que a contém. Este exemplo está em `src/mundo/ala9.txt`, e o teste confere que ele passa.
