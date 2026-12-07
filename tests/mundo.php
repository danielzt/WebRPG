<?php
// incluído por tests/run.php: o mundo da campanha (monstros, relógio da ala, progresso do grupo)
$db = Db::open(':memory:');
$c = Campanhas::criar($db, ['senha' => 'zana']);
$base = ['senha' => 'zana', 'codigo' => $c['codigo']];
$pontos = ['for' => 2, 'vig' => 2, 'int' => 0, 'agi' => 1];
$t = Campanhas::criarHeroi($db, $base + ['nome' => 'Ana', 'classe' => 'guerreiro', 'atributos' => $pontos])['token'];
$t2 = Campanhas::criarHeroi($db, $base + ['nome' => 'Bia', 'classe' => 'mago', 'atributos' => $pontos])['token'];
$longe = ['x' => 36.5, 'z' => 61.5];  // chegada da ala 1, longe da gosma de 29,52
$mundo = fn(string $tk, array $mais = []) => Mundo::consultar($db, $mais + ['token' => $tk, 'ala' => 1, 'pos' => $longe]);
$achar = fn(array $r, string $id) => array_values(array_filter($r['monstros'], fn($m) => $m['id'] === $id))[0] ?? null;
/** Faz o relógio da ala 1 andar sem esperar: volta o último tick no tempo. */
$andar = function (float $s) use ($db) {
    $st = json_decode($db->query('SELECT state FROM campaigns')->fetchColumn(), true);
    $st['relogio']['1'] += $s;
    $db->prepare('UPDATE campaigns SET state = ?')->execute([json_encode($st)]);
};

$r = $mundo($t);
check('mundo novo: todos os monstros cheios na origem', $r['monstros'] === [] && $r['grupo']['abertas'] === []);

$r = $mundo($t, ['monstros' => [['id' => '29,52', 'x' => 30.2, 'z' => 53.1, 'vida' => 4], ['id' => '0,0', 'x' => 1, 'z' => 1, 'vida' => 1]]]);
check('monstro ferido fica ferido e onde parou', $achar($r, '29,52') == ['id' => '29,52', 'x' => 30.2, 'z' => 53.1, 'vida' => 4]);
check('monstro inventado é ignorado', $achar($r, '0,0') === null);
check('o outro herói vê o mesmo monstro', $achar($mundo($t2), '29,52')['vida'] === 4);
check('vida acima da cheia é cortada', $achar($mundo($t, ['monstros' => [['id' => '42,52', 'x' => 42.5, 'z' => 52.5, 'vida' => 999]]]), '42,52')['vida'] === 9);

$mundo($t, ['monstros' => [['id' => '29,52', 'x' => 30, 'z' => 53, 'vida' => 0]]]);
$r = $mundo($t, ['monstros' => [['id' => '29,52', 'x' => 30, 'z' => 53, 'vida' => 9]]]);
check('morto não volta pelo aparelho', $achar($r, '29,52')['vida'] === 0);

$andar(1700);
check('ainda não renasce antes de 30 min de jogo', $achar($mundo($t), '29,52')['vida'] === 0);
$andar(200);
check('com herói perto da origem, não renasce', $achar($mundo($t, ['pos' => ['x' => 29.5, 'z' => 55.5]]), '29,52')['vida'] === 0);
$mundo($t2); // a Bia está longe; a Ana continua perto (consultou há pouco)
check('nem quando outro herói consulta', $achar($mundo($t2), '29,52')['vida'] === 0);
$mundo($t);  // a Ana se afastou
check('renasce cheio na origem depois de 30 min de jogo', $achar($mundo($t), '29,52') === null);

$st = json_decode($db->query('SELECT state FROM campaigns')->fetchColumn(), true);
$st['tick']['1'] -= 3600; // uma hora sem ninguém na ala
$db->prepare('UPDATE campaigns SET state = ?')->execute([json_encode($st)]);
$antes = $st['relogio']['1'];
$mundo($t);
$depois = json_decode($db->query('SELECT state FROM campaigns')->fetchColumn(), true)['relogio']['1'];
check('ala vazia fica congelada (conta no máximo 10 s)', $depois - $antes <= 10.01);

$r = $mundo($t, ['eventos' => [['abrir' => '1:35,16'], ['abrir' => '1:20,20'], ['abrir' => '2:35,16'], ['acender' => '1:61,53'], ['acender' => '1:5,5'], ['guardiao' => 'rei-gosmas'], ['guardiao' => 'dragao']]]);
check('grade aberta vale para o grupo', $r['grupo']['abertas'] === ['1:35,16']);
check('santuário aceso vale para o grupo', $r['grupo']['acesos'] === ['1:61,53']);
check('Guardião vencido vale para o grupo', $r['grupo']['guardioes'] === ['rei-gosmas']);
check('a outra heroína vê a grade aberta', $mundo($t2)['grupo']['abertas'] === ['1:35,16']);

// ficha do marco 4, com o progresso do grupo dentro do herói
$db->prepare('UPDATE heroes SET ficha = json_set(ficha, \'$.abertas\', json(\'["1:66,8"]\'), \'$.acesos\', json(\'["1:7,27"]\'), \'$.guardioes\', json(\'[]\')) WHERE token = ?')->execute([$t2]);
$r = $mundo($t2);
check('ficha antiga passa o progresso para o grupo', in_array('1:66,8', $r['grupo']['abertas'], true) && in_array('1:7,27', $r['grupo']['acesos'], true));
check('e sai da ficha', !isset(Campanhas::eu($db, ['token' => $t2])['heroi']['ficha']['abertas']));
check('token errado é 401', (function () use ($db) { try { Mundo::consultar($db, ['token' => 'x', 'ala' => 1]); } catch (ApiError $e) { return $e->status === 401; } return false; })());
