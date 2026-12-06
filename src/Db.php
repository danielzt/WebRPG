<?php
/** Erro de regra: vira {"error": mensagem} com o status HTTP. */
final class ApiError extends Exception
{
    public function __construct(string $message, public int $status = 400)
    {
        parent::__construct($message);
    }
}

final class Db
{
    public static function open(string $path): PDO
    {
        $db = new PDO('sqlite:' . $path, null, null, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        ]);
        $db->exec('PRAGMA busy_timeout=3000; PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON');
        // as tabelas (campanhas, heróis, monstros) entram no marco 4, com CREATE TABLE IF NOT EXISTS aqui
        return $db;
    }

    /** BEGIN IMMEDIATE: pega a trava de escrita antes de ler, para duas requisições não decidirem juntas. */
    public static function tx(PDO $db, callable $fn): mixed
    {
        $db->exec('BEGIN IMMEDIATE');
        try {
            $result = $fn();
            $db->exec('COMMIT');
            return $result;
        } catch (Throwable $e) {
            $db->exec('ROLLBACK');
            throw $e;
        }
    }
}
