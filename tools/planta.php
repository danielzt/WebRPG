<?php
// Planta de uma ala vista de cima, para conferir antes de jogar. Só local: http://localhost:8090/webrpg/ferramentas/planta.php?ala=9
require __DIR__ . '/../src/mundo/Ala.php';

$e = fn($s) => htmlspecialchars((string) $s, ENT_QUOTES);
$alas = array_map(fn($f) => (int) substr(basename($f, '.txt'), 3), glob(__DIR__ . '/../src/mundo/ala[0-9]*.txt')); // a história e o Ato 2 (1001+)
sort($alas);
$n = $_GET['ala'] ?? ($alas[0] ?? null);
$n = is_string($n) && preg_match('/^\d{1,4}$/', $n) && in_array((int) $n, $alas, true) ? (int) $n : ($alas[0] ?? null);

$ala = null;
$erros = [];
if ($n !== null) {
    try {
        $ala = Ala::ler(__DIR__ . "/../src/mundo/ala$n.txt");
        $erros = $ala->erros();
    } catch (Throwable $t) {
        $erros = ['Não consegui ler: ' . $t->getMessage()];
    }
}

const T = 14; // pixels por casa
// paredes e o que se pendura nelas: cor do quadrado e da marca
$paredes = [
    '#' => ['#3A2A20', null], 'C' => ['#8A7F70', 'circulo'], 'W' => ['#3A2A20', '#8FD0F5'], 'V' => ['#3A2A20', '#B58BD6'],
    'B' => ['#3A2A20', '#2F5FA8'], 'P' => ['#3A2A20', '#E8B84A'], 't' => ['#3A2A20', '#FF9A3A'], 'E' => ['#3A2A20', '#C9D6E8'],
    'L' => ['#7A5434', '#C0392B'], 'F' => ['#5A4030', '#FF6A2A'], 'G' => ['#555A66', 'grade'], 'H' => ['#3E7A3A', null],
    'T' => ['#8A8070', null], 'h' => ['#C9B48A', null], 'w' => ['#C9B48A', '#8FD0F5'], 'd' => ['#C9B48A', '#6B4A30'],
    '~' => ['#2F6F98', null], 'o' => ['#000000', null],
];
$objetos = [
    'monstro' => ['#D9543F', 'm'], 'guardiao' => ['#B5402F', 'G'], 'bau' => ['#E8B84A', 'b'], 'chave' => ['#FFE08A', 'k'],
    'santuario' => ['#6FE0FF', '✦'], 'npc' => ['#7BD389', 'n'], 'estatua' => ['#A3A8B3', 'e'], 'pergaminho' => ['#F3E3BF', 'p'],
    'alavanca' => ['#C9962E', 'a'], 'fragmento' => ['#B58BD6', 'F'], 'luz' => ['#FFF0A0', '·'], 'decor' => ['#9A8E7A', '•'],
];
$cor = function (int $i): string { return 'hsl(' . (($i * 67) % 360) . ' 45% 72%)'; };
?>
<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<title>Planta<?= $ala ? ' · ' . $e($ala->info['nome'] ?? '') : '' ?></title>
<style>
body { margin: 0; padding: 16px; background: #1B1220; color: #F3E3BF; font: 14px system-ui, sans-serif; }
a { color: #E8B84A; } nav a { margin-right: 10px; } nav a.atual { color: #fff; font-weight: 700; text-decoration: none; }
.ok { color: #7BD389; } .erros { color: #FF9C9C; } .erros li { margin: 2px 0; }
svg { background: #120C10; margin-top: 12px; max-width: 100%; height: auto; }
svg text { font: 9px system-ui, sans-serif; pointer-events: none; }
.legenda { display: flex; flex-wrap: wrap; gap: 4px 14px; margin-top: 10px; font-size: 12px; }
.legenda span::before { content: ''; display: inline-block; width: 10px; height: 10px; margin-right: 4px; background: var(--c); vertical-align: -1px; }
</style>
</head>
<body>
<nav>Alas: <?php foreach ($alas as $a): ?><a href="?ala=<?= $a ?>" class="<?= $a === $n ? 'atual' : '' ?>"><?= $a ?></a><?php endforeach ?></nav>
<?php if (!$ala): ?>
  <p class="erros"><?= $erros ? $e($erros[0]) : 'Nenhuma ala em src/mundo.' ?></p>
<?php else:
    $L = $ala->largura(); $A = $ala->altura();
    $indice = array_flip(array_column($ala->salas, 'letra'));
?>
<h1><?= $e($ala->info['numero'] ?? '?') ?> · <?= $e($ala->info['nome'] ?? '') ?> <small>(<?= $L ?>×<?= $A ?>, nível <?= $e($ala->info['nivel'] ?? '—') ?>)</small></h1>
<?php if ($erros): ?>
  <ul class="erros"><?php foreach ($erros as $x): ?><li><?= $e($x) ?></li><?php endforeach ?></ul>
<?php else: ?>
  <p class="ok">O teste da ala passa.</p>
<?php endif ?>
<svg width="<?= $L * T ?>" height="<?= $A * T ?>" viewBox="0 0 <?= $L * T ?> <?= $A * T ?>" role="img" aria-label="Planta da ala vista de cima">
<?php for ($y = 0; $y < $A; $y++) for ($x = 0; $x < $L; $x++):
    $c = $ala->casa($x, $y); $px = $x * T; $py = $y * T;
    $sala = $ala->salaEm($x, $y);
    $titulo = "$x,$y '$c'" . ($sala ? ' · ' . ($sala['props']['nome'] ?? $sala['letra']) : '');
    if (isset($paredes[$c])):
        [$fundo, $marca] = $paredes[$c]; ?>
  <g><title><?= $e($titulo) ?></title><rect x="<?= $px ?>" y="<?= $py ?>" width="<?= T ?>" height="<?= T ?>" fill="<?= $fundo ?>"/>
  <?php if ($marca === 'circulo'): ?><circle cx="<?= $px + T / 2 ?>" cy="<?= $py + T / 2 ?>" r="<?= T / 2 - 1 ?>" fill="#D8C4A2"/>
  <?php elseif ($marca === 'grade'): ?><path d="M<?= $px + 3 ?> <?= $py ?>v<?= T ?>M<?= $px + 7 ?> <?= $py ?>v<?= T ?>M<?= $px + 11 ?> <?= $py ?>v<?= T ?>" stroke="#C9CED6"/>
  <?php elseif ($marca): ?><rect x="<?= $px + 4 ?>" y="<?= $py + 4 ?>" width="<?= T - 8 ?>" height="<?= T - 8 ?>" fill="<?= $marca ?>"/><?php endif ?></g>
<?php else:
        $fundo = $sala ? $cor($indice[$sala['letra']]) : '#FF00FF';
        $h = $ala->alturaChao($x, $y); ?>
  <g><title><?= $e($titulo . ($h ? " · altura $h" : '')) ?></title><rect x="<?= $px ?>" y="<?= $py ?>" width="<?= T ?>" height="<?= T ?>" fill="<?= $fundo ?>" stroke="rgba(0,0,0,.08)"/>
  <?php if ($c === 'r'): ?><rect x="<?= $px + 1 ?>" y="<?= $py + 1 ?>" width="<?= T - 2 ?>" height="<?= T - 2 ?>" fill="#A8243A" opacity=".75"/>
  <?php elseif ($c === ','): ?><rect x="<?= $px + 3 ?>" y="<?= $py + 3 ?>" width="<?= T - 6 ?>" height="<?= T - 6 ?>" fill="#fff" opacity=".35"/>
  <?php elseif ($h): ?><rect x="<?= $px ?>" y="<?= $py ?>" width="<?= T ?>" height="<?= T ?>" fill="#000" opacity="<?= $h * .07 ?>"/><text x="<?= $px + 4 ?>" y="<?= $py + 10 ?>" fill="#222"><?= $h ?></text>
  <?php elseif (in_array($c, ['D', 'K', 'S', 'X'], true)): ?><rect x="<?= $px + 1 ?>" y="<?= $py + 1 ?>" width="<?= T - 2 ?>" height="<?= T - 2 ?>" fill="<?= ['D' => '#8A5A34', 'K' => '#E8B84A', 'S' => '#555', 'X' => '#2F7A55'][$c] ?>"/><text x="<?= $px + 4 ?>" y="<?= $py + 10 ?>" fill="#fff"><?= $c ?></text>
  <?php endif ?></g>
<?php endif; endfor ?>
<?php foreach ($ala->salas as $i => $s): ?>
  <rect x="<?= $s['x'] * T ?>" y="<?= $s['y'] * T ?>" width="<?= $s['l'] * T ?>" height="<?= $s['a'] * T ?>" fill="none" stroke="<?= $cor($i) ?>" stroke-dasharray="3 2"/>
  <text x="<?= $s['x'] * T + 3 ?>" y="<?= $s['y'] * T + 10 ?>" fill="#fff"><?= $e($s['letra'] . ' · ' . ($s['props']['nome'] ?? '')) ?></text>
<?php endforeach ?>
<?php foreach ($ala->objetos as $o):
    [$fundo, $letra] = $objetos[$o['tipo']] ?? ['#fff', '?'];
    if (in_array($o['tipo'], ['porta', 'saida'], true)) continue; // já aparecem como K e X
    $ox = ($o['x'] + (floor($o['x']) == $o['x'] ? .5 : 0)) * T; $oy = ($o['y'] + (floor($o['y']) == $o['y'] ? .5 : 0)) * T; ?>
  <g><title><?= $e(trim("{$o['tipo']} {$o['nome']} em {$o['x']},{$o['y']} " . implode(' ', array_map(fn($k, $v) => "$k=$v", array_keys($o['props']), $o['props'])))) ?></title>
  <circle cx="<?= $ox ?>" cy="<?= $oy ?>" r="<?= $o['tipo'] === 'decor' ? 2.5 : 5.5 ?>" fill="<?= $fundo ?>" stroke="#1B1220"/>
  <?php if ($o['tipo'] !== 'decor'): ?><text x="<?= $ox ?>" y="<?= $oy + 3 ?>" text-anchor="middle" fill="#1B1220"><?= $e($letra) ?></text><?php endif ?></g>
<?php endforeach ?>
<?php if (preg_match('/^(\d+),(\d+)$/', $ala->info['chegada'] ?? '', $m)): ?>
  <g><title>chegada</title><path d="M<?= $m[1] * T + T / 2 ?> <?= $m[2] * T + 2 ?>l5 10h-10z" fill="#fff" stroke="#1B1220"/></g>
<?php endif ?>
</svg>
<div class="legenda">
  <span style="--c:#3A2A20">parede</span><span style="--c:#8FD0F5">janela</span><span style="--c:#B58BD6">vitral</span><span style="--c:#2F5FA8">estandarte</span>
  <span style="--c:#E8B84A">quadro / porta com chave</span><span style="--c:#FF9A3A">tocha</span><span style="--c:#C9D6E8">espelho</span><span style="--c:#7A5434">estante</span>
  <span style="--c:#A8243A">tapete</span><span style="--c:#2F7A55">saída</span><span style="--c:#D9543F">m monstro</span><span style="--c:#6FE0FF">✦ santuário</span>
  <span style="--c:#9A8E7A">• enfeite</span><span style="--c:#fff">▲ chegada</span>
</div>
<p><small>Passe o mouse numa casa para ver a posição, a sala e o objeto.</small></p>
<?php endif ?>
</body>
</html>
