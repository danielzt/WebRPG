<?php
/**
 * Campanhas e heróis (plano §11.1 e docs/plano-acesso-e-sons.md). Entrar na campanha já é jogar: não há "começar partida".
 * A senha geral protege das crianças. A campanha aberta aparece no lobby enquanto alguém joga; a fechada só abre pela chave.
 * O dono do herói é quem tem o token dele (o navegador que o criou): o token só é dado ao criar.
 * O herói guarda a ficha (nível, XP, ouro, saco…) em JSON; o cliente manda a ficha e o servidor confere os limites.
 */
final class Campanhas
{
    const SENHA = 'zana';
    const LETRAS = 'BCDFGHJKLMNPQRSTVWXZ'; // sem vogais (nada de palavrão sem querer) e sem letras que se confundem
    const MAX_HEROIS = 4;
    const DIAS_SEM_USO = 90;
    const JOGANDO_HA = 120; // s: campanha com alguém que consultou o mundo há menos que isso aparece em "Jogando agora"

    public static function criarTabelas(PDO $db): void
    {
        $db->exec('CREATE TABLE IF NOT EXISTS campaigns (
            id INTEGER PRIMARY KEY, codigo TEXT NOT NULL UNIQUE, criada INTEGER NOT NULL, acesso INTEGER NOT NULL, state TEXT NOT NULL DEFAULT \'{}\')');
        $db->exec('CREATE TABLE IF NOT EXISTS heroes (
            id INTEGER PRIMARY KEY, campaign_id INTEGER NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
            nome TEXT NOT NULL, classe TEXT NOT NULL, ficha TEXT NOT NULL, token TEXT NOT NULL UNIQUE, criado INTEGER NOT NULL, acesso INTEGER NOT NULL)');
        // chave da campanha fechada (vazia = aberta); bancos de antes dela ganham a coluna aqui
        $colunas = array_column($db->query('PRAGMA table_info(campaigns)')->fetchAll(), 'name');
        if (!in_array('chave', $colunas, true)) $db->exec('ALTER TABLE campaigns ADD COLUMN chave TEXT');
        $db->exec('CREATE UNIQUE INDEX IF NOT EXISTS campaigns_chave ON campaigns (chave) WHERE chave IS NOT NULL');
        Mundo::criarTabelas($db);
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

    /** Letras sem vogais e sem repetir no banco: o código (5, interno) e a chave da fechada (6). */
    private static function sortear(PDO $db, string $coluna, int $tamanho): string
    {
        do {
            $v = '';
            for ($i = 0; $i < $tamanho; $i++) $v .= self::LETRAS[random_int(0, strlen(self::LETRAS) - 1)];
            $existe = $db->prepare("SELECT 1 FROM campaigns WHERE $coluna = ?");
            $existe->execute([$v]);
        } while ($existe->fetchColumn());
        return $v;
    }

    /** Nova campanha: aberta (aparece no lobby) ou fechada (só pela chave). */
    public static function criar(PDO $db, array $in): array
    {
        self::conferirSenha($in);
        $aberta = ($in['aberta'] ?? true) !== false;
        return Db::tx($db, function () use ($db, $aberta) {
            $db->prepare('DELETE FROM campaigns WHERE acesso < ?')->execute([time() - self::DIAS_SEM_USO * 86400]);
            $codigo = self::sortear($db, 'codigo', 5);
            $chave = $aberta ? null : self::sortear($db, 'chave', 6);
            $db->prepare('INSERT INTO campaigns (codigo, chave, criada, acesso) VALUES (?, ?, ?, ?)')->execute([$codigo, $chave, time(), time()]);
            return ['codigo' => $codigo, 'chave' => $chave, 'herois' => []];
        });
    }

    /** A campanha pela chave (fechada) ou pelo código (só a aberta). Erro igual nos dois casos: não diz se a fechada existe. */
    private static function campanha(PDO $db, array $in): array
    {
        self::conferirSenha($in);
        $texto = fn($k) => is_string($in[$k] ?? null) ? strtoupper(trim($in[$k])) : '';
        if ($texto('chave') !== '') {
            $q = $db->prepare('SELECT * FROM campaigns WHERE chave = ?');
            $q->execute([$texto('chave')]);
        } else {
            $q = $db->prepare('SELECT * FROM campaigns WHERE codigo = ? AND chave IS NULL');
            $q->execute([$texto('codigo')]);
        }
        return $q->fetch() ?: throw new ApiError('Não achei essa campanha. Confira a chave.', 404);
    }

    /** Os heróis da campanha (sem tokens): o navegador sabe quais são dele. */
    public static function herois(PDO $db, array $in): array
    {
        $c = self::campanha($db, $in);
        $q = $db->prepare('SELECT id, nome, classe, ficha FROM heroes WHERE campaign_id = ? ORDER BY id');
        $q->execute([$c['id']]);
        $herois = array_map(fn($h) => ['id' => (int) $h['id'], 'nome' => $h['nome'], 'classe' => $h['classe'], 'nivel' => json_decode($h['ficha'], true)['nivel'] ?? 1], $q->fetchAll());
        return ['codigo' => $c['codigo'], 'chave' => $c['chave'], 'herois' => $herois];
    }

    /** "Jogando agora": as campanhas abertas com alguém no jogo há pouco, e quem está jogando. */
    public static function lobby(PDO $db, array $in): array
    {
        self::conferirSenha($in);
        $q = $db->prepare('SELECT codigo, state FROM campaigns WHERE chave IS NULL AND acesso > ? ORDER BY acesso DESC LIMIT 30');
        $q->execute([time() - self::JOGANDO_HA]);
        $lista = [];
        foreach ($q->fetchAll() as $c) {
            $pos = json_decode($c['state'], true)['pos'] ?? [];
            $jogando = array_values(array_map(fn($p) => ['nome' => $p['nome'] ?? '?', 'classe' => $p['classe'] ?? '', 'nivel' => $p['nivel'] ?? 1, 'ala' => $p['ala']],
                array_filter($pos, fn($p) => ($p['t'] ?? 0) > time() - self::JOGANDO_HA)));
            if ($jogando) $lista[] = ['codigo' => $c['codigo'], 'herois' => $jogando];
        }
        return ['campanhas' => $lista];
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
            'vida' => null, 'mana' => null, 'ala' => 0, 'pos' => null, 'santuario' => null, // começa na Vila
            'baus' => [], 'chaves' => [], 'fragmentos' => [], 'saco' => null, // portas, santuários e Guardiões são do grupo (Mundo)
            'mochila' => [], 'arma' => null, 'armadura' => null, 'pedidos' => [],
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

    public static function pelaChave(PDO $db, array $in): array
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
        $q = $db->prepare('SELECT h.id, h.nome, h.classe, h.ficha, c.codigo, c.chave FROM heroes h JOIN campaigns c ON c.id = h.campaign_id WHERE h.id = ?');
        $q->execute([$id]);
        $h = $q->fetch();
        return ['id' => (int) $h['id'], 'nome' => $h['nome'], 'classe' => $h['classe'], 'campanha' => $h['codigo'], 'chave' => $h['chave'], 'ficha' => json_decode($h['ficha'], true)];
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
        foreach (['baus', 'chaves', 'fragmentos'] as $k) {
            $l = $f[$k] ?? null;
            if (!is_array($l) || !array_is_list($l) || count($l) > 200) throw $erro($k);
            foreach ($l as $v) if (!(is_string($v) && strlen($v) <= 40) && !$int($v, 0, 99)) throw $erro($k);
        }
        $saco = $f['saco'] ?? null;
        if ($saco !== null && !($ponto($saco) && $int($saco['ala'] ?? null, 0, 9) && $int($saco['ouro'] ?? null, 0, 10_000_000) && $int($saco['pocoes'] ?? null, 0, 99))) throw $erro('saco');
        $limpa = fn($p) => $p === null ? null : array_intersect_key($p, ['x' => 1, 'z' => 1, 'a' => 1, 'ala' => 1, 'ouro' => 1, 'pocoes' => 1]);
        // itens (marco 7): fichas antigas não têm, e entram vazias
        $tabelas = self::tabelas();
        $item = fn($i) => self::conferirItem($i, $tabelas) ?? throw $erro('item');
        $mochila = $f['mochila'] ?? [];
        if (!is_array($mochila) || !array_is_list($mochila) || count($mochila) > $tabelas['itens']['mochila']) throw $erro('mochila');
        $pedidos = $f['pedidos'] ?? [];
        $ids = array_column($tabelas['pedidos'], 'id');
        if (!is_array($pedidos) || !array_is_list($pedidos) || count($pedidos) > 3) throw $erro('pedidos');
        foreach ($pedidos as $p) if (!is_array($p) || !in_array($p['id'] ?? null, $ids, true) || !$int($p['feito'] ?? null, 0, 1000)) throw $erro('pedidos');
        // o ouro de cada herói fica na campanha (Mundo), porque os outros também põem ouro nele: a ficha guarda sempre 0
        return [
            'atributos' => array_intersect_key($at, $antiga['atributos']), 'nivel' => $f['nivel'], 'xp' => $f['xp'], 'pontos' => $f['pontos'],
            'ouro' => 0, 'pocoes' => $f['pocoes'], 'vida' => $f['vida'], 'mana' => $f['mana'], 'ala' => $f['ala'],
            'pos' => $limpa($f['pos']), 'santuario' => $limpa($f['santuario']), 'baus' => $f['baus'],
            'chaves' => $f['chaves'], 'fragmentos' => $f['fragmentos'], 'saco' => $limpa($saco),
            'mochila' => array_map($item, $mochila), 'arma' => ($f['arma'] ?? null) === null ? null : $item($f['arma']),
            'armadura' => ($f['armadura'] ?? null) === null ? null : $item($f['armadura']),
            'pedidos' => array_map(fn($p) => ['id' => $p['id'], 'feito' => $p['feito']], $pedidos),
        ];
    }

    /** Um item da mochila (as mesmas regras de itemValido em public/js/itens.js). null: inválido. */
    public static function conferirItem(mixed $i, array $t): ?array
    {
        if (!is_array($i) || !is_string($i['id'] ?? null) || strlen($i['id']) > 12) return null;
        $tipoOk = ($i['t'] ?? null) === 'arma' ? isset($t['itens']['armas'][$i['b'] ?? '']) : (($i['t'] ?? null) === 'armadura' && isset($t['itens']['armaduras'][$i['b'] ?? '']));
        $int = fn($v, $min, $max) => is_int($v) && $v >= $min && $v <= $max;
        if (!$tipoOk || !isset($t['itens']['raridades'][$i['r'] ?? '']) || !$int($i['n'] ?? null, 1, $t['heroi']['nivelMaximo']) || !$int($i['m'] ?? null, 0, $t['itens']['melhorarMax'])) return null;
        return ['id' => $i['id'], 't' => $i['t'], 'b' => $i['b'], 'r' => $i['r'], 'n' => $i['n'], 'm' => $i['m']];
    }
}
