<?php
/**
 * Campanhas e heróis (plano §11.1). Entrar na campanha já é jogar: não há "começar partida".
 * O herói guarda a ficha (nível, XP, ouro, saco…) em JSON; o cliente manda a ficha e o servidor confere os limites.
 */
final class Campanhas
{
    const SENHA = 'zana';
    const LETRAS = 'BCDFGHJKLMNPQRSTVWXZ'; // sem vogais (nada de palavrão sem querer) e sem letras que se confundem
    const MAX_HEROIS = 4;
    const DIAS_SEM_USO = 90;

    public static function criarTabelas(PDO $db): void
    {
        $db->exec('CREATE TABLE IF NOT EXISTS campaigns (
            id INTEGER PRIMARY KEY, codigo TEXT NOT NULL UNIQUE, criada INTEGER NOT NULL, acesso INTEGER NOT NULL, state TEXT NOT NULL DEFAULT \'{}\')');
        $db->exec('CREATE TABLE IF NOT EXISTS heroes (
            id INTEGER PRIMARY KEY, campaign_id INTEGER NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
            nome TEXT NOT NULL, classe TEXT NOT NULL, ficha TEXT NOT NULL, token TEXT NOT NULL UNIQUE, criado INTEGER NOT NULL, acesso INTEGER NOT NULL)');
    }

    public static function tabelas(): array
    {
        static $t = null;
        return $t ??= require __DIR__ . '/mundo/tabelas.php';
    }

    public static function conferirSenha(array $in): void
    {
        if (!is_string($in['senha'] ?? null) || !hash_equals(self::SENHA, mb_strtolower(trim($in['senha'])))) throw new ApiError('Senha errada.', 403);
    }

    public static function criar(PDO $db, array $in): array
    {
        self::conferirSenha($in);
        return Db::tx($db, function () use ($db) {
            $db->prepare('DELETE FROM campaigns WHERE acesso < ?')->execute([time() - self::DIAS_SEM_USO * 86400]);
            do {
                $codigo = '';
                for ($i = 0; $i < 5; $i++) $codigo .= self::LETRAS[random_int(0, strlen(self::LETRAS) - 1)];
                $existe = $db->prepare('SELECT 1 FROM campaigns WHERE codigo = ?');
                $existe->execute([$codigo]);
            } while ($existe->fetchColumn());
            $db->prepare('INSERT INTO campaigns (codigo, criada, acesso) VALUES (?, ?, ?)')->execute([$codigo, time(), time()]);
            return ['codigo' => $codigo, 'herois' => []];
        });
    }

    private static function campanha(PDO $db, array $in): array
    {
        self::conferirSenha($in);
        $codigo = is_string($in['codigo'] ?? null) ? strtoupper(trim($in['codigo'])) : '';
        $q = $db->prepare('SELECT * FROM campaigns WHERE codigo = ?');
        $q->execute([$codigo]);
        return $q->fetch() ?: throw new ApiError('Não achei essa campanha. Confira o código.', 404);
    }

    /** Os heróis da campanha, para tocar num e jogar. */
    public static function herois(PDO $db, array $in): array
    {
        $c = self::campanha($db, $in);
        $q = $db->prepare('SELECT id, nome, classe, ficha FROM heroes WHERE campaign_id = ? ORDER BY id');
        $q->execute([$c['id']]);
        $herois = array_map(fn($h) => ['id' => (int) $h['id'], 'nome' => $h['nome'], 'classe' => $h['classe'], 'nivel' => json_decode($h['ficha'], true)['nivel'] ?? 1], $q->fetchAll());
        return ['codigo' => $c['codigo'], 'herois' => $herois];
    }

    public static function criarHeroi(PDO $db, array $in): array
    {
        $c = self::campanha($db, $in);
        $t = self::tabelas();
        $nome = is_string($in['nome'] ?? null) ? trim(preg_replace('/\s+/u', ' ', $in['nome'])) : '';
        if (mb_strlen($nome) < 1 || mb_strlen($nome) > 16) throw new ApiError('O nome tem de 1 a 16 letras.');
        $classe = $in['classe'] ?? null;
        if (!is_string($classe) || !isset($t['classes'][$classe])) throw new ApiError('Escolha uma das 4 classes.');
        $dist = $in['atributos'] ?? null;
        $h = $t['heroi'];
        $atributos = [];
        foreach (['for', 'vig', 'int', 'agi'] as $k) {
            $v = $dist[$k] ?? null;
            if (!is_int($v) || $v < 0) throw new ApiError('Distribuição de pontos inválida.');
            $atributos[$k] = $h['atributoInicial'] + $v + ($t['classes'][$classe]['principal'] === $k ? $h['bonusClasse'] : 0);
        }
        if (array_sum($dist) !== $h['pontosIniciais']) throw new ApiError("Distribua exatamente {$h['pontosIniciais']} pontos.");
        $ficha = [
            'atributos' => $atributos, 'nivel' => 1, 'xp' => 0, 'pontos' => 0, 'ouro' => 0, 'pocoes' => $h['pocoesIniciais'],
            'vida' => null, 'mana' => null, 'ala' => 1, 'pos' => null, 'santuario' => null,
            'acesos' => [], 'baus' => [], 'chaves' => [], 'abertas' => [], 'guardioes' => [], 'fragmentos' => [], 'saco' => null,
        ];
        return Db::tx($db, function () use ($db, $c, $nome, $classe, $ficha) {
            $n = $db->prepare('SELECT COUNT(*) FROM heroes WHERE campaign_id = ?');
            $n->execute([$c['id']]);
            if ($n->fetchColumn() >= self::MAX_HEROIS) throw new ApiError('A campanha já tem ' . self::MAX_HEROIS . ' heróis.', 409);
            $token = bin2hex(random_bytes(16));
            $db->prepare('INSERT INTO heroes (campaign_id, nome, classe, ficha, token, criado, acesso) VALUES (?, ?, ?, ?, ?, ?, ?)')
                ->execute([$c['id'], $nome, $classe, json_encode($ficha), $token, time(), time()]);
            $db->prepare('UPDATE campaigns SET acesso = ? WHERE id = ?')->execute([time(), $c['id']]);
            return ['token' => $token, 'heroi' => self::publico($db, (int) $db->lastInsertId())];
        });
    }

    /** Tocar no herói da lista: um token novo para este aparelho (o anterior deixa de valer). */
    public static function entrar(PDO $db, array $in): array
    {
        $c = self::campanha($db, $in);
        $id = $in['id'] ?? null;
        $q = $db->prepare('SELECT id FROM heroes WHERE id = ? AND campaign_id = ?');
        $q->execute([is_int($id) ? $id : -1, $c['id']]);
        if (!$q->fetchColumn()) throw new ApiError('Herói não encontrado.', 404);
        $token = bin2hex(random_bytes(16));
        $db->prepare('UPDATE heroes SET token = ?, acesso = ? WHERE id = ?')->execute([$token, time(), $id]);
        $db->prepare('UPDATE campaigns SET acesso = ? WHERE id = ?')->execute([time(), $c['id']]);
        return ['token' => $token, 'heroi' => self::publico($db, $id)];
    }

    private static function pelaChave(PDO $db, array $in): array
    {
        $q = $db->prepare('SELECT * FROM heroes WHERE token = ?');
        $q->execute([is_string($in['token'] ?? null) ? $in['token'] : '']);
        return $q->fetch() ?: throw new ApiError('Entre de novo na campanha.', 401);
    }

    public static function eu(PDO $db, array $in): array
    {
        $h = self::pelaChave($db, $in);
        $db->prepare('UPDATE heroes SET acesso = ? WHERE id = ?')->execute([time(), $h['id']]);
        $db->prepare('UPDATE campaigns SET acesso = ? WHERE id = ?')->execute([time(), $h['campaign_id']]);
        return ['heroi' => self::publico($db, (int) $h['id'])];
    }

    public static function salvar(PDO $db, array $in): array
    {
        $h = self::pelaChave($db, $in);
        $ficha = self::conferirFicha($in['ficha'] ?? null, json_decode($h['ficha'], true));
        $db->prepare('UPDATE heroes SET ficha = ?, acesso = ? WHERE id = ?')->execute([json_encode($ficha), time(), $h['id']]);
        return ['ok' => true];
    }

    private static function publico(PDO $db, int $id): array
    {
        $q = $db->prepare('SELECT h.id, h.nome, h.classe, h.ficha, c.codigo FROM heroes h JOIN campaigns c ON c.id = h.campaign_id WHERE h.id = ?');
        $q->execute([$id]);
        $h = $q->fetch();
        return ['id' => (int) $h['id'], 'nome' => $h['nome'], 'classe' => $h['classe'], 'campanha' => $h['codigo'], 'ficha' => json_decode($h['ficha'], true)];
    }

    /**
     * Limites simples contra ficha adulterada (plano §9: é jogo de família, sem anticheat de verdade).
     * Devolve a ficha só com as chaves conhecidas.
     */
    public static function conferirFicha(mixed $f, array $antiga): array
    {
        $erro = fn(string $o) => new ApiError("Ficha inválida: $o.");
        if (!is_array($f)) throw $erro('formato');
        $t = self::tabelas()['heroi'];
        $int = fn($v, $min, $max) => is_int($v) && $v >= $min && $v <= $max;
        $num = fn($v) => is_int($v) || is_float($v);
        if (!$int($f['nivel'] ?? null, 1, $t['nivelMaximo'])) throw $erro('nível');
        if (($f['nivel'] - $antiga['nivel']) > 3) throw $erro('nível subiu rápido demais');
        foreach (['xp' => 10_000_000, 'ouro' => 10_000_000, 'pontos' => 100, 'pocoes' => 99] as $k => $max) if (!$int($f[$k] ?? null, 0, $max)) throw $erro($k);
        $at = $f['atributos'] ?? null;
        if (!is_array($at)) throw $erro('atributos');
        $soma = 0;
        foreach (['for', 'vig', 'int', 'agi'] as $k) {
            if (!$int($at[$k] ?? null, $antiga['atributos'][$k], 99)) throw $erro("atributo $k");
            $soma += $at[$k];
        }
        $teto = array_sum($antiga['atributos']) + $antiga['pontos'] + ($f['nivel'] - $antiga['nivel']) * $t['pontosPorNivel'];
        if ($soma + $f['pontos'] > $teto) throw $erro('pontos demais');
        foreach (['vida', 'mana'] as $k) if (!($f[$k] === null || ($num($f[$k] ?? null) && $f[$k] >= 0 && $f[$k] <= 10_000))) throw $erro($k);
        if (!$int($f['ala'] ?? null, 0, 9)) throw $erro('ala');
        $ponto = fn($p) => $p === null || (is_array($p) && $num($p['x'] ?? null) && $num($p['z'] ?? null) && abs($p['x']) < 200 && abs($p['z']) < 200);
        if (!$ponto($f['pos'] ?? null) || !$ponto($f['santuario'] ?? null)) throw $erro('posição');
        foreach (['acesos', 'baus', 'chaves', 'abertas', 'guardioes', 'fragmentos'] as $k) {
            $l = $f[$k] ?? null;
            if (!is_array($l) || !array_is_list($l) || count($l) > 200) throw $erro($k);
            foreach ($l as $v) if (!(is_string($v) && strlen($v) <= 40) && !$int($v, 0, 99)) throw $erro($k);
        }
        $saco = $f['saco'] ?? null;
        if ($saco !== null && !($ponto($saco) && $int($saco['ala'] ?? null, 0, 9) && $int($saco['ouro'] ?? null, 0, 10_000_000) && $int($saco['pocoes'] ?? null, 0, 99))) throw $erro('saco');
        $limpa = fn($p) => $p === null ? null : array_intersect_key($p, ['x' => 1, 'z' => 1, 'a' => 1, 'ala' => 1, 'ouro' => 1, 'pocoes' => 1]);
        return [
            'atributos' => array_intersect_key($at, $antiga['atributos']), 'nivel' => $f['nivel'], 'xp' => $f['xp'], 'pontos' => $f['pontos'],
            'ouro' => $f['ouro'], 'pocoes' => $f['pocoes'], 'vida' => $f['vida'], 'mana' => $f['mana'], 'ala' => $f['ala'],
            'pos' => $limpa($f['pos']), 'santuario' => $limpa($f['santuario']), 'acesos' => $f['acesos'], 'baus' => $f['baus'],
            'chaves' => $f['chaves'], 'abertas' => $f['abertas'], 'guardioes' => $f['guardioes'], 'fragmentos' => $f['fragmentos'], 'saco' => $limpa($saco),
        ];
    }
}
