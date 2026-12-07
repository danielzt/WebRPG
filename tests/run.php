<?php
// php tests/run.php  (no Docker: docker compose exec web php tests/run.php)
require __DIR__ . '/../src/Db.php';
require __DIR__ . '/../src/Campanhas.php';
require __DIR__ . '/../src/Mundo.php';

$failed = 0;
function check(string $what, bool $ok): void
{
    global $failed;
    if (!$ok) { $failed++; echo "FALHOU: $what\n"; }
}

$db = Db::open(':memory:');
$db->exec('CREATE TABLE t (n INTEGER)');
Db::tx($db, fn() => $db->exec('INSERT INTO t VALUES (1)'));
check('transação grava', (int) $db->query('SELECT COUNT(*) FROM t')->fetchColumn() === 1);
try {
    Db::tx($db, function () use ($db) { $db->exec('INSERT INTO t VALUES (2)'); throw new ApiError('não', 409); });
} catch (ApiError $e) {
    check('ApiError leva o status', $e->status === 409);
}
check('erro desfaz a transação', (int) $db->query('SELECT COUNT(*) FROM t')->fetchColumn() === 1);

require __DIR__ . '/alas.php';
require __DIR__ . '/campanhas.php';
require __DIR__ . '/mundo.php';

echo $failed ? "$failed teste(s) falharam\n" : "ok\n";
exit($failed ? 1 : 0);
