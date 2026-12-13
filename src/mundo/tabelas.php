<?php
/**
 * Os números do jogo num lugar só (AGENTS.md). O servidor usa para conferir fichas; o cliente baixa em api/tabelas.
 * Valores por nível vêm como [base, por nível]: vida da gosma = 6 + 3 × nível.
 */
return [
    'heroi' => [
        'nivelAgora' => 30,                 // teto de nível de hoje: 30 com o Ato 2
        // habilidade melhorada (nome com +): 10 níveis depois de liberar. Multiplica dano/cura, duração, raio e recarga.
        'melhora' => ['niveis' => 10, 'mais' => 1.4, 'dura' => 1.3, 'raio' => 1.2, 'recarga' => 0.75],
        'atributoInicial' => 3, 'bonusClasse' => 2, 'pontosIniciais' => 5, 'pontosPorNivel' => 2, 'nivelMaximo' => 30,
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
            'ataque' => ['tipo' => 'arco', 'dano' => [2, 0.8], 'atributo' => 'for', 'alcance' => 1.7, 'abertura' => 0.9, 'recarga' => 0.5,
                // combo de 3 (public/js/golpes.js): corte diagonal, revés largo e golpe de cima (mais forte, estreito, empurra)
                'combo' => [
                    ['dano' => 1, 'abertura' => 0.87, 'som' => 'espada'],
                    ['dano' => 1, 'abertura' => 1.22, 'som' => 'espada2'],
                    ['dano' => 1.6, 'abertura' => 0.52, 'alcance' => 2, 'recarga' => 1.4, 'empurra' => 0.7, 'tremor' => 0.18, 'poeira' => true, 'som' => 'espada3', 'somAcerto' => 'golpe-pesado'],
                ]],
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
            'ataque' => ['tipo' => 'golpe', 'dano' => [2, 0.6], 'atributo' => 'for', 'alcance' => 1.6, 'abertura' => 0.6, 'recarga' => 0.55,
                // combo de 3: maça na diagonal, maça de volta e a batida de escudo (deixa tonto e empurra)
                'combo' => [
                    ['dano' => 1, 'som' => 'maca'],
                    ['dano' => 1.1, 'som' => 'maca'],
                    ['dano' => 0.8, 'recarga' => 1.3, 'tonto' => 0.8, 'empurra' => 0.8, 'tremor' => 0.12, 'som' => 'escudo-batida', 'somAcerto' => 'golpe-pesado'],
                ]],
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
                ['id' => 'bolaFogo', 'nome' => 'Bola de Fogo', 'nivel' => 3, 'recarga' => 4, 'mana' => 8, 'raio' => 1.8, 'multiplica' => 2],
                ['id' => 'lentidao', 'nome' => 'Lentidão', 'nivel' => 4, 'recarga' => 6, 'mana' => 5, 'alcance' => 6, 'abertura' => 0.8, 'duracao' => 5, 'lento' => 0.4],
                ['id' => 'curaGrupo', 'nome' => 'Cura em Grupo', 'nivel' => 5, 'recarga' => 8, 'mana' => 8, 'raio' => 5, 'cura' => [4, 1]], // 4 + Inteligência no Mago e em cada amigo a até 5 casas
                ['id' => 'escudoArcano', 'nome' => 'Escudo Arcano', 'nivel' => 7, 'recarga' => 20, 'mana' => 10, 'duracao' => 8, 'absorve' => [10, 3]], // 10 + 3 × Inteligência
                ['id' => 'dardoVeneno', 'nome' => 'Dardo Venenoso', 'nivel' => 8, 'recarga' => 8, 'mana' => 8, 'porSegundo' => 0.8, 'duracao' => 6], // por segundo: 0,8 × o dano do Dardo
                ['id' => 'relampago', 'nome' => 'Relâmpago', 'nivel' => 9, 'recarga' => 6, 'mana' => 12, 'alcance' => 8, 'salto' => 3, 'saltos' => 3, 'multiplica' => 2, 'cai' => 0.8],
                // a Luz do Caminho (2026-12-09): um globo de luz sobre o Mago por 'duracao' s; os monstros a até 'raio' casas ficam lentos, as
                // sombras e os reflexos não conseguem sumir, e a Rainha Aranha fica tonta (como com as tochas da toca)
                ['id' => 'luzCaminho', 'nome' => 'Luz do Caminho', 'nivel' => 10, 'recarga' => 24, 'mana' => 10, 'duracao' => 15, 'raio' => 3.5],
            ],
        ],
    ],
    // comportamento: corpo (vem até você), enxame (rápido, em bando), mergulho (voa e mergulha com aviso)
    // dificuldade (2026-12-07): quem jogou achou fácil; vida ×1,5, dano ×1,6, mais rápidos, aviso e recarga ×0,85
    // 2026-12-08: na ala 4 morriam demais (herói 11, monstros 13); monstros da ala um nível abaixo e aranha com menos dano
    'monstros' => [
        'gosma'  => ['nome' => 'Gosma', 'vida' => [9, 4.5], 'dano' => [3.2, 1.6], 'velocidade' => 1.23, 'alcance' => 0.9, 'aviso' => 0.42, 'recarga' => 1.19, 'xp' => [4, 2], 'ouro' => [1, 1], 'comportamento' => 'corpo', 'raio' => 0.3],
        'rato'   => ['nome' => 'Rato Gigante', 'vida' => [4.5, 3], 'dano' => [1.6, 1.6], 'velocidade' => 2.58, 'alcance' => 0.8, 'aviso' => 0.26, 'recarga' => 0.85, 'xp' => [2, 1], 'ouro' => [0, 1], 'comportamento' => 'enxame', 'raio' => 0.22],
        'morcego' => ['nome' => 'Morcego', 'vida' => [6, 3], 'dano' => [3.2, 1.6], 'velocidade' => 2.02, 'alcance' => 0.7, 'aviso' => 0.51, 'recarga' => 2.21, 'xp' => [4, 2], 'ouro' => [1, 1], 'comportamento' => 'mergulho', 'raio' => 0.25, 'mergulho' => 6],
        'golem'  => ['nome' => 'Golem', 'vida' => [30, 9], 'dano' => [8, 2.4], 'velocidade' => 1.01, 'alcance' => 1.1, 'aviso' => 0.77, 'recarga' => 1.7, 'xp' => [14, 4], 'ouro' => [4, 2], 'comportamento' => 'corpo', 'raio' => 0.34],
        // ala 3: o livro voa e mergulha como o morcego; a sombra some e reaparece atrás do herói (some: segundos sumida, cada: [min, max] entre sumiços)
        'livro'  => ['nome' => 'Livro Voador', 'vida' => [10, 4], 'dano' => [4, 1.6], 'velocidade' => 2.2, 'alcance' => 0.7, 'aviso' => 0.45, 'recarga' => 1.9, 'xp' => [5, 2], 'ouro' => [1, 1], 'comportamento' => 'mergulho', 'raio' => 0.25, 'mergulho' => 6.5],
        'sombra' => ['nome' => 'Sombra', 'vida' => [16, 6], 'dano' => [6, 2], 'velocidade' => 1.7, 'alcance' => 1.1, 'aviso' => 0.5, 'recarga' => 1.4, 'xp' => [12, 3], 'ouro' => [3, 2], 'comportamento' => 'sombra', 'raio' => 0.3, 'some' => 1.3, 'cada' => [3, 5.5]],
        // ala 4: redondinha, de olhos grandes; anda rápido e morde
        'aranha' => ['nome' => 'Aranha', 'vida' => [12, 4.5], 'dano' => [4.5, 1.5], 'velocidade' => 2.0, 'alcance' => 0.9, 'aviso' => 0.45, 'recarga' => 1.4, 'xp' => [9, 3], 'ouro' => [2, 1], 'comportamento' => 'corpo', 'raio' => 0.3],
        // ala 5: parada como armadura de enfeite até o herói chegar a 'disfarce' casas; então os olhos brilham roxo
        'armadura-viva' => ['nome' => 'Armadura Viva', 'artigo' => 'a', 'vida' => [22, 6], 'dano' => [6, 2], 'velocidade' => 1.5, 'alcance' => 1.0, 'aviso' => 0.6, 'recarga' => 1.6, 'xp' => [12, 3], 'ouro' => [3, 1], 'comportamento' => 'corpo', 'raio' => 0.35, 'disfarce' => 2.4],
        'goblin' => ['nome' => 'Goblin', 'vida' => [15, 6], 'dano' => [4.8, 1.6], 'velocidade' => 1.79, 'alcance' => 1.4, 'aviso' => 0.51, 'recarga' => 1.27, 'xp' => [8, 3], 'ouro' => [3, 2], 'comportamento' => 'corpo', 'raio' => 0.28],
        // Ato 2 · Mata Profunda (ala 1001): o cogumelo pula atrás do herói, o lobinho vem em bando, a abelha voa e mergulha
        'cogumelo' => ['nome' => 'Cogumelo Saltitante', 'vida' => [10, 4.5], 'dano' => [3.4, 1.5], 'velocidade' => 1.5, 'alcance' => 0.9, 'aviso' => 0.45, 'recarga' => 1.3, 'xp' => [5, 2], 'ouro' => [1, 1], 'comportamento' => 'corpo', 'raio' => 0.3],
        'lobinho' => ['nome' => 'Lobinho de Folha', 'vida' => [7, 3.2], 'dano' => [2.6, 1.4], 'velocidade' => 2.6, 'alcance' => 0.9, 'aviso' => 0.3, 'recarga' => 0.9, 'xp' => [4, 1.6], 'ouro' => [1, 1], 'comportamento' => 'enxame', 'raio' => 0.26],
        'abelha' => ['nome' => 'Abelha Gorducha', 'artigo' => 'a', 'vida' => [8, 3.5], 'dano' => [3.4, 1.5], 'velocidade' => 2.1, 'alcance' => 0.7, 'aviso' => 0.5, 'recarga' => 2.0, 'xp' => [5, 2], 'ouro' => [1, 1], 'comportamento' => 'mergulho', 'raio' => 0.25, 'mergulho' => 6],
        // Ato 2 · Lago Espelhado (ala 1002): o caranguejo anda de lado e belisca, o sapo vem em bando, o peixe-voador mergulha;
        // o tentáculo é do Kraken (não anda: bate em quem chega perto)
        'caranguejo' => ['nome' => 'Caranguejo Bravo', 'vida' => [12, 5], 'dano' => [3.6, 1.6], 'velocidade' => 1.7, 'alcance' => 0.9, 'aviso' => 0.45, 'recarga' => 1.3, 'xp' => [6, 2], 'ouro' => [1, 1], 'comportamento' => 'corpo', 'raio' => 0.3],
        'sapo' => ['nome' => 'Sapo Saltador', 'vida' => [9, 4], 'dano' => [3.2, 1.5], 'velocidade' => 2.4, 'alcance' => 1.0, 'aviso' => 0.4, 'recarga' => 1.2, 'xp' => [5, 2], 'ouro' => [1, 1], 'comportamento' => 'enxame', 'raio' => 0.28],
        'peixe' => ['nome' => 'Peixe-Voador', 'vida' => [7, 3.2], 'dano' => [3.4, 1.5], 'velocidade' => 2.3, 'alcance' => 0.7, 'aviso' => 0.5, 'recarga' => 2.0, 'xp' => [5, 2], 'ouro' => [1, 1], 'comportamento' => 'mergulho', 'raio' => 0.25, 'mergulho' => 6.5],
        'tentaculo' => ['nome' => 'Tentáculo', 'vida' => [30, 0], 'dano' => [4, 1.6], 'velocidade' => 0, 'alcance' => 1.6, 'aviso' => 0.7, 'recarga' => 1.6, 'xp' => [2, 1], 'ouro' => [0, 0], 'comportamento' => 'corpo', 'raio' => 0.35],
        // Ato 2 · Formigueiro Real (ala 1003): a operária é fraca e vem em enxames de dezenas (a sala com enxame=N solta N de uma vez),
        // a soldado morde forte, o besouro aguenta muito
        'formiga' => ['nome' => 'Formiga Operária', 'artigo' => 'a', 'vida' => [4, 1.6], 'dano' => [1.4, 0.7], 'velocidade' => 2.8, 'alcance' => 0.7, 'aviso' => 0.3, 'recarga' => 1.0, 'xp' => [1, 0.5], 'ouro' => [0, 0.3], 'comportamento' => 'enxame', 'raio' => 0.2],
        'formiga-soldado' => ['nome' => 'Formiga Soldado', 'artigo' => 'a', 'vida' => [14, 5.5], 'dano' => [4, 1.7], 'velocidade' => 1.8, 'alcance' => 1.0, 'aviso' => 0.5, 'recarga' => 1.3, 'xp' => [7, 2.5], 'ouro' => [1, 1], 'comportamento' => 'corpo', 'raio' => 0.32],
        'besouro' => ['nome' => 'Besouro Couraçado', 'vida' => [24, 8], 'dano' => [5, 2], 'velocidade' => 1.1, 'alcance' => 1.1, 'aviso' => 0.7, 'recarga' => 1.7, 'xp' => [10, 3], 'ouro' => [2, 1], 'comportamento' => 'corpo', 'raio' => 0.38],
        // Ato 2 · Picos Gelados (ala 1004): a cabra corre e dá chifrada, o morcego de cristal mergulha, o urso de gelo aguenta e bate forte
        'cabra' => ['nome' => 'Cabra-Montesa', 'artigo' => 'a', 'vida' => [13, 5], 'dano' => [4, 1.7], 'velocidade' => 2.6, 'alcance' => 1.0, 'aviso' => 0.45, 'recarga' => 1.4, 'xp' => [7, 2.5], 'ouro' => [1, 1], 'comportamento' => 'corpo', 'raio' => 0.32],
        'morcego-cristal' => ['nome' => 'Morcego de Cristal', 'vida' => [9, 4], 'dano' => [3.8, 1.6], 'velocidade' => 2.2, 'alcance' => 0.7, 'aviso' => 0.5, 'recarga' => 2.0, 'xp' => [6, 2], 'ouro' => [1, 1], 'comportamento' => 'mergulho', 'raio' => 0.25, 'mergulho' => 6.5],
        'urso-gelo' => ['nome' => 'Urso de Gelo', 'vida' => [30, 9], 'dano' => [6, 2.2], 'velocidade' => 1.3, 'alcance' => 1.2, 'aviso' => 0.75, 'recarga' => 1.8, 'xp' => [12, 3.5], 'ouro' => [2, 1], 'comportamento' => 'corpo', 'raio' => 0.4],
        // Ato 2 · Torre dos Espelhos (ala 1005): o reflexo some e reaparece atrás do herói, a gárgula mergulha, a armadura espelhada
        // fica parada como enfeite até o herói chegar perto
        'reflexo' => ['nome' => 'Reflexo', 'vida' => [18, 6], 'dano' => [6, 2.2], 'velocidade' => 1.9, 'alcance' => 1.1, 'aviso' => 0.5, 'recarga' => 1.4, 'xp' => [12, 3.5], 'ouro' => [2, 1], 'comportamento' => 'sombra', 'raio' => 0.3, 'some' => 1.2, 'cada' => [3, 5]],
        'gargula' => ['nome' => 'Gárgula', 'artigo' => 'a', 'vida' => [14, 5], 'dano' => [5, 2], 'velocidade' => 2.0, 'alcance' => 0.8, 'aviso' => 0.5, 'recarga' => 2.0, 'xp' => [9, 3], 'ouro' => [2, 1], 'comportamento' => 'mergulho', 'raio' => 0.3, 'mergulho' => 6],
        'armadura-espelhada' => ['nome' => 'Armadura Espelhada', 'artigo' => 'a', 'vida' => [28, 8], 'dano' => [6.5, 2.3], 'velocidade' => 1.5, 'alcance' => 1.1, 'aviso' => 0.6, 'recarga' => 1.6, 'xp' => [14, 4], 'ouro' => [3, 1], 'comportamento' => 'corpo', 'raio' => 0.35, 'disfarce' => 2.4],
    ],
    'guardioes' => [
        // fase 1: pula até o herói (a sombra avisa onde cai) e descansa; fase 2 (metade da vida): divide em gosmas, a coroa precisa cair
        'rei-gosmas' => ['nome' => 'Rei das Gosmas', 'nivel' => 4, 'vida' => 200, 'dano' => 11, 'ondaRaio' => 1.9, 'avisoPulo' => 0.8, 'descanso' => 1.0,
            'media' => ['vida' => 40, 'dano' => 6, 'tamanho' => 0.7], 'pequena' => ['vida' => 14, 'dano' => 4, 'tamanho' => 0.45],
            'xp' => 120, 'ouro' => 60, 'fragmento' => 1, 'chave' => 'bronze'],
        // fase 1: atira pães de pedra em arco (a sombra mostra onde caem) e mexe o caldeirão, que solta gosmas;
        // fase 2 (metade da vida): investida com as panelas, e fica tonto se errar. Perto de um forno fica vermelho e lento.
        'cozinheiro-pedra' => ['nome' => 'Cozinheiro de Pedra', 'nivel' => 7, 'vida' => 600, 'dano' => 14, 'velocidade' => 1.35,
            'pao' => ['dano' => 10, 'raio' => 1.0, 'voo' => 1.0, 'intervalo' => 1.2], 'caldeirao' => ['cada' => 3, 'gosmas' => 3, 'vida' => 22, 'dano' => 5],
            'investida' => ['aviso' => 0.65, 'velocidade' => 9, 'dura' => 1.3, 'dano' => 22, 'tonto' => 1.5, 'intervalo' => 1.5],
            'forno' => ['raio' => 1.8, 'lento' => 0.5, 'dura' => 3],
            'xp' => 260, 'ouro' => 120, 'fragmento' => 2, 'chave' => 'prata'],
        // fase 1: voa em círculo, atira letras em fila (dá para desviar de lado) e arranca páginas que viram livros;
        // fase 2 (60%): pousa no atril e lê; as runas do chão acendem em ondas (fique nas apagadas) e ele leva mais dano;
        // fase 3 (25%): fecha a capa (onda de choque com aviso; pule) e voa mais rápido. Fogo dá dano em dobro.
        'grimorio' => ['nome' => 'Grimório Vivo', 'nivel' => 11, 'vida' => 750, 'dano' => 12, 'raioVoo' => 3.4, 'giro' => 0.55, 'rapido' => 1.7,
            'letras' => ['dano' => 9, 'cada' => 1.7, 'n' => 5, 'entre' => 0.13, 'velocidade' => 6.5, 'alcance' => 13],
            'paginas' => ['cada' => 3, 'livros' => 2, 'vida' => 18, 'dano' => 5],
            'fase2' => 0.6, 'runas' => ['largura' => 1.8, 'aviso' => 1.0, 'queima' => 0.45, 'dano' => 16], 'aberto' => 1.5,
            'fase3' => 0.25, 'choque' => ['cada' => 3.4, 'aviso' => 1.0, 'raio' => 3.6, 'dano' => 18],
            'fogo' => 2, 'xp' => 420, 'ouro' => 200, 'fragmento' => 3, 'chave' => 'onix'],
        // fase 1: anda pelas paredes da toca, para, infla e cospe teia (prende 1 s); fase 2 (metade): desce e chama aranhas.
        // Fraqueza: luz. Passar perto de uma tocha acesa da toca (os heróis acendem com Usar) a deixa tonta.
        'rainha-aranha' => ['nome' => 'Rainha Aranha', 'artigo' => 'a', 'nivel' => 14, 'vida' => 950, 'dano' => 16, 'velocidade' => 1.9, 'parede' => 2.4,
            'teia' => ['cada' => 2.2, 'aviso' => 0.7, 'velocidade' => 7, 'prende' => 1.0, 'dano' => 10, 'alcance' => 14],
            'filhas' => ['n' => 4, 'cada' => 9, 'vida' => 30, 'dano' => 7], 'luz' => ['raio' => 1.8, 'tonta' => 2.5, 'espera' => 5],
            'xp' => 700, 'ouro' => 300, 'fragmento' => 4, 'chave' => 'real'],
        // só pisa nas casas escuras do xadrez (',') em passos de valsa: 3 tempos parado, no 4º avança (fase 1: 2 casas
        // em cruz; fase 2, a 60%: 1 casa na diagonal e joga a espada, que volta). Golpeia em cruz com aviso nas casas.
        // Investida em linha reta: se bater num espelho (E) fica tonto e de guarda aberta. A partir da fase 2 chama pares de armaduras; na 3 (35%) elas vêm sem parar. 2026-12-08: mais pressa e armaduras (era fácil).
        'cavaleiro-onix' => ['nome' => 'Cavaleiro de Ônix', 'nivel' => 19, 'vida' => 1300, 'dano' => 20, 'tempo' => 0.34,
            'cruz' => ['aviso' => 0.65, 'alcance' => 2], 'investida' => ['cada' => 5, 'aviso' => 0.7, 'velocidade' => 10, 'dano' => 28],
            'espelho' => ['tonto' => 3, 'guarda' => 2], 'espada' => ['cada' => 3.2, 'alcance' => 7, 'velocidade' => 8, 'dano' => 16],
            'fase2' => 0.65, 'fase3' => 0.35, 'par' => ['n' => 2, 'cada' => 11, 'max' => 6],
            'xp' => 1000, 'ouro' => 400, 'fragmento' => 5, 'chave' => 'dourada'],
        // o fim (ala 6). Vida = vida × (0,6 + 0,4 × heróis na ala). Fase 1 (100–66%): orbes em leque, chama a guarda e,
        // a cada tanto, para e se admira no espelho (a Pose: só aí leva dano cheio). Fase 2 (66–33%): some num dos 4
        // espelhos dos cantos; os falsos atiram raios, o tapete ondula; quebrar o verdadeiro o derruba tonto. Fase 3:
        // voa pela sala; perto da luz dos pedestais os heróis batem mais; chuva de coroas, investida de capa, "Minha coroa!".
        'malvar' => ['nome' => 'Malvar', 'artigo' => '', 'nivel' => 20, 'vida' => 1600, 'dano' => 18, 'final' => true, 'velocidade' => 2.4,
            'orbes' => ['n' => 5, 'cada' => 3.2, 'abertura' => 0.9, 'velocidade' => 3.6, 'dano' => 14],
            'guarda' => ['n' => 2, 'cada' => 16, 'max' => 4],
            'pose' => ['cada' => 14, 'dura' => 3, 'fora' => 0.35, 'dentro' => 1.5],
            'fase2' => 0.66, 'fase3' => 0.33,
            'espelhos' => ['vida' => 120, 'tonto' => 5, 'raio' => ['cada' => 2.6, 'velocidade' => 8, 'dano' => 12], 'onda' => ['cada' => 6, 'velocidade' => 7, 'dano' => 16]],
            'voo' => ['rapido' => 0.1, 'mais' => 1.5],
            'coroas' => ['cada' => 3, 'n' => 4, 'aviso' => 1.0, 'raio' => 0.9, 'dano' => 15],
            'capa' => ['cada' => 7, 'aviso' => 0.8, 'velocidade' => 9, 'dano' => 22],
            'luz' => ['raio' => 3, 'mais' => 1.5, 'fora' => 0.6], 'minhaCoroa' => ['cada' => 15, 'parado' => 3.5, 'mais' => 2],
            'xp' => 2000, 'ouro' => 600, 'chave' => 'coroa'],
        // ---- Ato 2 (alas 1001 a 1005): o roteiro de cada um fica em public/js/chefes2.js; a chave é um Espelho da Vaidade ----
        // Floresta: anda devagar e bate com os galhos; raízes brotam do chão (com aviso); na metade, castanhas em arco e lobinhos. Fogo dói mais.
        'carvalho-anciao' => ['nome' => 'Carvalho Ancião', 'nivel' => 22, 'vida' => 1900, 'dano' => 20, 'velocidade' => 0.9,
            'raizes' => ['cada' => 3.2, 'n' => 3, 'aviso' => 1.0, 'raio' => 1.0, 'dano' => 22, 'espalha' => 2.4],
            'castanhas' => ['cada' => 1.5, 'raio' => 0.9, 'voo' => 1.0, 'dano' => 16], 'fase2' => 0.5,
            'lobinhos' => ['cada' => 12, 'n' => 3, 'max' => 6], 'fogo' => 1.5,
            'xp' => 2400, 'ouro' => 700, 'chave' => 'espelho1'],
        // Lago: não sai do poço. Solta tentáculos em volta da ilha; com algum vivo leva pouco dano (protegido); cortados todos, fica
        // exposto por um tempo (leva mais) e depois eles voltam. Jatos de água com aviso; na metade, o redemoinho puxa o herói para o poço.
        'kraken-cristal' => ['nome' => 'Kraken de Cristal', 'nivel' => 24, 'vida' => 2400, 'dano' => 22,
            'tentaculos' => ['n' => 4, 'vida' => 90, 'dano' => 14, 'raio' => 3.4], 'protegido' => 0.25, 'exposto' => ['dura' => 6, 'mais' => 1.6],
            'jatos' => ['cada' => 2.6, 'n' => 2, 'aviso' => 0.9, 'raio' => 1.0, 'dano' => 20, 'espalha' => 1.5], 'fase2' => 0.5,
            'redemoinho' => ['forca' => 1.1, 'raio' => 7],
            'xp' => 3000, 'ouro' => 850, 'chave' => 'espelho2'],
        // Formigueiro: anda e morde; chama ondas de operárias e cospe ácido em arco (a sombra avisa). Na metade, cava: some debaixo da
        // terra (não leva dano) e sai perto do herói com um tremor no lugar marcado.
        'imperatriz-formigas' => ['nome' => 'Imperatriz das Formigas', 'artigo' => 'a', 'nivel' => 26, 'vida' => 2800, 'dano' => 24, 'velocidade' => 1.3,
            'ondas' => ['cada' => 9, 'n' => 6, 'max' => 16], 'acido' => ['cada' => 2.8, 'n' => 3, 'raio' => 1.0, 'voo' => 1.1, 'dano' => 20], 'fase2' => 0.5,
            'cava' => ['cada' => 8, 'dura' => 2.2, 'raio' => 1.8, 'dano' => 30],
            'xp' => 3600, 'ouro' => 1000, 'chave' => 'espelho3'],
        // Picos: anda e sopra gelo em leque (círculos de aviso). Na fase 2 levanta voo em volta do ninho, faz chover gelo e pousa tonto.
        // Perto de um braseiro aceso do ninho sente mais (fogo); voando, quase não sente.
        'dragao-inverno' => ['nome' => 'Dragão do Inverno', 'nivel' => 28, 'vida' => 3300, 'dano' => 26, 'velocidade' => 1.4,
            'sopro' => ['cada' => 4, 'aviso' => 0.9, 'raio' => 0.9, 'dano' => 22, 'abertura' => 0.45], 'fase2' => 0.6,
            'voo' => ['cada' => 14, 'dura' => 8, 'raio' => 5, 'chuva' => 0.8, 'dano' => 18, 'tonto' => 2.5, 'protege' => 0.3],
            'fogo' => ['raio' => 2.2, 'mais' => 1.6],
            'xp' => 4200, 'ouro' => 1200, 'chave' => 'espelho4'],
        // Torre: o fim do Ato 2. Gigante, pisa com uma onda de choque (pular escapa) e a cada tanto faz a Pose no espelho (leva o dobro).
        // Fase 2 (60%): chama reflexos e dispara raios em linha. Fase 3 (25%): encolhe e foge correndo pela arena (leva mais).
        'malvar-magnifico' => ['nome' => 'Malvar, o Magnífico', 'artigo' => '', 'nivel' => 30, 'vida' => 4200, 'dano' => 30, 'velocidade' => 1.2, 'fimAto2' => true,
            'pisao' => ['cada' => 5, 'aviso' => 1.0, 'raio' => 3.0, 'dano' => 28], 'pose' => ['cada' => 12, 'dura' => 3, 'mais' => 2],
            'fase2' => 0.6, 'reflexos' => ['cada' => 12, 'n' => 3, 'max' => 6], 'raios' => ['cada' => 3, 'aviso' => 0.8, 'raio' => 0.8, 'dano' => 22],
            'fase3' => 0.25, 'fuga' => ['velocidade' => 2.8, 'mais' => 1.5],
            'xp' => 6000, 'ouro' => 2000, 'chave' => 'estrela'],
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
        // marco 17: as peças além da arma e da armadura, cada uma num espaço da ficha (botas, calca, luvas, anel).
        // Bônus [base, por nível], vezes a raridade e as melhorias, como a armadura. velocidade: fração a mais ao andar;
        // rapidez: fração a menos na recarga do ataque; vida e mana: pontos a mais.
        'pecas' => [
            'botas' => ['nome' => 'Botas', 'tipos' => [
                'leves' => ['nome' => 'Botas Leves', 'velocidade' => [0.03, 0.006], 'pede' => 'agi'],
                'ferro' => ['nome' => 'Botas de Ferro', 'defesa' => [0.015, 0.006], 'pede' => 'for'],
            ]],
            'calca' => ['nome' => 'Calça', 'tipos' => [
                'couro' => ['nome' => 'Calça de Couro', 'defesa' => [0.015, 0.006], 'pede' => 'agi'],
                'acolchoada' => ['nome' => 'Calça Acolchoada', 'vida' => [3, 1.2], 'pede' => 'vig'],
            ]],
            'luvas' => ['nome' => 'Luvas', 'tipos' => [
                'couro' => ['nome' => 'Luvas de Couro', 'rapidez' => [0.03, 0.006], 'pede' => 'agi'],
                'manoplas' => ['nome' => 'Manoplas', 'dano' => [0.04, 0.012], 'pede' => 'for'],
            ]],
            'anel' => ['nome' => 'Anel', 'tipos' => [
                'rubi' => ['nome' => 'Anel de Rubi', 'vida' => [4, 1.5], 'pede' => 'vig'],
                'safira' => ['nome' => 'Anel de Safira', 'mana' => [2, 1], 'pede' => 'int'],
            ]],
        ],
        'velocidadeMax' => 0.35, 'rapidezMax' => 0.4, // tetos do somado, como defesaMax
        'pede' => [3, 1],                   // um item de nível n pede 3 + n no atributo (a arma, no atributo da classe)
        'defesaMax' => 0.6,
        'melhorar' => 0.2, 'melhorarMax' => 3, // cada + do ferreiro: +20% no bônus, até +3
        // encantos da Ferreira (marco 15), só na arma e um por vez: preço [base, por nível do item]; guardioes: quantos o grupo precisa ter vencido
        'encantos' => [
            'fogo' => ['nome' => 'Fogo', 'de' => 'de Fogo', 'cor' => '#FF8A3A', 'texto' => '+25% de dano em cada golpe', 'mais' => 0.25, 'preco' => [40, 10], 'guardioes' => 0],
            'gelo' => ['nome' => 'Gelo', 'de' => 'de Gelo', 'cor' => '#8FD8FF', 'texto' => 'o monstro fica lento por 2 s', 'lento' => 2, 'preco' => [60, 12], 'guardioes' => 1],
            'veneno' => ['nome' => 'Veneno', 'de' => 'Venenosa', 'cor' => '#8ED86F', 'texto' => 'envenena: 30% do dano por segundo, por 4 s', 'porSegundo' => 0.3, 'duracao' => 4, 'preco' => [80, 14], 'guardioes' => 2],
        ],
        'preco' => [20, 12],                // (20 + 12 × nível) × mult²; o mercador compra pela metade
        'mochila' => 1000,                  // na prática sem limite: o teto só protege o servidor de uma ficha gigante
        'chanceMonstro' => 0.08,            // chance de um monstro soltar item ao morrer
        'chanceBau' => ['comum' => 0.5, 'raro' => 0.9, 'segredo' => 1], 'bauMelhor' => ['comum' => 0, 'raro' => 1, 'segredo' => 2],
    ],
    // relíquias (marco 17): cada Guardião vencido dá a sua a todo o grupo, como a chave e o fragmento. Uma equipada por vez,
    // sem nível nem atributo pedido. Os bônus são os mesmos das peças, já prontos (sem nível); pocao: as poções curam essa fração a mais.
    'reliquias' => [
        'rei-gosmas' => ['nome' => 'Coroa Torta do Rei', 'vida' => 12, 'pocao' => 0.25],
        'cozinheiro-pedra' => ['nome' => 'Colher de Pau do Cozinheiro', 'dano' => 0.08, 'vida' => 8],
        'grimorio' => ['nome' => 'Marcador de Página Encantado', 'mana' => 8, 'rapidez' => 0.06],
        'rainha-aranha' => ['nome' => 'Fio de Seda da Rainha', 'defesa' => 0.06, 'velocidade' => 0.06],
        'cavaleiro-onix' => ['nome' => 'Espora de Ônix', 'velocidade' => 0.08, 'dano' => 0.08],
        'malvar' => ['nome' => 'Bigode Postiço do Malvar', 'dano' => 0.1, 'defesa' => 0.05, 'vida' => 15],
        'malvar-magnifico' => ['nome' => 'Capa do Magnífico', 'dano' => 0.12, 'defesa' => 0.06, 'vida' => 30, 'velocidade' => 0.05],
        'dragao-inverno' => ['nome' => 'Escama do Inverno', 'defesa' => 0.07, 'vida' => 20],
        'imperatriz-formigas' => ['nome' => 'Coroa da Colônia', 'vida' => 25, 'rapidez' => 0.06],
        'kraken-cristal' => ['nome' => 'Escama de Cristal', 'defesa' => 0.06, 'mana' => 10],
        'carvalho-anciao' => ['nome' => 'Bolota da Sorte', 'vida' => 20, 'velocidade' => 0.05, 'pocao' => 0.15],
    ],
    // missões dos moradores (marco 21): etapas em sequência; cada uma fica pronta quando a conta da ficha (contas[alvo]) chega em
    // 'quantos' (as contas somam desde o começo). alvo: pergaminho (lido), brinquedo (achado), elite ou o tipo de monstro vencido.
    // Entregar a etapa dá xp e ouro; a última dá o prêmio: um item Lendário do nível do herói, ouro e às vezes poções.
    'missoes' => [
        'dora' => ['nome' => 'A história da Pedra', 'npc' => 'dora', 'quem' => 'a Velha Dora', 'etapas' => [
            ['texto' => 'Leia 3 pergaminhos no castelo', 'alvo' => 'pergaminho', 'quantos' => 3, 'xp' => 60, 'ouro' => 40,
                'pede' => 'Os pergaminhos do castelo contam o que Malvar fez. Leia três e venha me contar!', 'fim' => 'Então foi assim que a Pedra rachou...'],
            ['texto' => 'Leia 8 pergaminhos ao todo', 'alvo' => 'pergaminho', 'quantos' => 8, 'xp' => 150, 'ouro' => 0,
                'pede' => 'Ainda faltam pedaços da história. Alguns pergaminhos estão escondidos atrás de paredes!', 'fim' => 'Agora sei a história inteira. Tome, era do meu avô.'],
        ], 'premio' => ['t' => 'anel', 'b' => 'safira', 'r' => 'dourado', 'ouro' => 150]],
        'pipo' => ['nome' => 'Os brinquedos do Pipo', 'npc' => 'pipo', 'quem' => 'o Menino Pipo', 'etapas' => [
            ['texto' => 'Ache 2 brinquedos do Pipo no castelo', 'alvo' => 'brinquedo', 'quantos' => 2, 'xp' => 60, 'ouro' => 30,
                'pede' => 'Perdi meus brinquedos fugindo do castelo! Um urso, um pião, um cavalinho e uma boneca.', 'fim' => 'Meu urso! E o pião!'],
            ['texto' => 'Ache os 4 brinquedos', 'alvo' => 'brinquedo', 'quantos' => 4, 'xp' => 150, 'ouro' => 0,
                'pede' => 'Faltam dois. A boneca deve estar lá embaixo, onde o carcereiro ficava...', 'fim' => 'Todos! Você é o melhor herói do mundo!'],
        ], 'premio' => ['t' => 'botas', 'b' => 'leves', 'r' => 'dourado', 'ouro' => 120]],
        'teobaldo' => ['nome' => 'Caçada aos dourados', 'npc' => 'mercador', 'quem' => 'o Mercador Teobaldo', 'etapas' => [
            ['texto' => 'Vença 3 monstros elite (os dourados)', 'alvo' => 'elite', 'quantos' => 3, 'xp' => 100, 'ouro' => 60,
                'pede' => 'Monstros dourados! Dizem que dão sorte. Vença três e eu pago bem.', 'fim' => 'Três! Que coragem.'],
            ['texto' => 'Vença 8 monstros elite ao todo', 'alvo' => 'elite', 'quantos' => 8, 'xp' => 250, 'ouro' => 0,
                'pede' => 'Mais! Meus clientes adoram histórias de monstro dourado.', 'fim' => 'Lendário! Guardei isto para um herói como você.'],
        ], 'premio' => ['t' => 'luvas', 'b' => 'manoplas', 'r' => 'dourado', 'ouro' => 300]],
        'bento' => ['nome' => 'A sopa perfeita', 'npc' => 'cozinheiro', 'quem' => 'o Vô Bento', 'etapas' => [
            ['texto' => 'Vença 15 gosmas (geleia para a sopa)', 'alvo' => 'gosma', 'quantos' => 15, 'xp' => 80, 'ouro' => 40,
                'pede' => 'A sopa perfeita leva geleia de gosma. Não faça essa cara!', 'fim' => 'Que geleia bonita!'],
            ['texto' => 'Vença 6 golens (sal de pedra)', 'alvo' => 'golem', 'quantos' => 6, 'xp' => 200, 'ouro' => 0,
                'pede' => 'Agora sal de pedra. Os golens têm de sobra.', 'fim' => 'A sopa perfeita! Tome, e leve umas poções.'],
        ], 'premio' => ['t' => 'calca', 'b' => 'acolchoada', 'r' => 'dourado', 'ouro' => 100, 'pocoes' => 5]],
    ],
    // dia e noite na Vila (marco 21): um relógio de 'ciclo' segundos, igual para todos; a Vila é montada na hora em que se chega.
    // De 0 até 'entardecer' (fração do ciclo) é dia, até 'noite' entardece, e o resto é noite.
    'dia' => ['ciclo' => 1200, 'entardecer' => 0.5, 'noite' => 0.65],
    // a Mercadora Noturna (só à noite, na praça): itens raros sorteados por noite, iguais para todos naquela noite
    'noturna' => ['itens' => 3, 'raridade' => 'azul', 'preco' => 1.2],
    // mercenários (marco 22): o Capitão Brás, na taverna da Vila, oferece um de cada classe, com o nível perto do herói (-1 a +1).
    // vida e dano: [base, por nível], vezes o da classe; alcance em casas e 'cada' segundos entre ataques. apanha: fração do dano
    // do monstro que eles levam quando um monstro acordado encosta. Caído, o mercenário vai embora. O santuário e a Vila curam.
    'mercenarios' => ['max' => 1, 'preco' => [150, 60], 'vida' => [24, 9], 'dano' => [2.5, 1.1], 'velocidade' => 3.6, 'ver' => 7, 'apanha' => 0.8,
        // folga: até essa distância do herói o mercenário fica onde está (passinhos à toa, olhando para ele); mais longe, vai até ficar a 'perto'
        'folga' => 5, 'perto' => 2.6, 'toa' => [3, 6],
        // a cabeça deles: quem ataca de longe recua se um monstro chega a 'recua' casas, até ficar a 'distancia'; com menos de 'fraco' da
        // vida, todos voltam para perto do herói (e os de perto param de lutar); o mago só cura com o herói abaixo de 'curaAbaixo' da vida
        'recua' => 2, 'distancia' => 4, 'fraco' => 0.25, 'curaAbaixo' => 0.7,
        'classes' => [
            'guerreiro' => ['vida' => 1.2, 'dano' => 1.2, 'alcance' => 1.4, 'cada' => 1.0],
            'guardiao' => ['vida' => 1.6, 'dano' => 0.9, 'alcance' => 1.3, 'cada' => 1.1],
            'arqueiro' => ['vida' => 0.9, 'dano' => 1.0, 'alcance' => 8, 'cada' => 1.3],
            'mago' => ['vida' => 0.8, 'dano' => 0.9, 'alcance' => 7, 'cada' => 1.4, 'cura' => ['cada' => 8, 'fracao' => 0.06]], // o mago também cura o herói
        ],
        'nomes' => ['Brutus', 'Leda', 'Tobias', 'Mirela', 'Galdino', 'Isolda', 'Rufino', 'Zuleica', 'Otávio', 'Brisa', 'Caetano', 'Fausta', 'Horácio', 'Jacinta', 'Lauro', 'Nina', 'Péricles', 'Quitéria', 'Sabino', 'Tereza'],
    ],
    // as Sombras das Catacumbas (a cada 5 andares, 'sombrio-<andar>') e do Desafio da Semana ('desafio-<semana>'): cada uma é um
    // dos chefes do Ato 2 (bases, em rodízio), com o roteiro dele e a ficha escalada pela vez (1 no andar 5, 2 no 10...): [base, por vez]
    // vezes a do chefe. nivel: acima do nível do andar (15 + andar). A conta é Campanhas::guardiao, e defGuardiao em combate.js.
    'sombrio' => ['bases' => ['carvalho-anciao', 'kraken-cristal', 'imperatriz-formigas', 'dragao-inverno', 'malvar-magnifico'],
        'cada' => 5, 'nivel' => 3, 'vida' => [0.7, 0.08], 'dano' => [0.75, 0.05], 'xp' => [0.4, 0.08], 'ouro' => [0.4, 0.08],
        'desafio' => ['nivel' => 30, 'vez' => 6]],
    // pets da Tratadora Lia, na Vila (marco 14): seguem o herói, não morrem e os monstros não os atacam. Um ativo por vez.
    // cada: segundos entre uma ajuda e outra. cura e mana: fração do máximo; dano: fração do dano do ataque do herói,
    // no monstro acordado mais perto a até 'alcance' casas do herói. voa: altura do chão (o olho fica a 0,7).
    // nivel: o nível do herói que o pet pede (pedido do usuário em 2026-12-09: caros, pelo nível, e nos níveis 1 e 2 só enfeite).
    // enfeite: só segue o herói. defesa: fração a menos no dano que o herói leva. ouro: fração a mais no ouro dos monstros.
    // como o pet anda (como o mercenário): até 'folga' casas do herói passeia 'passo' casas a cada 'toa' s; mais longe, vem até
    // ficar a 'perto'; preso a mais de 'longe', aparece atrás dele
    'petAnda' => ['folga' => 3.5, 'perto' => 2, 'longe' => 9, 'velocidade' => 3.6, 'toa' => [1.5, 4], 'passo' => 1],
    // os moradores (gente) passeiam até 'raio' casas do lugar deles e param com o herói a menos de 'parar' casas
    'moradorAnda' => ['raio' => 1.2, 'velocidade' => 0.8, 'toa' => [3, 8], 'parar' => 2.5],
    'pets' => [
        'pintinho' => ['nome' => 'Pintinho', 'texto' => 'Só enfeite: pia e segue você por aí.', 'enfeite' => true, 'cada' => 99, 'preco' => 150, 'nivel' => 1, 'voa' => 0],
        'gatinho' => ['nome' => 'Gatinho', 'texto' => 'Só enfeite: ronrona e segue você por aí.', 'enfeite' => true, 'cada' => 99, 'preco' => 250, 'nivel' => 1, 'voa' => 0],
        'coelho' => ['nome' => 'Coelho Saltitante', 'texto' => 'Só enfeite: pula atrás de você.', 'enfeite' => true, 'cada' => 99, 'preco' => 300, 'nivel' => 2, 'voa' => 0],
        'vagalume' => ['nome' => 'Vaga-lume', 'texto' => 'Cura 5% da sua vida a cada 6 s.', 'cada' => 6, 'cura' => 0.05, 'preco' => 600, 'nivel' => 3, 'voa' => 0.5],
        'raposa' => ['nome' => 'Raposinha', 'texto' => 'Morde o monstro acordado mais perto.', 'cada' => 1.4, 'dano' => 0.35, 'alcance' => 3, 'preco' => 1200, 'nivel' => 5, 'voa' => 0],
        'coruja' => ['nome' => 'Coruja Sábia', 'texto' => 'Devolve 12% da mana e cura 3% da vida a cada 5 s.', 'cada' => 5, 'mana' => 0.12, 'cura' => 0.03, 'preco' => 2200, 'nivel' => 8, 'voa' => 0.45],
        'tartaruga' => ['nome' => 'Tartaruguinha', 'texto' => 'Segura 12% do dano que você leva.', 'cada' => 99, 'defesa' => 0.12, 'preco' => 3500, 'nivel' => 11, 'voa' => 0],
        'esquilo' => ['nome' => 'Esquilo Ligeiro', 'texto' => 'Acha moedas: +30% no ouro dos monstros que você vence.', 'cada' => 99, 'ouro' => 0.3, 'preco' => 5000, 'nivel' => 14, 'voa' => 0],
        'lobinho' => ['nome' => 'Lobinho de Folha', 'texto' => 'Morde forte o monstro acordado mais perto.', 'cada' => 1.2, 'dano' => 0.6, 'alcance' => 3.5, 'preco' => 8000, 'nivel' => 17, 'voa' => 0],
        'dragao' => ['nome' => 'Dragãozinho', 'texto' => 'Cospe fogo de longe no monstro mais perto.', 'cada' => 2.4, 'dano' => 0.8, 'alcance' => 7, 'preco' => 12000, 'nivel' => 20, 'voa' => 0.4],
        // o prêmio do fim do Ato 2 (não se compra): premio = o Guardião que o grupo precisa vencer
        'malvarzinho' => ['nome' => 'Malvarzinho', 'texto' => 'Prêmio do fim do Ato 2: segue você fazendo pose. Só enfeite.', 'enfeite' => true, 'premio' => 'malvar-magnifico', 'cada' => 99, 'preco' => 0, 'nivel' => 1, 'voa' => 0],
        'fenix' => ['nome' => 'Fênix', 'texto' => 'Cospe fogo forte e de bem longe.', 'cada' => 2.0, 'dano' => 1.2, 'alcance' => 8, 'preco' => 20000, 'nivel' => 25, 'voa' => 0.5],
    ],
    // pescaria no lago da Vila (marco 30, public/js/pesca.js). Usar perto da água do lago (sala com `pesca`) lança a linha;
    // depois de 'espera' s (sorteados) a boia afunda e há 'fisgar' s para apertar Atacar ou Usar. 'tralha': chance de vir uma tralha.
    // Peixe pescado vira ouro na hora: ouro [base, por cm]. tamanho em cm [mín, máx] (os grandes são raros); chance: peso no
    // sorteio; noite: só morde à noite. 'intervalo': o servidor não aceita dois peixes do mesmo herói em menos que isso (s).
    'pesca' => ['espera' => [3, 9], 'fisgar' => 1.2, 'tralha' => 0.1, 'intervalo' => 3,
        'peixes' => [
            'lambari' => ['nome' => 'Lambari', 'tamanho' => [6, 14], 'ouro' => [2, 0.3], 'chance' => 22],
            'tilapia' => ['nome' => 'Tilápia', 'artigo' => 'a', 'tamanho' => [15, 35], 'ouro' => [4, 0.3], 'chance' => 18],
            'baiacu' => ['nome' => 'Baiacu Bochechudo', 'tamanho' => [10, 25], 'ouro' => [5, 0.4], 'chance' => 12],
            'truta' => ['nome' => 'Truta Arco-íris', 'artigo' => 'a', 'tamanho' => [18, 45], 'ouro' => [6, 0.4], 'chance' => 12],
            'pacu' => ['nome' => 'Pacu', 'tamanho' => [20, 50], 'ouro' => [6, 0.4], 'chance' => 10],
            'carpa' => ['nome' => 'Carpa Dourada', 'artigo' => 'a', 'tamanho' => [20, 60], 'ouro' => [8, 0.5], 'chance' => 8],
            'traira' => ['nome' => 'Traíra', 'artigo' => 'a', 'tamanho' => [20, 55], 'ouro' => [8, 0.5], 'chance' => 7],
            'bagre' => ['nome' => 'Bagre Bigodudo', 'tamanho' => [20, 70], 'ouro' => [8, 0.5], 'chance' => 9, 'noite' => true],
            'enguia' => ['nome' => 'Enguia Lunar', 'artigo' => 'a', 'tamanho' => [30, 90], 'ouro' => [12, 0.6], 'chance' => 6, 'noite' => true],
            'peixe-lua' => ['nome' => 'Peixe-Lua', 'tamanho' => [25, 60], 'ouro' => [15, 0.7], 'chance' => 4, 'noite' => true],
            'dourado' => ['nome' => 'Dourado', 'tamanho' => [40, 100], 'ouro' => [15, 0.8], 'chance' => 3],
            'carpa-coroada' => ['nome' => 'Carpa Coroada', 'artigo' => 'a', 'tamanho' => [50, 120], 'ouro' => [30, 1], 'chance' => 1],
        ],
        'tralhas' => [
            'bota' => ['nome' => 'Bota Velha', 'artigo' => 'a', 'texto' => 'Uma bota velha. Pelo menos não tem pé dentro.', 'ouro' => 1],
            'chapeu-malvar' => ['nome' => 'Chapéu do Malvar', 'texto' => 'O chapéu de dormir do Malvar, com as iniciais bordadas: "M. O Lindo".', 'ouro' => 2],
            'chaleira' => ['nome' => 'Chaleira Furada', 'artigo' => 'a', 'texto' => 'Uma chaleira furada. Faz chá e rega as plantas ao mesmo tempo.', 'ouro' => 1],
        ],
    ],
    // a casa do grupo (marco 31), dentro da Vila: cada canto marcado na ala (objeto `movel`) tem opções; quem compra paga com o
    // próprio ouro e o móvel é do grupo (campaigns.state['casa']). desenho: o sprite (cor= troca a cor-base); tapete: cor e franja;
    // quadro: o tema. A cama comprada cura (dormir, de graça).
    'casa' => ['moveis' => [
        'cama' => ['nome' => 'Cama', 'opcoes' => [
            'palha' => ['nome' => 'Cama de Palha', 'preco' => 100, 'desenho' => 'cama', 'cor' => '#C9A040'],
            'pinho' => ['nome' => 'Cama de Pinho', 'preco' => 600, 'desenho' => 'cama', 'cor' => '#2F7A55'],
            'real' => ['nome' => 'Cama do Rei', 'preco' => 6000, 'desenho' => 'cama', 'cor' => '#7E3A8E'],
        ]],
        'tapete' => ['nome' => 'Tapete do Quarto', 'opcoes' => [
            'retalhos' => ['nome' => 'Tapete de Retalhos', 'preco' => 150, 'tapete' => '#A55D45:#E8B84A'],
            'verde' => ['nome' => 'Tapete Verde da Horta', 'preco' => 900, 'tapete' => '#2F7A55:#F3E3BF'],
            'real' => ['nome' => 'Tapete Real', 'preco' => 4000, 'tapete' => '#7E3A8E:#F2C14E'],
        ]],
        'armario' => ['nome' => 'Canto do Quarto', 'opcoes' => [
            'bau' => ['nome' => 'Baú de Roupas', 'preco' => 200, 'desenho' => 'bau'],
            'armario' => ['nome' => 'Armário de Louça', 'preco' => 1200, 'desenho' => 'armario'],
            'penteadeira' => ['nome' => 'Penteadeira com Espelho', 'preco' => 3000, 'desenho' => 'penteadeira'],
        ]],
        'quadro' => ['nome' => 'Parede da Sala', 'opcoes' => [
            'paisagem' => ['nome' => 'Quadro de Paisagem', 'preco' => 150, 'quadro' => 'paisagem'],
            'mar' => ['nome' => 'Quadro do Mar', 'preco' => 700, 'quadro' => 'mar'],
            'retrato' => ['nome' => 'Retrato de Família', 'preco' => 2500, 'quadro' => 'retrato'],
            'malvar' => ['nome' => 'Retrato do Malvar (de castigo na parede)', 'preco' => 9000, 'quadro' => 'malvar'],
        ]],
        'mesa' => ['nome' => 'Mesa da Sala', 'opcoes' => [
            'mesa' => ['nome' => 'Mesa de Pinho', 'preco' => 200, 'desenho' => 'mesa'],
            'banquete' => ['nome' => 'Mesa de Banquete', 'preco' => 1500, 'desenho' => 'mesa-longa'],
            'globo' => ['nome' => 'Globo do Explorador', 'preco' => 3500, 'desenho' => 'globo'],
        ]],
        'planta' => ['nome' => 'Vaso da Sala', 'opcoes' => [
            'flores' => ['nome' => 'Vaso de Flores', 'preco' => 100, 'desenho' => 'vaso-flor'],
            'vaso' => ['nome' => 'Vaso Azul de Porcelana', 'preco' => 500, 'desenho' => 'vaso'],
            'arbusto' => ['nome' => 'Arbusto Florido', 'preco' => 1000, 'desenho' => 'arbusto'],
        ]],
        'canto' => ['nome' => 'Canto Chique da Sala', 'opcoes' => [
            'armadura' => ['nome' => 'Armadura de Enfeite', 'preco' => 2000, 'desenho' => 'armadura'],
            'harpa' => ['nome' => 'Harpa Dourada', 'preco' => 5000, 'desenho' => 'harpa'],
            'piano' => ['nome' => 'Piano de Cauda', 'preco' => 12000, 'desenho' => 'piano'],
            'estatua' => ['nome' => 'Estátua do Rei (em tamanho natural)', 'preco' => 20000, 'desenho' => 'estatua-rei'],
        ]],
        'cabeceira' => ['nome' => 'Mesinha da Cama', 'opcoes' => [
            'vela' => ['nome' => 'Vela de Cabeceira', 'preco' => 80, 'desenho' => 'vela'],
            'lampiao' => ['nome' => 'Lampião de Leitura', 'preco' => 350, 'desenho' => 'lampiao'],
            'candelabro' => ['nome' => 'Candelabro de Prata', 'preco' => 1500, 'desenho' => 'candelabro'],
        ]],
        'caminha' => ['nome' => 'Caminha do Pet', 'opcoes' => [
            'cesta' => ['nome' => 'Cestinha de Vime', 'preco' => 300, 'desenho' => 'caminha', 'cor' => '#C9A040'],
            'almofada' => ['nome' => 'Almofadão Azul', 'preco' => 1200, 'desenho' => 'caminha', 'cor' => '#2F5FA8'],
            'real' => ['nome' => 'Caminha Real', 'preco' => 5000, 'desenho' => 'caminha', 'cor' => '#7E3A8E'],
        ]],
        'brinquedos' => ['nome' => 'Cantinho dos Brinquedos', 'opcoes' => [
            'urso' => ['nome' => 'Ursinho de Pano', 'preco' => 250, 'desenho' => 'urso'],
            'cavalinho' => ['nome' => 'Cavalinho de Pau', 'preco' => 800, 'desenho' => 'cavalinho'],
            'boneca' => ['nome' => 'Boneca de Pano', 'preco' => 1200, 'desenho' => 'boneca'],
        ]],
        'poltrona' => ['nome' => 'Cantinho da Lareira', 'opcoes' => [
            'cadeira' => ['nome' => 'Cadeira de Pinho', 'preco' => 120, 'desenho' => 'cadeira'],
            'fofa' => ['nome' => 'Poltrona Fofa', 'preco' => 900, 'desenho' => 'poltrona', 'cor' => '#2F7A55'],
            'rei' => ['nome' => 'Poltrona do Rei', 'preco' => 4500, 'desenho' => 'poltrona', 'cor' => '#A8243A'],
        ]],
        'cadeiras' => ['nome' => 'Cadeira da Mesa', 'opcoes' => [
            'banco' => ['nome' => 'Banquinho', 'preco' => 100, 'desenho' => 'banco'],
            'estofada' => ['nome' => 'Cadeira Estofada', 'preco' => 400, 'desenho' => 'cadeira'],
        ]],
        'tapete-sala' => ['nome' => 'Tapete da Sala', 'opcoes' => [
            'listrado' => ['nome' => 'Tapete Listrado', 'preco' => 200, 'tapete' => '#2F5FA8:#F3E3BF'],
            'vinho' => ['nome' => 'Tapete Vinho', 'preco' => 1100, 'tapete' => '#7A2A3A:#E8B84A'],
            'dourado' => ['nome' => 'Tapete Dourado', 'preco' => 5000, 'tapete' => '#E8B84A:#A8243A'],
        ]],
        'quadro2' => ['nome' => 'Parede da Lareira', 'opcoes' => [
            'castelo' => ['nome' => 'Quadro do Castelo Lume', 'preco' => 400, 'quadro' => 'castelo'],
            'mar' => ['nome' => 'Quadro do Mar', 'preco' => 700, 'quadro' => 'mar'],
            'gosma' => ['nome' => 'Retrato de uma Gosma Sorridente', 'preco' => 1500, 'quadro' => 'gosma'],
        ]],
        'estante' => ['nome' => 'Canto da Leitura', 'opcoes' => [
            'pilha' => ['nome' => 'Pilha de Livros', 'preco' => 250, 'desenho' => 'pilha-livros'],
            'atril' => ['nome' => 'Atril de Leitura', 'preco' => 900, 'desenho' => 'atril'],
            'luneta' => ['nome' => 'Luneta do Explorador', 'preco' => 4000, 'desenho' => 'telescopio'],
        ]],
        'relogio' => ['nome' => 'Canto do Relógio', 'opcoes' => [
            'barril' => ['nome' => 'Barril de Suco', 'preco' => 150, 'desenho' => 'barril'],
            'pe' => ['nome' => 'Relógio de Pé', 'preco' => 2500, 'desenho' => 'relogio'],
            'dourado' => ['nome' => 'Relógio Dourado', 'preco' => 9000, 'desenho' => 'relogio', 'cor' => '#E8B84A'],
        ]],
        'floreira' => ['nome' => 'Floreira da Janela', 'opcoes' => [
            'flores' => ['nome' => 'Flores do Campo', 'preco' => 80, 'desenho' => 'flores'],
            'vaso' => ['nome' => 'Vaso de Flores', 'preco' => 300, 'desenho' => 'vaso-flor'],
            'arbusto' => ['nome' => 'Arbusto Florido', 'preco' => 1200, 'desenho' => 'arbusto'],
        ]],
        'centro' => ['nome' => 'Centro da Sala dos Troféus', 'opcoes' => [
            'braseiro' => ['nome' => 'Braseiro de Ferro', 'preco' => 1500, 'desenho' => 'braseiro'],
            'fonte' => ['nome' => 'Fonte de Pedra', 'preco' => 15000, 'desenho' => 'fonte'],
            'trono' => ['nome' => 'Trono de Brincadeira', 'preco' => 30000, 'desenho' => 'trono'],
        ]],
        'tapete-trofeus' => ['nome' => 'Tapete dos Heróis', 'opcoes' => [
            'azul' => ['nome' => 'Tapete Azul dos Heróis', 'preco' => 300, 'tapete' => '#2F5FA8:#E8B84A'],
            'real' => ['nome' => 'Tapete Vermelho Real', 'preco' => 3000, 'tapete' => '#A8243A:#F2C14E'],
            'lume' => ['nome' => 'Tapete da Aurora', 'preco' => 12000, 'tapete' => '#E8B84A:#7E3A8E'],
        ]],
        'vitrine' => ['nome' => 'Canto da Armadura', 'opcoes' => [
            'boneco' => ['nome' => 'Boneco de Treino', 'preco' => 400, 'desenho' => 'bonecotreino'],
            'armadura' => ['nome' => 'Armadura Polida', 'preco' => 3000, 'desenho' => 'armadura'],
            'leao' => ['nome' => 'Leão de Pedra', 'preco' => 8000, 'desenho' => 'estatua-leao'],
        ]],
    ]],
    'alasProntas' =>[0, 1, 2, 3, 4, 5, 6, 1001, 1002, 1003, 1004, 1005],
    'alasAto2' => ['1001' => 'Mata Profunda', '1002' => 'Lago Espelhado', '1003' => 'Formigueiro Real', '1004' => 'Picos Gelados', '1005' => 'Torre dos Espelhos'], // as portas para alas que ainda não existem avisam "em breve"
    'vila' => ['pergaminho' => 7, 'sopa' => 6, 'pocao' => 8, 'cura' => 10, 'nivelLoja' => [4, 3]], // a loja vende até o nível 4 + 3 por Guardião vencido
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
    // armadilhas de espinhos (Ato 2): sobem e descem num ciclo de 'ciclo' s (cada uma com o seu tempo); ficam 'sobe' s em cima e tremem
    // 'aviso' s antes de subir. Quem está na casa com os espinhos em cima leva dano (pulando, não): base + por nível da ala
    'armadilha' => ['ciclo' => 2.6, 'sobe' => 0.8, 'aviso' => 0.6, 'dano' => [4, 1.1]],
    'quebrar' => ['ouroChance' => 0.35, 'ouro' => [1, 3], 'pocaoChance' => 0.05], // o que sai de dentro
    // monstros elite (marco 18): 1 em cada 'cada' (Ala::comElites, pela casa: o mesmo em todo aparelho), dourados e maiores;
    // vida, dano, xp e ouro multiplicam, e quem lutou ganha um item garantido
    'elite' => ['cada' => 20, 'vida' => 2.5, 'dano' => 1.4, 'xp' => 3, 'ouro' => 3, 'tamanho' => 1.3],
    // pet adulto (marco 18): depois de tantos monstros vencidos com ele junto, ajuda 'mais' vezes mais e fica maior
    'petAdulto' => ['vitorias' => 200, 'mais' => 1.25, 'tamanho' => 1.3],
    // levantar o amigo caído (marco 20): quem caiu com amigos na ala espera 'espera' s; o amigo aperta Usar perto e fica junto 'tempo' s; volta com 'vida' da vida
    'reviver' => ['espera' => 12, 'tempo' => 2.5, 'perto' => 1.6, 'vida' => 0.3],
    'grupoClasses' => 0.05, // bônus de grupo (marco 18): cada classe diferente na ala, além da sua, dá 5% de XP a mais
    'bando' => 3,           // cada monstro escrito na ala vira 3 (Ala::comBando), mais 1 a cada 2 heróis além de 2 (Ala::bandoPara)
    // grupo grande: cada monstro com +25% de vida e +8% de dano por herói além do primeiro (até 8 heróis)
    'grupo' => ['vida' => 0.25, 'dano' => 0.08, 'max' => 8],
    'consulta' => ['sozinho' => 500, 'comAmigos' => 200], // ms entre consultas ao servidor (api/mundo)
    'monstroAcorda' => 9,   // casas de caminho até o herói para o grupo acordar
    'monstroDesiste' => 16, // longe assim, ele volta para casa
    'renascer' => 1800,     // s de tempo real até o monstro morto voltar (só em ala sem Guardião vivo)
    'renascerLonge' => 10,  // casas: nunca renasce com herói mais perto que isso da origem
    // Arena dos Desafios (ala 1000, docs/alas/ala1000-arena.md): ondas de monstros já vencidos, com chefe em toda onda
    'arena' => [
        'nome' => 'Arena dos Desafios', 'libera' => 'rei-gosmas', // Guardião que abre o organizador
        'espera' => 6, // s antes da primeira onda (dá tempo de os amigos entrarem)
        'dificuldades' => [ // nivel: soma ao nível médio de quem está dentro; quantidade: fator de monstros; vida: buff
            'facil' => ['nome' => 'Fácil', 'ondas' => 5, 'nivel' => -2, 'quantidade' => 0.8, 'vida' => 1.0],
            'media' => ['nome' => 'Média', 'ondas' => 8, 'nivel' => 0, 'quantidade' => 1.0, 'vida' => 1.15],
            'dificil' => ['nome' => 'Difícil', 'ondas' => 12, 'nivel' => 3, 'quantidade' => 1.3, 'vida' => 1.3],
        ],
        'quantos' => ['base' => 12, 'porOnda' => 2], // monstros comuns por onda para um herói; o grupo multiplica pelo número de heróis
        'forcaPorHeroi' => 1.25, // vida e dano dos monstros × isto a cada herói além do primeiro (acumula; substitui o 'grupo' das alas)
        'maxVivos' => ['base' => 22, 'porHeroi' => 3, 'max' => 30], // ao mesmo tempo (o celular precisa aguentar); o resto espera
        'primeiraLeva' => 10, 'leva' => 5, 'levaCada' => 1.5,
        'chefesCada' => 3, 'chefesHerois' => 2, 'chefesMax' => 5, // 1 chefe por onda, mais 1 a cada 3 ondas e mais 1 a cada 2 heróis extras
        'chefe' => ['vida' => [60, 22], 'dano' => [4, 1.4], 'xp' => [20, 8], 'ouro' => [6, 3], 'tamanho' => 0.95,
            'velocidade' => 1.5, 'alcance' => 1.9, 'aviso' => 0.7, 'recarga' => 1.6, 'raio' => 1.05,
            'golpe' => ['cada' => 5, 'aviso' => 1.0, 'raio' => 1.6, 'dano' => 1.3]], // golpe no chão, com aviso: dano × o do golpe comum
    ],
];
