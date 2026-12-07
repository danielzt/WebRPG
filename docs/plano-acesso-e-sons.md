# Plano: acesso pelo navegador, lobby e sons

Os dois marcos entre o cooperativo (marco 6) e a Vila (marco 7). As duas partes estão feitas, esperando o teste no celular e o ouvido de quem joga.
Quando aprovado, entra na tabela de marcos do `plano.md` e o §11.1 é atualizado.

## Parte 1. Acesso pelo navegador e lobby (marco 6.1)

### O que muda para quem joga

1. **Abrir o jogo cai no lobby**, depois da senha geral (que o aparelho lembra). O lobby tem quatro partes:
   - **Suas campanhas:** as que este navegador criou ou em que entrou, com os seus heróis de cada uma.
   - **Jogando agora:** as campanhas visíveis (sem chave) com alguém jogando, de qualquer pessoa. Cada linha mostra
     os heróis que estão jogando (nome, classe, nível) e a ala. Tocar entra.
   - **Entrar por chave:** um campo para digitar a chave de uma campanha fechada.
   - **Nova campanha.**
2. **Nova campanha** pergunta uma coisa: *"Qualquer um pode entrar?"*
   - **Sim, sem chave:** a campanha aparece em *Jogando agora* para todos enquanto alguém joga.
   - **Não, com chave:** o jogo gera uma chave (6 letras, como `KTRBMX`). A campanha **não** aparece no lobby;
     só entra quem digitar a chave.
3. **Entrar numa campanha** (minha ou do lobby) mostra os heróis dela:
   - os **meus** (criados neste navegador) podem ser escolhidos para jogar;
   - os dos outros aparecem apagados, só para saber quem está lá;
   - **+ Criar herói** cria um herói meu (até 4 heróis por campanha, somando todo mundo).
4. **Durante o jogo**, o topo da tela mostra a chave das campanhas fechadas (`Chave KTRBMX`), para passar a quem
   quiser entrar. Nas abertas, mostra *Campanha aberta*.
5. **Se o navegador perder os dados**, a pessoa perde o acesso às campanhas e aos heróis dela. Aceito por agora.
   A campanha continua existindo para os outros. Depois podemos ligar tudo a uma conta de usuário.

### Como funciona por dentro

- **O dono do herói é quem tem o token dele.** O token já existe (um por herói, criado no servidor). Hoje ele é
  trocado toda vez que alguém toca no herói da lista; isso acaba. O token só é dado ao criar o herói e fica no
  navegador. Sem token, não dá para jogar com aquele herói.
- **No navegador** (`localStorage`), uma lista só:
  `lume.campanhas = [{ codigo, chave, herois: [{ id, nome, classe, token }] }]`.
- **No servidor:**
  - `campaigns` ganha `chave` (6 letras sem vogais, única, ou vazia nas abertas). O código de 5 letras de hoje
    continua só como identificação interna.
  - A senha geral `zana` continua em todas as rotas de entrada. Some a rota `POST entrar` (a que trocava o token).
  - `GET lobby`: só as campanhas abertas com algum herói que consultou `api/mundo` nos últimos 2 minutos,
    com os heróis e a ala de cada um. As fechadas nunca aparecem.
  - `POST campanha {aberta}` cria a campanha e devolve o código e, se fechada, a chave.
  - `POST herois {codigo}` (aberta, ou uma das minhas) ou `{chave}` (fechada) lista os heróis da campanha, sem
    tokens. Uma fechada só se abre pela chave; chave errada é 404, sem dizer se existe.
  - `POST heroi {codigo ou chave, nome, classe, atributos}` cria o herói e devolve o token.
  - `POST eu`, `salvar` e `mundo` continuam pelo token, como hoje.
- **Para o futuro (conta de usuário):** a conta só precisa guardar a lista `lume.campanhas` no servidor.
  Nada do resto muda.

### Telas

- **Lobby** (deitado, em colunas): *Suas campanhas* | *Jogando agora* | *Entrar por chave* e *Nova campanha*.
- **Nova campanha:** dois botões grandes, *Qualquer um entra* e *Com chave*.
- **Campanha:** os heróis (os seus para escolher, os dos outros apagados), *+ Criar herói* e, se fechada, a chave em destaque.
- **Criar herói:** a mesma de hoje.
- **No jogo:** a faixa do topo com a campanha e a chave.

### O que acontece com o que já existe

- As campanhas de teste (locais e em produção) ficam **sem chave**.
- Os heróis que já existem passam para quem tiver o token deles no navegador: o jogo copia o `lume.token` de hoje
  para a lista nova na primeira vez. Quem não tiver o token perde o acesso. Hoje são só heróis de teste.

### Pronto quando

Um PC cria uma campanha fechada e joga. Um celular não a vê no lobby, entra pela chave, cria o próprio herói e
não consegue escolher o herói do PC. Uma campanha aberta aparece em *Jogando agora* para o celular e some
2 minutos depois que ninguém joga. Depois de fechar e abrir o navegador, os dois voltam direto aos seus heróis.

### Testes

- **Servidor:** chave certa e errada, fechada que não aparece no lobby, lobby sem chave e sem token,
  campanha parada que some do lobby, e herói que não se escolhe sem token.
- **Navegador:** dois aparelhos, como no teste do cooperativo.

## Parte 2. Sons básicos (marco 6.2)

### Como

- **Sons gerados no próprio navegador** (Web Audio: osciladores e ruído com envelope), sem arquivos de áudio.
  Combina com o pixel art, pesa quase nada e não precisa baixar nada. Tudo num arquivo novo, `public/js/sons.js`,
  com uma função: `som('acerto', { x, z })`.
- **Som com lugar:** quando o som vem de um ponto (monstro, amigo), o volume cai com a distância e o som vai
  para a esquerda ou a direita conforme o lado (`StereoPanner`). Longe de 12 casas, não toca.
- **Variação:** cada som muda um pouco de tom a cada vez, para não cansar.
- **Liga e desliga:** tecla `M` e um botão de som no canto. O jogo lembra a escolha no navegador.
- **Celular:** o som só pode começar depois de um toque. O botão *Jogar* já é esse toque.

### Lista de sons

| Quando | Som |
|---|---|
| Ataque da espada / maça | zunido curto / pancada grave |
| Flecha / Dardo Arcano | corda soltando / brilho subindo |
| Acertar um monstro | estalo seco (mais grave no golpe forte) |
| Monstro avisa que vai atacar | rosnado ou chiado curto, um por tipo (gosma borbulha, rato chia, morcego guincha, goblin grunhe) |
| Herói leva dano | baque e um "ui" grave |
| Bloqueio do escudo | metal batendo |
| Esquiva / pulo | sopro rápido / pulinho |
| Monstro cai | puf com a fumaça |
| Herói cai | descida triste |
| Subiu de nível | arpejo alegre |
| Baú, ouro e poção | moedas / gole |
| Pegar chave | tilintar |
| Grade abrindo / passagem secreta | rangido de ferro / pedra arrastando |
| Santuário aceso | acorde suave |
| Rei das Gosmas | pulo (subindo), queda (estrondo), dividir (borbulha grande) |
| Amigo pede ajuda | dois toques de alerta |
| Ataques dos amigos | os mesmos sons, mais baixos e com lugar |
| Botões das telas | clique |

Fica de fora agora: música por ala e passos (já estão no marco 13, acabamento).

### Pronto quando

Jogando a ala 1, cada ação da lista tem som. O aviso do monstro dá para ouvir antes do golpe, porque ajuda a
desviar. O som não pesa no celular simples e o botão de som desliga tudo.

## Ordem

Primeiro o acesso (6.1), porque muda as telas de entrada e a forma de entrar no jogo. Depois os sons (6.2).
Os dois podem ser publicados separados.

## Decidido (2026-12-06)

1. **A senha geral `zana` fica:** é a proteção contra as crianças. Ela vem antes do lobby, e o aparelho lembra.
2. **A chave** tem 6 letras sem vogais (`KTRBMX`).
3. **"Jogando agora"** é quem jogou nos últimos 2 minutos, o que inclui quem está jogando naquele instante.
4. **Campanha aberta parada** só volta pelas *Suas campanhas* de quem já entrou.
5. **Campanhas paradas** continuam sumindo depois de 90 dias sem ninguém entrar.
