<?php
/**
 * Os números do jogo num lugar só (AGENTS.md). O servidor usa para conferir fichas; o cliente baixa em api/tabelas.
 * Valores por nível vêm como [base, por nível]: vida da gosma = 6 + 3 × nível.
 */
return [
    'heroi' => [
        'nivelAgora' => 9,                  // teto de nível enquanto só a ala 1 existe (marco 7); sobe com as alas
        'atributoInicial' => 3, 'bonusClasse' => 2, 'pontosIniciais' => 5, 'pontosPorNivel' => 2, 'nivelMaximo' => 20,
        'xpPorNivel' => 20,                 // XP do nível n para o n+1: 20 × n²
        'vida' => [10, 4, 3],               // 10 + 4 × Vigor + 3 × nível
        'mana' => [0, 2, 1],                // 2 × Inteligência + nível
        'velocidade' => [3.4, 0.04],        // casas/s: 3,4 + 0,04 × Agilidade
        'corrida' => 1.6,                   // segurando Shift
        'defesaPorVigor' => 0.02,           // cada ponto de Vigor tira 2% do dano recebido
        'manaPorSegundo' => 0.5,
        'pocoesIniciais' => 3, 'pocaoCura' => 0.4, // a poção cura 40% da vida
        'esquiva' => ['distancia' => 2.2, 'duracao' => 0.22, 'recarga' => 1.6, 'recargaPorAgilidade' => 0.05],
        'difNivel' => 0.1,                  // cada nível de diferença muda o dano em 10%, para os dois lados
    ],
    'classes' => [
        'guerreiro' => [
            'nome' => 'Guerreiro', 'principal' => 'for', 'arma' => 'espada', 'descricao' => 'Espada que acerta todos na frente. Aguenta e bate forte.',
            'ataque' => ['tipo' => 'arco', 'dano' => [2, 0.8], 'atributo' => 'for', 'alcance' => 1.7, 'abertura' => 0.9, 'recarga' => 0.5],
            'habilidades' => [
                ['id' => 'golpeForte', 'nome' => 'Golpe Forte', 'nivel' => 1, 'recarga' => 6, 'mana' => 0, 'multiplica' => 2.5],
                ['id' => 'investida', 'nome' => 'Investida', 'nivel' => 3, 'recarga' => 8, 'mana' => 0, 'distancia' => 3.5, 'multiplica' => 1.5, 'tonto' => 1],
                ['id' => 'furia', 'nome' => 'Fúria', 'nivel' => 5, 'recarga' => 20, 'mana' => 0, 'duracao' => 6, 'multiplica' => 1.5, 'rapido' => 0.6],
                ['id' => 'giratorio', 'nome' => 'Golpe Giratório', 'nivel' => 7, 'recarga' => 9, 'mana' => 0, 'raio' => 2.1, 'multiplica' => 1.8],
                ['id' => 'golpeFinal', 'nome' => 'Golpe Final', 'nivel' => 9, 'recarga' => 25, 'mana' => 0, 'multiplica' => 5],
            ],
        ],
        'guardiao' => [
            'nome' => 'Guardião', 'principal' => 'vig', 'arma' => 'maca', 'descricao' => 'Maça e escudo: segurar a esquiva levanta o escudo e bloqueia o que vem da frente.',
            'ataque' => ['tipo' => 'golpe', 'dano' => [2, 0.6], 'atributo' => 'for', 'alcance' => 1.6, 'abertura' => 0.6, 'recarga' => 0.55],
            'escudo' => 0.8, // tira 80% do dano que vem da frente
            'habilidades' => [
                ['id' => 'provocar', 'nome' => 'Provocar', 'nivel' => 1, 'recarga' => 10, 'mana' => 0, 'raio' => 8, 'duracao' => 4, 'protege' => 0.5],
                ['id' => 'bloqueio', 'nome' => 'Bloqueio Perfeito', 'nivel' => 3, 'recarga' => 10, 'mana' => 0, 'duracao' => 2, 'devolve' => 0.5], // bloqueia tudo e devolve metade
                ['id' => 'muralha', 'nome' => 'Muralha', 'nivel' => 5, 'recarga' => 18, 'mana' => 0, 'duracao' => 6, 'protege' => 0.5],
                ['id' => 'segundaChance', 'nome' => 'Segunda Chance', 'nivel' => 7, 'recarga' => 60, 'mana' => 0, 'duracao' => 12, 'volta' => 0.3],
                ['id' => 'golpeEscudo', 'nome' => 'Golpe de Escudo', 'nivel' => 9, 'recarga' => 8, 'mana' => 0, 'multiplica' => 1.5, 'tonto' => 2.5],
            ],
        ],
        'arqueiro' => [
            'nome' => 'Arqueiro', 'principal' => 'agi', 'arma' => 'arco', 'descricao' => 'Flechas de longe. Rápido e com a melhor esquiva.',
            'ataque' => ['tipo' => 'flecha', 'dano' => [1, 0.8], 'atributo' => 'agi', 'alcance' => 14, 'velocidade' => 12, 'recarga' => 0.6],
            'habilidades' => [
                ['id' => 'tiroDuplo', 'nome' => 'Tiro Duplo', 'nivel' => 1, 'recarga' => 5, 'mana' => 0, 'abertura' => 0.12],
                ['id' => 'armadilha', 'nome' => 'Armadilha', 'nivel' => 3, 'recarga' => 12, 'mana' => 0, 'multiplica' => 3, 'tonto' => 3, 'dura' => 40],
                ['id' => 'veneno', 'nome' => 'Flecha Envenenada', 'nivel' => 5, 'recarga' => 8, 'mana' => 0, 'porSegundo' => 0.6, 'duracao' => 5],
                ['id' => 'passoLeve', 'nome' => 'Passo Leve', 'nivel' => 7, 'recarga' => 20, 'mana' => 0, 'duracao' => 5, 'rapido' => 1.3], // invisível até atacar
                ['id' => 'chuva', 'nome' => 'Chuva de Flechas', 'nivel' => 9, 'recarga' => 18, 'mana' => 0, 'longe' => 5, 'raio' => 2.4, 'multiplica' => 2.5],
            ],
        ],
        'mago' => [
            'nome' => 'Mago', 'principal' => 'int', 'arma' => 'cajado', 'descricao' => 'Dardo Arcano de longe e magias com mana. A primeira é Cura.',
            'ataque' => ['tipo' => 'dardo', 'dano' => [1, 0.7], 'atributo' => 'int', 'alcance' => 12, 'velocidade' => 9, 'recarga' => 0.55],
            'habilidades' => [
                ['id' => 'cura', 'nome' => 'Cura', 'nivel' => 1, 'recarga' => 2, 'mana' => 4, 'cura' => [4, 1]], // 4 + Inteligência
                ['id' => 'lentidao', 'nome' => 'Lentidão', 'nivel' => 3, 'recarga' => 6, 'mana' => 5, 'alcance' => 6, 'abertura' => 0.8, 'duracao' => 5, 'lento' => 0.4],
                ['id' => 'bolaFogo', 'nome' => 'Bola de Fogo', 'nivel' => 5, 'recarga' => 4, 'mana' => 8, 'raio' => 1.8, 'multiplica' => 2],
                ['id' => 'escudoArcano', 'nome' => 'Escudo Arcano', 'nivel' => 7, 'recarga' => 20, 'mana' => 10, 'duracao' => 8, 'absorve' => [10, 3]], // 10 + 3 × Inteligência
                ['id' => 'relampago', 'nome' => 'Relâmpago', 'nivel' => 9, 'recarga' => 6, 'mana' => 12, 'alcance' => 8, 'salto' => 3, 'saltos' => 3, 'multiplica' => 2, 'cai' => 0.8],
            ],
        ],
    ],
    // comportamento: corpo (vem até você), enxame (rápido, em bando), mergulho (voa e mergulha com aviso)
    'monstros' => [
        'gosma'  => ['nome' => 'Gosma', 'vida' => [6, 3], 'dano' => [2, 1], 'velocidade' => 1.1, 'alcance' => 0.9, 'aviso' => 0.5, 'recarga' => 1.4, 'xp' => [4, 2], 'ouro' => [1, 1], 'comportamento' => 'corpo', 'raio' => 0.3],
        'rato'   => ['nome' => 'Rato Gigante', 'vida' => [3, 2], 'dano' => [1, 1], 'velocidade' => 2.3, 'alcance' => 0.8, 'aviso' => 0.3, 'recarga' => 1.0, 'xp' => [2, 1], 'ouro' => [0, 1], 'comportamento' => 'enxame', 'raio' => 0.22],
        'morcego' => ['nome' => 'Morcego', 'vida' => [4, 2], 'dano' => [2, 1], 'velocidade' => 1.8, 'alcance' => 0.7, 'aviso' => 0.6, 'recarga' => 2.6, 'xp' => [4, 2], 'ouro' => [1, 1], 'comportamento' => 'mergulho', 'raio' => 0.25, 'mergulho' => 6],
        'golem'  => ['nome' => 'Golem', 'vida' => [20, 6], 'dano' => [5, 1.5], 'velocidade' => 0.9, 'alcance' => 1.1, 'aviso' => 0.9, 'recarga' => 2.0, 'xp' => [14, 4], 'ouro' => [4, 2], 'comportamento' => 'corpo', 'raio' => 0.34],
        'goblin' => ['nome' => 'Goblin', 'vida' => [10, 4], 'dano' => [3, 1], 'velocidade' => 1.6, 'alcance' => 1.4, 'aviso' => 0.6, 'recarga' => 1.5, 'xp' => [8, 3], 'ouro' => [3, 2], 'comportamento' => 'corpo', 'raio' => 0.28],
    ],
    'guardioes' => [
        // fase 1: pula até o herói (a sombra avisa onde cai) e descansa; fase 2 (metade da vida): divide em gosmas, a coroa precisa cair
        'rei-gosmas' => ['nome' => 'Rei das Gosmas', 'nivel' => 4, 'vida' => 110, 'dano' => 7, 'ondaRaio' => 1.7, 'avisoPulo' => 0.9, 'descanso' => 1.6,
            'media' => ['vida' => 26, 'dano' => 4, 'tamanho' => 0.7], 'pequena' => ['vida' => 9, 'dano' => 3, 'tamanho' => 0.45],
            'xp' => 120, 'ouro' => 60, 'fragmento' => 1, 'chave' => 'bronze'],
        // fase 1: atira pães de pedra em arco (a sombra mostra onde caem) e mexe o caldeirão, que solta gosmas;
        // fase 2 (metade da vida): investida com as panelas, e fica tonto se errar. Perto de um forno fica vermelho e lento.
        'cozinheiro-pedra' => ['nome' => 'Cozinheiro de Pedra', 'nivel' => 7, 'vida' => 320, 'dano' => 9, 'velocidade' => 1.1,
            'pao' => ['dano' => 6, 'raio' => 0.9, 'voo' => 1.1, 'intervalo' => 1.9], 'caldeirao' => ['cada' => 3, 'gosmas' => 2, 'vida' => 14, 'dano' => 3],
            'investida' => ['aviso' => 0.8, 'velocidade' => 8, 'dura' => 1.3, 'dano' => 14, 'tonto' => 2, 'intervalo' => 2.2],
            'forno' => ['raio' => 1.8, 'lento' => 0.5, 'dura' => 3],
            'xp' => 260, 'ouro' => 120, 'fragmento' => 2, 'chave' => 'prata'],
    ],
    // itens (marco 7): arma da classe e armadura, com raridade pela cor do nome. Um item é
    // {id, t: arma|armadura, b: classe ou tipo de armadura, r: raridade, n: nível, m: melhorias do ferreiro}.
    'itens' => [
        'raridades' => [ // chance em 100 ao cair; mult multiplica o bônus; o preço sobe com mult²
            'comum' => ['nome' => 'Comum', 'cor' => '#E8ECF2', 'mult' => 1, 'chance' => 70],
            'verde' => ['nome' => 'Incomum', 'cor' => '#6FD87A', 'mult' => 1.3, 'chance' => 22],
            'azul' => ['nome' => 'Raro', 'cor' => '#6FB0FF', 'mult' => 1.7, 'chance' => 7],
            'dourado' => ['nome' => 'Lendário', 'cor' => '#F2C14E', 'mult' => 2.3, 'chance' => 1],
        ],
        'armas' => ['guerreiro' => 'Espada', 'guardiao' => 'Maça', 'arqueiro' => 'Arco', 'mago' => 'Cajado'], // só a classe usa
        'armaDano' => [0.1, 0.06],          // dano a mais: 10% + 6% por nível, vezes a raridade
        'armaduras' => [
            'couro' => ['nome' => 'Gibão de Couro', 'defesa' => [0.03, 0.012], 'pede' => 'agi'],
            'malha' => ['nome' => 'Cota de Malha', 'defesa' => [0.05, 0.02], 'pede' => 'for'],
            'manto' => ['nome' => 'Manto Encantado', 'defesa' => [0.02, 0.01], 'mana' => [2, 1], 'pede' => 'int'],
        ],
        'pede' => [3, 1],                   // um item de nível n pede 3 + n no atributo (a arma, no atributo da classe)
        'defesaMax' => 0.6,
        'melhorar' => 0.2, 'melhorarMax' => 3, // cada + do ferreiro: +20% no bônus, até +3
        'preco' => [20, 12],                // (20 + 12 × nível) × mult²; o mercador compra pela metade
        'mochila' => 12,
        'chanceMonstro' => 0.08,            // chance de um monstro soltar item ao morrer
        'chanceBau' => ['comum' => 0.5, 'raro' => 0.9, 'segredo' => 1], 'bauMelhor' => ['comum' => 0, 'raro' => 1, 'segredo' => 2],
    ],
    'alasProntas' => [0, 1, 2], // as portas para alas que ainda não existem avisam "em breve"
    'vila' => ['sopa' => 6, 'pocao' => 8, 'cura' => 10, 'nivelLoja' => [4, 3]], // a loja vende até o nível 4 + 3 por Guardião vencido
    // pedidos do mural: de cada herói, três por vez; quebrar conta qualquer coisa quebrada
    'pedidos' => [
        ['id' => 'gosmas', 'texto' => 'Derrote 12 gosmas', 'alvo' => 'gosma', 'quantos' => 12, 'ouro' => 25, 'xp' => 30],
        ['id' => 'ratos', 'texto' => 'Espante 15 ratos gigantes', 'alvo' => 'rato', 'quantos' => 15, 'ouro' => 25, 'xp' => 30],
        ['id' => 'morcegos', 'texto' => 'Derrube 8 morcegos', 'alvo' => 'morcego', 'quantos' => 8, 'ouro' => 30, 'xp' => 40],
        ['id' => 'goblins', 'texto' => 'Vença 6 goblins', 'alvo' => 'goblin', 'quantos' => 6, 'ouro' => 45, 'xp' => 60],
        ['id' => 'quebrar', 'texto' => 'Quebre 10 caixas, barris ou vasos', 'alvo' => 'quebrar', 'quantos' => 10, 'ouro' => 15, 'xp' => 20],
    ],
    'alas' => ['Vila de Lume', 'Pátio e Jardins', 'Cozinhas e Adegas', 'Biblioteca e Torre', 'Subterrâneo', 'Salões Reais', 'Sala do Trono'],
    'baus' => ['comum' => [6, 12], 'raro' => [15, 25], 'segredo' => [25, 40], 'pocaoChance' => 0.5], // ouro de mín a máx
    // o que quebra com golpes, e o que fica no lugar (null: some). Itens únicos (estátua do rei, poço, pedestal,
    // santuário, baú, chave, pergaminho) não quebram, nem a decoração marcada `unico` na ala (uma pista). Volta junto com os monstros (renascer).
    'quebraveis' => [
        'barril' => ['vida' => 4, 'resto' => 'destrocos'], 'caixa' => ['vida' => 4, 'resto' => 'destrocos'],
        'mesa' => ['vida' => 5, 'resto' => 'destrocos'], 'cama' => ['vida' => 5, 'resto' => 'destrocos'],
        'banco' => ['vida' => 3, 'resto' => 'destrocos'], 'carrinho' => ['vida' => 6, 'resto' => 'destrocos'],
        'bonecotreino' => ['vida' => 6, 'resto' => 'destrocos'], 'jarro' => ['vida' => 1, 'resto' => 'cacos'],
        'vaso-flor' => ['vida' => 2, 'resto' => 'cacos'], 'lampiao' => ['vida' => 2, 'resto' => 'cacos'],
        'feno' => ['vida' => 3, 'resto' => null], 'flores' => ['vida' => 1, 'resto' => null],
        'cogumelos' => ['vida' => 1, 'resto' => null], 'vela' => ['vida' => 1, 'resto' => null],
        'arvore' => ['vida' => 14, 'resto' => 'toco'], 'estatua-leao' => ['vida' => 16, 'resto' => 'escombros'],
        'armario' => ['vida' => 6, 'resto' => 'destrocos'], 'cadeira' => ['vida' => 2, 'resto' => 'destrocos'],
    ],
    'quebrar' => ['ouroChance' => 0.35, 'ouro' => [1, 3], 'pocaoChance' => 0.05], // o que sai de dentro
    'bando' => 3,           // cada monstro escrito na ala vira 3 (Ala::comBando)
    'monstroAcorda' => 7,   // casas de caminho até o herói para o grupo acordar
    'monstroDesiste' => 16, // longe assim, ele volta para casa
    'renascer' => 1800,     // s de jogo na ala (só conta com herói nela) até o monstro morto voltar
    'renascerLonge' => 10,  // casas: nunca renasce com herói mais perto que isso da origem
];
