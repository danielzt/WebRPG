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

## Objetos de jogo

- `chegada` na estrada, olhando para o norte.
- 1 `santuario` na praça.
- `saida` no portão → ala 1.
- `porta catacumbas` com `chave=coroa` (dada ao vencer Malvar).
- Nenhum monstro e nenhum baú. O teste da Vila aceita 0 baús e 0 Guardiões.

## Depois de liberar cada ala

Uma barraca nova aparece na praça com o vendedor que voltou a ser gente daquela ala (por exemplo, o cozinheiro depois da ala 2). As lanternas da vila ganham a cor da ala liberada.
