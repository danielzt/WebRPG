# Ala 0 · Vila de Lume

![Referência](../referencias/ala0-vila.png)

| | |
|---|---|
| Arquivo | `src/mundo/ala0.txt` |
| Tamanho | 44×36 |
| Céu | dia, com nuvens (depois do fim, entardecer com lanternas acesas) |
| Combate | nenhum. A ala inteira é `segura`. |
| Marco | o portão do castelo ao norte, com a ponte levadiça e as duas torres |

## Clima e paleta

Uma vilinha apertada ao pé do castelo, ensolarada e cheia de cor. É onde o jogador respira, compra e volta depois de morrer.

| Uso | Cor |
|---|---|
| Reboco das casas | `#EADFC4` |
| Vigas (enxaimel) | `#6B4A30` |
| Pedra da muralha | `#A8A090` |
| Calçamento | `#9A8E7A` e `#B8AA90` |
| Toldos | vermelho `#C0392B`, verde `#2F7A55`, azul `#2F5FA8`, sempre listrados com creme |
| Bandeirinhas | todas as cores das alas, em varais entre as casas |
| Luz | neutra, `1.0`, névoa `#D6ECF7` fraquinha |

## Como o jogador anda

Chega pela estrada ao sul. A praça fica no meio, com o chafariz e a chama do santuário. Cada canto da praça tem um serviço. Ao norte, o portão do castelo leva ao Pátio (ala 1). Depois do fim, uma porta baixa no muro leste leva às Catacumbas.

## Esboço

```
 TTTTTTTTTTTTTTTT[ portão X ]TTTTTTTTTTTTTTTTT
 T  torre                            torre   T
 T     ferreiro        ponte         mural   T
 hhhhh  (forja)    ~~~fosso~~~   (quadro)  hhh
 h casa                                   casa
 h      mercador     PRAÇA       curandeira  h
 h      (barraca)   chafariz     (casa)      h
 h                  chama                   S→ Catacumbas
 h casa   taverna                horta    casa
 hhhhhhhhhhhhhhhh[ estrada ]hhhhhhhhhhhhhhhhhh
```

## Lugares

| Lugar | Tamanho | Como é | Decoração |
|---|---|---|---|
| **Estrada de chegada** | 6×6 | Onde o herói aparece. | `arvore` dos dois lados, `carrinho` com `feno`, placa "Lume ↑". |
| **Praça** | 18×14 | Calçamento com um círculo de `,` (mosaico) em volta do chafariz. | `fonte` grande no centro (marco), `santuario` na frente dela (a chama do recomeço), bancos, `vaso-flor` nas janelas das casas, varais de bandeirinhas. |
| **Barraca do Mercador** | 4×3 | Barraca com toldo vermelho listrado, encostada numa casa. | `barraca cor=#C0392B`, `caixa`, `saco`, `jarro`, poções em fila no balcão. |
| **Forja do Ferreiro** | 6×5 | Telheiro aberto com a forja acesa (luz quente forte). | `bigorna`, `braseiro`, `barril` com água, `espada-parede`, `escudo-parede`. |
| **Casa da Curandeira** | 6×6, porta `D` | Interior pequeno, de piso de tábua, cheio de plantas. | `vaso-flor` em toda parte, ervas penduradas (`decor flores` com `cor=` alta), `caldeirao` com brilho verde, `cama`, tapete verde. |
| **Mural de Pedidos** | parede | Um quadro de cortiça na parede da torre, com papéis presos. | `P` com `quadros=mapa` e uma `vela` em cada lado. |
| **Taverna "O Caneco Torto"** | 8×6, porta `D` | Interior aconchegante, lareira `F` acesa, só de enfeite e para o mural de recordes. | `mesa` com `cadeira`, `barril` empilhado, `lampiao`, quadros de `natureza-morta`. Aqui fica o **placar** (tempo da campanha e Catacumbas). |
| **Ponte e portão** | 6×4 | O fosso `~` com a ponte de tábua por cima e o portão `X` na muralha `T`. | Duas `estatua-leao`, `B` estandartes azuis nas torres, duas tochas `t`. |
| **Horta** | 6×5 | Canteiros de terra com `H` baixa. Também é onde a Tratadora Lia cuida dos pets. | `cogumelos`, `flores`, `bonecotreino` vestido de espantalho, uma `raposa` e um `vagalume` de enfeite. |
| **Porta das Catacumbas** | 1 casa | Porta `K` velha no muro leste, trancada até derrotar Malvar. | `teia`, uma `vela` apagada. |
| **Lago da Vila** (marco 30) | 13×4, a noroeste | Água `~` ligada ao fosso, com um **píer** de tábua (linha 2, x 5–13) e, desde o marco 33, uma **ponte** sobre o fosso (x 11–12, linha 4) que sai direto da rua, entre dois lampiões, com banco e flores. A sala `K` tem `pesca`: de frente para essa água, Usar lança a linha. As árvores que ficavam ali foram para 12,1 e 13,2. | O pescador **Seu Tião** na margem (11,1), a `caixa` de iscas. |
| **Casa dos Heróis** (marcos 31 e 32) | 9×15 a oeste da praça (x 1–9, linhas 11–25) mais a sala dos troféus, 14×9 ao sul (x 1–14, linhas 26–34) | Era o bloco de fachada. Por fora continua igual (janelas `W` a leste e ao norte); a porta `D` (9,18) dá para a praça. Por dentro: **Quarto** (`M`, linhas 12–15), **Sala** (linhas 17–25, lareira `F` acesa) e **Sala dos Troféus** (`N`, 12×8 por dentro, só dos troféus), ligados por portas `D`. Piso de tábua, teto de vigas, luz quente, `casa` e `segura`. Uma por grupo. | 20 cantos `movel` que o grupo mobilia (marco 34); o **Livro dos Monstros** (4,28) e o **Livro dos Pets** (6,28) na Sala dos Troféus (marco 35); 11 `pedestal` com `trofeu=` (um por Guardião); o `aquario` com os peixes recordes; `candelabro` e `lustre`. |
| **Quintal** (marco 36) | 5×6 por dentro (x 10–14, linhas 20–25) | Cerca de madeira e grama, colado na Sala (porta `D` em 9,22, placa "Quintal"). Entra-se pela casa ou pelo **portãozinho** da cerca norte (12,19). | A árvore, flores, arbusto e os pets do herói. |

## Moradores

| NPC | Onde | Fala de exemplo |
|---|---|---|
| Mercador Teobaldo | barraca | "Poções fresquinhas! Bom, frescas. Bom, poções." |
| Ferreira Ruta | forja | "Traz a espada que eu deixo ela mais teimosa que você." |
| Curandeira Ilma | casa | "Senta. Respira. Pronto, novo em folha. São 10 moedas." |
| Zélia, a mercadora da noite | praça, só à noite | "Psiu! Coisas raras, só esta noite." Uma arma e duas peças raras, sorteadas a cada noite (marco 21). |
| Capitão Brás | taverna | "Precisa de braços fortes? Ou de flechas certeiras? Tenho gente boa, e barata. Quase." Aluga até 5 mercenários (marco 22). |
| Tratadora Lia | horta | "Todo herói precisa de um amigo de pelo. Ou de pena. Ou de escama!" Vende os pets (marco 14). |
| Menino Pipo | praça, correndo | "Meu avô virou estátua na cozinha do castelo! Ele estava provando a sopa." |
| Velha Dora | banco da praça | Conta a história da Pedra da Aurora em 3 falas, uma por visita. |
| Mestre Gaspar, organizador dos jogos | Tenda dos Jogos, ao norte, ao lado do Mural (32,7) | Abre a Arena dos Desafios ([ala1000-arena.md](ala1000-arena.md)) depois do Rei das Gosmas. Antes: "Volte quando vencer o Rei das Gosmas." |
| Seu Tião, o pescador | margem do lago | "O lago tem peixe de dia e outros só de noite. E de vez em quando uma bota." Mostra os 12 peixes, o recorde do grupo de cada um (quem e quantos cm) e o maior de cada herói (marco 30). |

## A pescaria (marco 30)

Placas em cima das portas (`decor placa x,y texto="…" olha=…`): Casa dos Heróis, Taverna e Curandeira. A **Taverna O Caneco Torto** mudou para o sul, a leste da estrada (x 26–35, linhas 32–34, porta em 30,31), para dar lugar à casa.

De frente para a água do Lago, **Usar** lança a linha (a vara toma o lugar da arma e a boia cai na água). Depois de uns segundos a boia afunda e aparece "! ATACAR !": há pouco mais de um segundo para apertar **Atacar** ou **Usar** (antes da hora com Atacar, o peixe se assusta e a espera recomeça). Acertou o momento, o peixe pula para fora da água; sem briga. Andar, pular, esquivar ou Usar de novo recolhem a linha. Os 12 peixes, os tamanhos, o ouro e as chances ficam em `tabelas.php` (`pesca`); três só mordem à noite, e de vez em quando vem uma tralha (bota velha, chapéu do Malvar, chaleira). O peixe vira ouro na hora (o servidor confere), o maior de cada espécie fica no caderno da ficha do herói, e o maior do grupo vira o **recorde**, que nada no aquário da casa.

## A casa do grupo (marcos 31 e 32)

Cada canto `movel` mostra uma **plaquinha de venda** (que não atrapalha a passagem) até o grupo comprar algo, com o nome e a faixa de preço nas três mais perto. Usar perto abre as opções (2 a 4, de 80 a 30000 de ouro, em `tabelas.php`, `casa`): quem compra paga do próprio ouro e o móvel fica para o grupo todo (o servidor confere o preço e o ouro). Com cama, Usar nela deixa **dormir** (vida, mana e mercenários cheios). Na Sala dos Troféus, cada Guardião vencido pelo grupo aparece em miniatura no seu pedestal (o modelo 3D, ou o desenho no modo simples). O que fica dentro só é mostrado com o herói na casa ou perto da porta; de longe, a porta aparece fechada.

## Objetos de jogo

- `chegada` na estrada, olhando para o norte.
- 1 `santuario` na praça.
- `saida` no portão → ala 1.
- `porta catacumbas` com `chave=coroa` (dada ao vencer Malvar).
- Nenhum monstro e nenhum baú. O teste da Vila aceita 0 baús e 0 Guardiões.

## Depois de liberar cada ala

Uma barraca nova aparece na praça com o vendedor que voltou a ser gente daquela ala (por exemplo, o cozinheiro depois da ala 2). As lanternas da vila ganham a cor da ala liberada.

## Os livros (marco 35)

Dois atris na Sala dos Troféus, de graça. Usar (F) abre o livro: o que ainda não foi descoberto é só a silhueta; o resto aparece em 3D detalhado, girando (no modo 2D, o desenho), com o ataque, a vida, como se defender e onde mora. Cada Guardião tem uma folha dupla dourada. No Livro dos Pets, cada silhueta diz como conseguir o pet. Textos em `public/js/livros.js`.

## O quintal (marco 36)

O pet comprado é do herói para sempre. Um anda com ele; os outros passeiam no quintal, cada um no seu canto. Olhando para um pet aparecem o nome e o que ele faz (e se já é adulto); **Usar** leva ele, e o que estava com o herói fica no quintal. Cada pessoa vê os próprios pets.
