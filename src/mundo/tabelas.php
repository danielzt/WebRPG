<?php
/**
 * Os números do jogo num lugar só (AGENTS.md). O servidor usa para conferir fichas; o cliente baixa em api/tabelas.
 * Valores por nível vêm como [base, por nível]: vida da gosma = 6 + 3 × nível.
 */
return [
    'heroi' => [
        'atributoInicial' => 3, 'bonusClasse' => 2, 'pontosIniciais' => 5, 'pontosPorNivel' => 2, 'nivelMaximo' => 20,
        'xpPorNivel' => 20,                 // XP do nível n para o n+1: 20 × n²
        'vida' => [10, 4, 3],               // 10 + 4 × Vigor + 3 × nível
        'mana' => [0, 2, 1],                // 2 × Inteligência + nível
        'velocidade' => [2.4, 0.04],        // casas/s: 2,4 + 0,04 × Agilidade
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
            'habilidade' => ['id' => 'golpeForte', 'nome' => 'Golpe Forte', 'recarga' => 6, 'mana' => 0, 'multiplica' => 2.5],
        ],
        'guardiao' => [
            'nome' => 'Guardião', 'principal' => 'vig', 'arma' => 'maca', 'descricao' => 'Maça e escudo: segurar a esquiva levanta o escudo e bloqueia o que vem da frente.',
            'ataque' => ['tipo' => 'golpe', 'dano' => [2, 0.6], 'atributo' => 'for', 'alcance' => 1.6, 'abertura' => 0.6, 'recarga' => 0.55],
            'escudo' => 0.8, // tira 80% do dano que vem da frente
            'habilidade' => ['id' => 'provocar', 'nome' => 'Provocar', 'recarga' => 10, 'mana' => 0, 'raio' => 8, 'duracao' => 4, 'protege' => 0.5],
        ],
        'arqueiro' => [
            'nome' => 'Arqueiro', 'principal' => 'agi', 'arma' => 'arco', 'descricao' => 'Flechas de longe. Rápido e com a melhor esquiva.',
            'ataque' => ['tipo' => 'flecha', 'dano' => [1, 0.8], 'atributo' => 'agi', 'alcance' => 14, 'velocidade' => 12, 'recarga' => 0.6],
            'habilidade' => ['id' => 'tiroDuplo', 'nome' => 'Tiro Duplo', 'recarga' => 5, 'mana' => 0, 'abertura' => 0.12],
        ],
        'mago' => [
            'nome' => 'Mago', 'principal' => 'int', 'arma' => 'cajado', 'descricao' => 'Dardo Arcano de longe e magias com mana. A primeira é Cura.',
            'ataque' => ['tipo' => 'dardo', 'dano' => [1, 0.7], 'atributo' => 'int', 'alcance' => 12, 'velocidade' => 9, 'recarga' => 0.55],
            'habilidade' => ['id' => 'cura', 'nome' => 'Cura', 'recarga' => 2, 'mana' => 4, 'cura' => [4, 1]], // 4 + Inteligência
        ],
    ],
    // comportamento: corpo (vem até você), enxame (rápido, em bando), mergulho (voa e mergulha com aviso)
    'monstros' => [
        'gosma'  => ['nome' => 'Gosma', 'vida' => [6, 3], 'dano' => [2, 1], 'velocidade' => 1.1, 'alcance' => 0.9, 'aviso' => 0.5, 'recarga' => 1.4, 'xp' => [4, 2], 'ouro' => [1, 1], 'comportamento' => 'corpo', 'raio' => 0.3],
        'rato'   => ['nome' => 'Rato Gigante', 'vida' => [3, 2], 'dano' => [1, 1], 'velocidade' => 2.3, 'alcance' => 0.8, 'aviso' => 0.3, 'recarga' => 1.0, 'xp' => [2, 1], 'ouro' => [0, 1], 'comportamento' => 'enxame', 'raio' => 0.22],
        'morcego' => ['nome' => 'Morcego', 'vida' => [4, 2], 'dano' => [2, 1], 'velocidade' => 1.8, 'alcance' => 0.7, 'aviso' => 0.6, 'recarga' => 2.6, 'xp' => [4, 2], 'ouro' => [1, 1], 'comportamento' => 'mergulho', 'raio' => 0.25, 'mergulho' => 6],
        'goblin' => ['nome' => 'Goblin', 'vida' => [10, 4], 'dano' => [3, 1], 'velocidade' => 1.6, 'alcance' => 1.4, 'aviso' => 0.6, 'recarga' => 1.5, 'xp' => [8, 3], 'ouro' => [3, 2], 'comportamento' => 'corpo', 'raio' => 0.28],
    ],
    'guardioes' => [
        // fase 1: pula até o herói (a sombra avisa onde cai) e descansa; fase 2 (metade da vida): divide em gosmas, a coroa precisa cair
        'rei-gosmas' => ['nome' => 'Rei das Gosmas', 'nivel' => 4, 'vida' => 110, 'dano' => 7, 'ondaRaio' => 1.7, 'avisoPulo' => 0.9, 'descanso' => 1.6,
            'media' => ['vida' => 26, 'dano' => 4, 'tamanho' => 0.7], 'pequena' => ['vida' => 9, 'dano' => 3, 'tamanho' => 0.45],
            'xp' => 120, 'ouro' => 60, 'fragmento' => 1, 'chave' => 'bronze'],
    ],
    'baus' => ['comum' => [6, 12], 'raro' => [15, 25], 'segredo' => [25, 40], 'pocaoChance' => 0.5], // ouro de mín a máx
    'monstroAcorda' => 7,   // casas de caminho até o herói para o grupo acordar
    'monstroDesiste' => 16, // longe assim, ele volta para casa
    'renascer' => 1800,     // s de jogo na ala (só conta com herói nela) até o monstro morto voltar
    'renascerLonge' => 10,  // casas: nunca renasce com herói mais perto que isso da origem
];
