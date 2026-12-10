<?php
// incluído por tests/run.php: a casa do grupo (marco 31) e a pescaria no lago da Vila (marco 30)
$db = Db::open(':memory:');
$c = Campanhas::criar($db, ['senha' => 'zana']);
$base = ['senha' => 'zana', 'codigo' => $c['codigo']];
$pontos = ['for' => 2, 'vig' => 2, 'int' => 0, 'agi' => 1];
$t = heroiEm($db, $base + ['nome' => 'Ana', 'classe' => 'guerreiro', 'atributos' => $pontos])['token'];
$t2 = heroiEm($db, $base + ['nome' => 'Bia', 'classe' => 'mago', 'atributos' => $pontos])['token'];
$naVila = fn(string $tk) => Mundo::consultar($db, ['token' => $tk, 'ala' => 0, 'pos' => ['x' => 8.5, 'z' => 2.5]]); // no píer
$ouroDe = function (string $nome) use ($db) {
    $s = json_decode($db->query('SELECT state FROM campaigns')->fetchColumn(), true);
    $id = $db->query("SELECT id FROM heroes WHERE nome = '$nome'")->fetchColumn();
    return (int) ($s['ouro'][$id] ?? 0);
};
$darOuro = function (string $nome, int $n) use ($db) {
    $s = json_decode($db->query('SELECT state FROM campaigns')->fetchColumn(), true);
    $s['ouro'][(string) $db->query("SELECT id FROM heroes WHERE nome = '$nome'")->fetchColumn()] = $n;
    $db->prepare('UPDATE campaigns SET state = ?')->execute([json_encode($s)]);
};
$erro = function (callable $fn): string { try { $fn(); return ''; } catch (ApiError $e) { return $e->getMessage(); } };
$T = Campanhas::tabelas();

// ---- móveis ----
check('móvel sem ouro dá erro', str_starts_with($erro(fn() => Mundo::movel($db, ['token' => $t, 'movel' => 'cama', 'opcao' => 'palha'])), 'Falta ouro'));
check('móvel inventado dá erro', $erro(fn() => Mundo::movel($db, ['token' => $t, 'movel' => 'cama', 'opcao' => 'ouro-puro'])) === 'Esse móvel não existe.');
$darOuro('Ana', 1000);
$r = Mundo::movel($db, ['token' => $t, 'movel' => 'cama', 'opcao' => 'palha']);
check('comprar móvel tira o preço do ouro', $r['ouro'] === 1000 - $T['casa']['moveis']['cama']['opcoes']['palha']['preco'] && $r['casa']['cama'] === 'palha');
check('a amiga vê o móvel do grupo', ((array) $naVila($t2)['grupo']['casa'])['cama'] === 'palha');
check('o mesmo móvel de novo dá erro', $erro(fn() => Mundo::movel($db, ['token' => $t2, 'movel' => 'cama', 'opcao' => 'palha'])) === 'Esse já está na casa.');
check('quem não comprou não pagou', $ouroDe('Bia') === 0);

// ---- peixes ----
check('pescar fora da Vila dá erro', $erro(fn() => Mundo::peixe($db, ['token' => $t, 'peixe' => 'lambari', 'tamanho' => 10])) === 'Só dá para pescar no lago da Vila.');
$naVila($t); $naVila($t2);
check('tamanho fora da tabela dá erro', $erro(fn() => Mundo::peixe($db, ['token' => $t, 'peixe' => 'lambari', 'tamanho' => 999])) === 'Esse peixe não existe.');
check('peixe inventado dá erro', $erro(fn() => Mundo::peixe($db, ['token' => $t, 'peixe' => 'tubarao', 'tamanho' => 10])) === 'Esse peixe não existe.');
$antes = $ouroDe('Ana');
$r = Mundo::peixe($db, ['token' => $t, 'peixe' => 'lambari', 'tamanho' => 10]);
check('o peixe vira ouro', $r['ouro'] === $antes + (int) round($T['pesca']['peixes']['lambari']['ouro'][0] + $T['pesca']['peixes']['lambari']['ouro'][1] * 10));
check('o primeiro é recorde do grupo', $r['recorde'] && $r['recordes']['lambari'] === ['nome' => 'Ana', 'tamanho' => 10]);
check('dois peixes seguidos dá erro', $erro(fn() => Mundo::peixe($db, ['token' => $t, 'peixe' => 'lambari', 'tamanho' => 12])) === 'Calma: um peixe de cada vez.');
$r = Mundo::peixe($db, ['token' => $t2, 'peixe' => 'lambari', 'tamanho' => 8]);
check('menor não tira o recorde', !$r['recorde'] && $r['recordes']['lambari']['nome'] === 'Ana');
$s = json_decode($db->query('SELECT state FROM campaigns')->fetchColumn(), true); unset($s['pescou']); $db->prepare('UPDATE campaigns SET state = ?')->execute([json_encode($s)]);
$r = Mundo::peixe($db, ['token' => $t2, 'peixe' => 'lambari', 'tamanho' => 13]);
check('maior vira o recorde', $r['recorde'] && $r['recordes']['lambari'] === ['nome' => 'Bia', 'tamanho' => 13]);
check('o grupo vê os recordes', ((array) $naVila($t)['grupo']['recordes'])['lambari']['tamanho'] === 13);
$s = json_decode($db->query('SELECT state FROM campaigns')->fetchColumn(), true); unset($s['pescou']); $db->prepare('UPDATE campaigns SET state = ?')->execute([json_encode($s)]);
$r = Mundo::peixe($db, ['token' => $t, 'peixe' => 'bota']);
check('a bota vale pouco e não é recorde', !$r['recorde'] && $r['preco'] === $T['pesca']['tralhas']['bota']['ouro']);

// ---- o caderno de pesca na ficha ----
$ficha = Campanhas::eu($db, ['token' => $t])['heroi']['ficha'];
Campanhas::salvar($db, ['token' => $t, 'ficha' => ['peixes' => ['lambari' => 10]] + $ficha]);
check('a ficha guarda o maior de cada peixe', (array) Campanhas::eu($db, ['token' => $t])['heroi']['ficha']['peixes'] === ['lambari' => 10]);
check('peixe inventado na ficha dá erro', $erro(fn() => Campanhas::salvar($db, ['token' => $t, 'ficha' => ['peixes' => ['tubarao' => 10]] + $ficha])) !== '');
check('tamanho impossível na ficha dá erro', $erro(fn() => Campanhas::salvar($db, ['token' => $t, 'ficha' => ['peixes' => ['lambari' => 500]] + $ficha])) !== '');

// uma lareira numa parede com chão dos dois lados aparece também na rua, parecendo uma porta
$v = Ala::numero(0);
for ($y = 0; $y < 36; $y++) for ($x = 0; $x < 44; $x++) {
    if ($v->casa($x, $y) !== 'F') continue;
    $lados = array_filter([[1, 0], [-1, 0], [0, 1], [0, -1]], fn($d) => str_contains(Ala::CHAO, $v->casa($x + $d[0], $y + $d[1])));
    check("Vila: a lareira em $x,$y só aparece de um lado", count($lados) === 1);
}

// ---- marco 34: os cantos de compra, a casa que não tranca e o píer perto da rua ----
$cantos = []; $livros = []; $bloqueado = [];
foreach ($v->objetos as $o) {
    if ($o['tipo'] === 'movel') $cantos[$o['nome']] = [$o['x'], $o['y']];
    if ($o['tipo'] === 'npc' && str_starts_with($o['nome'], 'livro-')) $livros[$o['nome']] = [$o['x'], $o['y']];
    if (in_array($o['tipo'], ['npc', 'movel', 'trofeu'], true)) $bloqueado["{$o['x']},{$o['y']}"] = true; // casa toda comprada
}
$nomes = array_keys($cantos); sort($nomes); $catalogo = array_keys($T['casa']['moveis']); sort($catalogo);
check('todo canto da Vila tem catálogo e todo catálogo tem canto', $nomes === $catalogo);
check('os dois livros estão na casa', count($livros) === 2);
foreach ($T['casa']['moveis'] as $k => $m) if (str_starts_with($k, 'tapete') || str_starts_with($k, 'quadro')) unset($bloqueado[implode(',', $cantos[$k])]);
$passos = function (array $de) use ($v, &$bloqueado): array {
    $d = ["$de[0],$de[1]" => 0]; $fila = [$de];
    for ($i = 0; $i < count($fila); $i++) {
        [$x, $y] = $fila[$i];
        foreach ([[1, 0], [-1, 0], [0, 1], [0, -1]] as [$dx, $dy]) {
            $n = [$x + $dx, $y + $dy]; $k = "$n[0],$n[1]";
            if (isset($d[$k]) || isset($bloqueado[$k]) || !str_contains(Ala::CHAO . '+', $v->casa($n[0], $n[1]))) continue;
            $d[$k] = $d["$x,$y"] + 1; $fila[] = $n;
        }
    }
    return $d;
};
$d = $passos([11, 6]);
$presos = array_filter($cantos + $livros, fn($p) => !array_filter([[1, 0], [-1, 0], [0, 1], [0, -1], [0, 0]], fn($l) => isset($d[($p[0] + $l[0]) . ',' . ($p[1] + $l[1])])));
check('com a casa toda mobiliada dá para chegar em cada canto: ' . implode(' ', array_keys($presos)), !$presos);
check('o píer fica a poucos passos da rua', isset($d['10,2']) && $d['10,2'] <= 6);
foreach ($livros as $n => [$x, $y]) check("o $n não fica colado num canto de compra", !array_filter($cantos, fn($p) => hypot($p[0] - $x, $p[1] - $y) <= 1.5));

// ---- marco 35: o Livro dos Monstros sabe onde cada um mora ----
$moradas = Campanhas::moradas();
$sem = array_diff(array_keys($T['monstros']), array_keys($moradas['monstros']), ['tentaculo']);
check('todo monstro mora em alguma ala: ' . implode(' ', $sem), !$sem);
check('todo Guardião tem a ala dele', !array_diff(array_keys($T['guardioes']), array_keys($moradas['guardioes'])));

// ---- marco 36: o quintal dos pets, atrás da casa ----
$quintal = array_values(array_filter($v->salas, fn($s) => in_array('quintal', $s['props'], true) || isset($s['props']['quintal'])))[0] ?? null;
check('a Vila tem o quintal', $quintal !== null);
$canteiros = [];
if ($quintal) for ($y = $quintal['y']; $y < $quintal['y'] + 7; $y++) for ($x = $quintal['x']; $x < $quintal['x'] + 6; $x++) {
    $ocupado = array_filter($v->objetos, fn($o) => $o['x'] === $x && $o['y'] === $y && $o['nome'] === 'arvore');
    if ($v->casa($x, $y) === '.' && !$ocupado && "$x,$y" !== '12,19') $canteiros[] = "$x,$y"; // 12,19 é o portão
}
check('cabem todos os pets no quintal', count($canteiros) >= count($T['pets']));
check('dá para andar até todo o quintal', !array_diff($canteiros, array_keys($d)));
$bloqueado['9,22'] = true;
check('dá para entrar no quintal por fora, pelo portãozinho', isset($passos([11, 6])['12,19']) && !array_diff($canteiros, array_keys($passos([11, 6]))));
$bloqueado['12,19'] = true;
check('o quintal só abre pela casa e pelo portãozinho', !array_intersect($canteiros, array_keys($passos([11, 6]))) || $canteiros === ['12,19']);
unset($bloqueado['9,22'], $bloqueado['12,19']);

// pet comprado é para sempre, mesmo se chegar uma ficha atrasada
$f0 = (array) Campanhas::eu($db, ['token' => $t])['heroi']['ficha'];
Campanhas::salvar($db, ['token' => $t, 'ficha' => ['pets' => ['gatinho'], 'pet' => 'gatinho'] + $f0]);
Campanhas::salvar($db, ['token' => $t, 'ficha' => ['pets' => ['coelho'], 'pet' => 'coelho'] + $f0]);
Campanhas::salvar($db, ['token' => $t, 'ficha' => ['pets' => [], 'pet' => null] + $f0]);
$f1 = (array) Campanhas::eu($db, ['token' => $t])['heroi']['ficha'];
check('os pets do herói nunca somem', $f1['pets'] === ['gatinho', 'coelho'] && $f1['pet'] === null);
