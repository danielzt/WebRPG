<?php
require __DIR__ . '/Db.php';
require __DIR__ . '/mundo/Ala.php';
require __DIR__ . '/Campanhas.php';
require __DIR__ . '/Mundo.php';
require __DIR__ . '/Arena.php';
require __DIR__ . '/Gestao.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function respond(array $data, int $status = 200): void
{
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
}

/** ?n=0..9 vira src/mundo/alaN.txt; qualquer outra coisa é 404. */
function alaPedida(): Ala
{
    $n = $_GET['n'] ?? '';
    if (!is_string($n) || !preg_match('/^\d{1,4}$/', $n) || (((int) $n < Catacumbas::PRIMEIRA || (int) $n > Catacumbas::ULTIMA) && !is_file(__DIR__ . "/mundo/ala$n.txt"))) throw new ApiError('Ala não encontrada.', 404);
    // shortcut: lê o texto (ou monta o andar) a cada pedido; guardar o JSON em cache se pesar
    return Ala::numero((int) $n);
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
        'GET ala' => alaPedida()->comBando(Ala::bandoPara(Campanhas::tabelas()['bando'], max(1, min(8, (int) ($_GET['herois'] ?? 1)))), (int) Campanhas::tabelas()['elite']['cada'])->json(),
        'GET tabelas' => Campanhas::tabelas() + ['moradas' => Campanhas::moradas()],
        'POST senha' => (Campanhas::conferirSenha($in) ?? ['ok' => true]),
        'POST campanha' => Campanhas::criar($db, $in),
        'POST herois' => Campanhas::herois($db, $in),
        'POST heroi' => Campanhas::criarHeroi($db, $in),
        'POST jogador' => Campanhas::jogador($db, $in),
        'POST meus' => Campanhas::meus($db, $in),
        'POST renomear' => Campanhas::renomear($db, $in),
        'POST juntar' => Campanhas::juntar($db, $in),
        'POST entrar' => Campanhas::entrar($db, $in),
        'POST lobby' => Campanhas::lobby($db, $in),
        'POST eu' => Campanhas::eu($db, $in),
        'POST salvar' => Campanhas::salvar($db, $in),
        'POST mundo' => Mundo::consultar($db, $in),
        'POST arena' => Arena::pedido($db, $in),
        'POST placar' => Mundo::placar($db, $in),
        'POST movel' => Mundo::movel($db, $in),
        'POST peixe' => Mundo::peixe($db, $in),
        'POST gestao' => Gestao::pedido($db, $in),
        default => throw new ApiError('Rota desconhecida.', 404),
    });
} catch (ApiError $e) {
    respond(['error' => $e->getMessage()], $e->status);
} catch (Throwable $e) {
    error_log((string) $e);
    respond(['error' => 'Erro no servidor.'], 500);
}
