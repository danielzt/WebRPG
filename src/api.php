<?php
require __DIR__ . '/Db.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function respond(array $data, int $status = 200): void
{
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
}

try {
    $route = $_SERVER['REQUEST_METHOD'] . ' ' . basename(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH));
    $in = [];
    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        $raw = file_get_contents('php://input', length: 16385);
        $in = strlen($raw) <= 16384 ? json_decode($raw ?: '{}', true) : null;
        if (!is_array($in)) throw new ApiError('Pedido inválido.');
    }
    $db = Db::open(getenv('DB_PATH') ?: __DIR__ . '/../data/jogo.sqlite');

    respond(match ($route) {
        'GET ola' => ['ola' => 'Castelo Lume', 'sqlite' => $db->query('SELECT sqlite_version()')->fetchColumn()],
        default => throw new ApiError('Rota desconhecida.', 404),
    });
} catch (ApiError $e) {
    respond(['error' => $e->getMessage()], $e->status);
} catch (Throwable $e) {
    error_log((string) $e);
    respond(['error' => 'Erro no servidor.'], 500);
}
