<?php
// incluído por tests/run.php: a Arena dos Desafios (src/Arena.php, ala 1000)
$db = Db::open(':memory:');
$erro = function (callable $fn): ?ApiError { try { $fn(); return null; } catch (ApiError $e) { return $e; } };
$c = Campanhas::criar($db, ['senha' => 'zana']);
$base = ['senha' => 'zana', 'codigo' => $c['codigo']];
$pontos = ['for' => 2, 'vig' => 2, 'int' => 0, 'agi' => 1];
$tk = heroiEm($db, $base + ['nome' => 'Ana', 'classe' => 'guerreiro', 'atributos' => $pontos])['token'];
$tk2 = heroiEm($db, $base + ['nome' => 'Bia', 'classe' => 'mago', 'atributos' => $pontos])['token'];

$estado = fn() => json_decode($db->query('SELECT state FROM campaigns')->fetchColumn(), true);
$gravar = function (array $s) use ($db) { $db->prepare('UPDATE campaigns SET state = ?')->execute([json_encode($s)]); };
$consulta = fn(string $t, int $vida = 30, array $mais = [], int $ala = Arena::ALA) => Mundo::consultar($db, $mais + ['token' => $t, 'ala' => $ala, 'pos' => ['x' => 16.5, 'z' => 25.5, 'vida' => $vida, 'vidaMax' => 30, 'nivel' => 6]]);
$comecar = fn(array $e = []) => Arena::pedido($db, $e + ['token' => $tk, 'op' => 'comecar', 'dificuldade' => 'facil', 'monstros' => ['gosma'], 'chefes' => ['rei-gosmas']]);
/** Passa a espera da primeira onda e o intervalo entre as levas. */
$passar = function () use ($estado, $gravar) { $s = $estado(); $s['arena']['inicio'] -= 60; $s['arena']['levaT'] = 0; $gravar($s); };

check('arena: fechada antes do Rei das Gosmas', $erro($comecar)?->getMessage() === 'A arena abre depois de vencer o Rei das Gosmas.');
$consulta($tk, 30, ['eventos' => []], 0);
$s = $estado(); $s['guardioes'] = ['rei-gosmas']; $gravar($s);
check('arena: monstro não vencido é recusado', $erro(fn() => $comecar(['monstros' => ['urso-gelo']])) !== null);
check('arena: chefe não vencido é recusado', $erro(fn() => $comecar(['chefes' => ['malvar']])) !== null);
check('arena: dificuldade desconhecida é recusada', $erro(fn() => $comecar(['dificuldade' => 'impossivel'])) !== null);
check('arena: o tentáculo, que não anda, não entra', !in_array('tentaculo', Arena::disponiveis(['contas' => ['tentaculo' => 3, 'pergaminho' => 1]], [])['monstros'], true));
check('arena: a ficha que conta libera o monstro', Arena::disponiveis(['contas' => ['urso-gelo' => 1]], [])['monstros'] === ['urso-gelo']);

check('arena: começa', $comecar() === ['ok' => true]);
check('arena: o segundo a pedir entra na mesma', $comecar(['token' => $tk2]) === ['andamento' => true]);
$r = $consulta($tk);
check('arena: antes da espera não há monstro', $r['arena']['estado'] === 'espera' && $r['arena']['lista'] === []);
$passar();
$r = $consulta($tk);
$a = $r['arena']; $chefes = array_values(array_filter($a['lista'], fn($m) => !empty($m['chefe'])));
check('arena: a primeira onda tem chefe e uma leva de monstros', $a['onda'] === 1 && $a['total'] === 5 && count($chefes) === 1 && count($a['lista']) > 5);
check('arena: nível pelo grupo menos a dificuldade', $a['lista'][0]['nivel'] === 4);
check('arena: a mesma onda para quem chega depois', array_column($consulta($tk2)['arena']['lista'], 'id')[0] === $a['lista'][0]['id']);

// mata a onda inteira, leva a leva: a próxima começa na hora
$vencerOnda = function () use (&$a, $consulta, $tk, $estado, $gravar, $passar) {
    $onda = $a['onda'];
    for ($i = 0; $i < 40 && $a['estado'] === 'ondas' && $a['onda'] === $onda; $i++) {
        $passar();
        $danos = [];
        foreach (array_slice($estado()['arena']['lista'], 0, $estado()['arena']['liberados']) as $m) for ($v = $m['vida']; $v > 0 && count($danos) < 200; $v -= 500) $danos[] = ['id' => $m['id'], 'valor' => min(500, $v)];
        $a = $consulta($tk, 30, ['danos' => $danos])['arena'];
    }
};
$vencerOnda();
check('arena: onda no chão, a seguinte começa na hora', $a['onda'] === 2 && $a['lista'] !== [] && str_starts_with($a['lista'][0]['id'], 'r1o2:'));
for ($k = 0; $k < 10 && $a['estado'] !== 'vencida'; $k++) $vencerOnda();
check('arena: a última onda leva a vencida', $a['estado'] === 'vencida' && $a['onda'] === 5);
check('arena: nada renasce nem sobra monstro contado', $a['restam'] === 0);
$consulta($tk, 30, [], 0); $consulta($tk2, 30, [], 0);
check('arena: todos saíram, acabou', !isset($estado()['arena']));

// mais heróis, mais monstros e mais fortes; chefes aumentam com as ondas
$ala = Ala::numero(Arena::ALA);
$nascer = array_values(array_filter($ala->objetos, fn($o) => $o['tipo'] === 'nascer'));
$base1 = ['rodada' => 1, 'dificuldade' => 'media', 'tipos' => ['gosma'], 'chefes' => ['rei-gosmas']];
$um = Arena::onda($base1, 1, [['nivel' => 6, 'vida' => 1]], $nascer);
$dois = Arena::onda($base1, 1, [['nivel' => 6, 'vida' => 1], ['nivel' => 6, 'vida' => 1]], $nascer);
check('arena: a composição não tem sorteio', $um === Arena::onda($base1, 1, [['nivel' => 6, 'vida' => 1]], $nascer));
check('arena: o grupo recebe mais monstros e mais fortes', count($dois) > count($um) && $dois[0]['vida'] > $um[0]['vida']);
$n = fn(array $l, bool $chefe) => count(array_filter($l, fn($m) => !empty($m['chefe']) === $chefe));
$tres = Arena::onda($base1, 1, array_fill(0, 3, ['nivel' => 6, 'vida' => 0]), $nascer);
check('arena: a quantidade multiplica pelos heróis, caídos também', $n($um, false) === 12 && $n($dois, false) === 24 && $n($tres, false) === 36);
check('arena: a força multiplica por 1,25 a cada herói', abs(end($dois)['dano'] - end($um)['dano'] * 1.25) <= 0.12 && abs(end($tres)['vida'] - end($um)['vida'] * 1.5625) <= 1.3);
check('arena: mais um chefe a cada 2 heróis extras, até 5', $n($um, true) === 1 && $n($dois, true) === 1 && $n($tres, true) === 2 && $n(Arena::onda($base1, 12, array_fill(0, 8, ['nivel' => 6]), $nascer), true) === 5);
check('arena: mais chefes nas ondas altas', count(array_filter(Arena::onda($base1, 7, [['nivel' => 6]], $nascer), fn($m) => !empty($m['chefe']))) === 3);

// vencida com alguém ainda dentro: dá para começar outra
$comecar(); $consulta($tk); $s = $estado(); $s['arena']['estado'] = 'vencida'; $gravar($s);
$rodada = $s['arena']['rodada'];
check('arena: vencida não impede a próxima', $comecar() === ['ok' => true] && $estado()['arena']['rodada'] === $rodada + 1);
unset($s); $s = $estado(); unset($s['arena'], $s['pos']); $gravar($s);

// morrer: sozinho (ou todos caídos) acaba; com um de pé, continua
$comecar(); $consulta($tk); $consulta($tk2); $passar(); $consulta($tk);
$consulta($tk, 0);
check('arena: com um amigo de pé, o caído não encerra', isset($estado()['arena']));
$consulta($tk2, 0);
check('arena: todos caídos, acabou', !isset($estado()['arena']));
check('arena: recarregar na arena acabada volta para a Vila', Arena::voltar(['ala' => 1000, 'vida' => 10], [])['ala'] === 0 && Arena::voltar(['ala' => 1000, 'vida' => 10], ['arena' => []]) === null && Arena::voltar(['ala' => 1000, 'vida' => 0], ['arena' => []])['ala'] === 0);

// Gestão: encerrar apaga o estado e os monstros
$comecar(); $consulta($tk); $passar(); $r = $consulta($tk); $consulta($tk, 30, ['danos' => [['id' => $r['arena']['lista'][0]['id'], 'valor' => 5]]]);
$id = (int) $db->query('SELECT id FROM campaigns')->fetchColumn();
Gestao::pedido($db, ['senha' => 'zana', 'codigo' => '292910', 'op' => 'mundo', 'id' => $id, 'acao' => 'arena']);
check('gestão: encerrar a arena', !isset($estado()['arena']) && (int) $db->query('SELECT COUNT(*) FROM castle_monsters WHERE ala = 1000')->fetchColumn() === 0);
