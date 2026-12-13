<?php
/**
 * Campanhas e heróis (plano §11.1 e docs/plano-acesso-e-sons.md). Entrar na campanha já é jogar: não há "começar partida".
 * A senha geral protege das crianças. A campanha aberta aparece no lobby enquanto alguém joga; a fechada só abre pela chave.
 * O herói é do jogador (o navegador guarda o token do jogador; o código de 6 letras leva os heróis a outro aparelho).
 * O herói está em um mundo (campanha) por vez: a ficha guarda o que é dele (nível, itens…) e a parte do mundo atual
 * (DO_MUNDO); ao trocar de mundo, essa parte fica em heroi_mundo e o ouro vai junto (plano §11.1).
 */
final class Campanhas
{
    const SENHA = 'zana';
    const LETRAS = 'BCDFGHJKLMNPQRSTVWXZ'; // sem vogais (nada de palavrão sem querer) e sem letras que se confundem
    const MAX_HEROIS = 8;
    const DIAS_SEM_USO = 90;
    const DO_MUNDO = ['ala' => 0, 'pos' => null, 'santuario' => null, 'baus' => [], 'chaves' => [], 'fragmentos' => [], 'saco' => null]; // num mundo novo: na Vila
    const JOGANDO_HA = 120; // s: campanha com alguém que consultou o mundo há menos que isso aparece em "Jogando agora"

    public static function criarTabelas(PDO $db): void
    {
        $db->exec('CREATE TABLE IF NOT EXISTS campaigns (
            id INTEGER PRIMARY KEY, codigo TEXT NOT NULL UNIQUE, criada INTEGER NOT NULL, acesso INTEGER NOT NULL, state TEXT NOT NULL DEFAULT \'{}\')');
        $db->exec('CREATE TABLE IF NOT EXISTS jogadores (
            id INTEGER PRIMARY KEY, token TEXT NOT NULL UNIQUE, codigo TEXT NOT NULL UNIQUE, criado INTEGER NOT NULL, acesso INTEGER NOT NULL)');
        $herois = fn($nome) => "CREATE TABLE $nome (
            id INTEGER PRIMARY KEY, campaign_id INTEGER REFERENCES campaigns(id) ON DELETE SET NULL, jogador_id INTEGER REFERENCES jogadores(id) ON DELETE SET NULL,
            nome TEXT NOT NULL, classe TEXT NOT NULL, ficha TEXT NOT NULL, token TEXT NOT NULL UNIQUE, criado INTEGER NOT NULL, acesso INTEGER NOT NULL)";
        if (!$db->query("SELECT 1 FROM sqlite_master WHERE name = 'heroes'")->fetchColumn()) $db->exec($herois('heroes'));
        // heróis de antes do jogador (presos à campanha, que os apagava junto): refaz a tabela uma vez, sem dono até um navegador os adotar
        if (!in_array('jogador_id', array_column($db->query('PRAGMA table_info(heroes)')->fetchAll(), 'name'), true)) {
            $db->exec('PRAGMA foreign_keys=OFF'); // não muda dentro da transação
            try {
                Db::tx($db, function () use ($db, $herois) {
                    if (in_array('jogador_id', array_column($db->query('PRAGMA table_info(heroes)')->fetchAll(), 'name'), true)) return; // outra requisição já fez
                    $db->exec($herois('heroes_novo'));
                    $db->exec('INSERT INTO heroes_novo (id, campaign_id, nome, classe, ficha, token, criado, acesso) SELECT id, campaign_id, nome, classe, ficha, token, criado, acesso FROM heroes');
                    $db->exec('DROP TABLE heroes');
                    $db->exec('ALTER TABLE heroes_novo RENAME TO heroes');
                });
            } finally { $db->exec('PRAGMA foreign_keys=ON'); }
        }
        // a parte da ficha de cada mundo onde o herói já jogou, menos o atual (que está na ficha)
        $db->exec('CREATE TABLE IF NOT EXISTS heroi_mundo (
            hero_id INTEGER NOT NULL REFERENCES heroes(id) ON DELETE CASCADE, campaign_id INTEGER NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
            ficha TEXT NOT NULL, PRIMARY KEY (hero_id, campaign_id))');
        // chave da campanha fechada (vazia = aberta); bancos de antes dela ganham a coluna aqui
        $colunas = array_column($db->query('PRAGMA table_info(campaigns)')->fetchAll(), 'name');
        if (!in_array('chave', $colunas, true)) $db->exec('ALTER TABLE campaigns ADD COLUMN chave TEXT');
        // a página que está jogando com o herói (um lugar de cada vez)
        if (!in_array('sessao', array_column($db->query('PRAGMA table_info(heroes)')->fetchAll(), 'name'), true)) $db->exec('ALTER TABLE heroes ADD COLUMN sessao TEXT');
        $db->exec('CREATE UNIQUE INDEX IF NOT EXISTS campaigns_chave ON campaigns (chave) WHERE chave IS NOT NULL');
        Mundo::criarTabelas($db);
    }

    public static function tabelas(): array
    {
        static $t = null;
        return $t ??= require __DIR__ . '/mundo/tabelas.php';
    }

    /** Onde mora cada monstro e cada Guardião, lido das alas prontas (o Livro dos Monstros). */
    public static function moradas(): array
    {
        static $m = null;
        if ($m !== null) return $m;
        $m = ['alas' => [], 'monstros' => [], 'guardioes' => []];
        foreach (self::tabelas()['alasProntas'] as $n) {
            if ($n === 0) continue;
            $a = Ala::numero($n);
            $m['alas'][$n] = ['nome' => $a->info['nome'], 'nivel' => (int) ($a->info['nivel'] ?? 1)];
            foreach ($a->objetos as $o) {
                if ($o['tipo'] === 'monstro' && !in_array($n, $m['monstros'][$o['nome']] ?? [], true)) $m['monstros'][$o['nome']][] = $n;
                if ($o['tipo'] === 'guardiao') $m['guardioes'][$o['nome']] = $n;
            }
        }
        return $m;
    }

    /**
     * A ficha de um Guardião: os das tabelas e as Sombras das Catacumbas ('sombrio-<andar>') e do Desafio da Semana
     * ('desafio-<semana>'), feitas de um chefe do Ato 2 (tabelas['sombrio']). A mesma conta de defGuardiao em combate.js. null: não existe.
     */
    public static function guardiao(string $nome): ?array
    {
        $t = self::tabelas();
        if (isset($t['guardioes'][$nome])) return $t['guardioes'][$nome];
        if (!preg_match('/^(sombrio|desafio)-(\d{1,6})$/', $nome, $m)) return null;
        $s = $t['sombrio']; $n = (int) $m[2]; $desafio = $m[1] === 'desafio';
        $vez = $desafio ? $s['desafio']['vez'] : max(1, intdiv($n, $s['cada']));
        $roteiro = $s['bases'][($desafio ? $n : $vez - 1) % count($s['bases'])];
        $b = $t['guardioes'][$roteiro];
        $k = fn(array $p) => $p[0] + $p[1] * $vez;
        $de = ($b['artigo'] ?? 'o') === 'a' ? 'da' : (($b['artigo'] ?? 'o') === '' ? 'de' : 'do');
        return ['nome' => "Sombra $de {$b['nome']}", 'artigo' => 'a', 'roteiro' => $roteiro, 'sombrio' => true, 'desafio' => $desafio,
            'nivel' => $desafio ? $s['desafio']['nivel'] : 15 + $n + $s['nivel'],
            'vida' => (int) round($b['vida'] * $k($s['vida'])), 'dano' => round($b['dano'] * $k($s['dano']), 1),
            'xp' => (int) round($b['xp'] * $k($s['xp'])), 'ouro' => (int) round($b['ouro'] * $k($s['ouro'])), 'chave' => 'sombrio']
            + array_diff_key($b, ['final' => 1, 'fimAto2' => 1, 'fragmento' => 1, 'chave' => 1]);
    }

    public static function conferirSenha(array $in): void
    {
        if (!is_string($in['senha'] ?? null) || !hash_equals(self::SENHA, mb_strtolower(trim($in['senha'])))) throw new ApiError('Senha errada.', 403);
    }

    /** Letras sem vogais e sem repetir no banco: o código (5, interno) e a chave da fechada (6). */
    private static function sortear(PDO $db, string $coluna, int $tamanho, string $tabela = 'campaigns'): string
    {
        do {
            $v = '';
            for ($i = 0; $i < $tamanho; $i++) $v .= self::LETRAS[random_int(0, strlen(self::LETRAS) - 1)];
            $existe = $db->prepare("SELECT 1 FROM $tabela WHERE $coluna = ?");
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
            $db->prepare('DELETE FROM heroes WHERE jogador_id IS NULL AND acesso < ?')->execute([time() - self::DIAS_SEM_USO * 86400]); // sem dono: nenhum navegador o adotou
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

    /** Os heróis que estão ou já estiveram na campanha (sem tokens): o navegador sabe quais são dele. */
    public static function herois(PDO $db, array $in): array
    {
        $c = self::campanha($db, $in);
        $q = $db->prepare('SELECT id, nome, classe, ficha FROM heroes WHERE campaign_id = ? OR id IN (SELECT hero_id FROM heroi_mundo WHERE campaign_id = ?) ORDER BY id');
        $q->execute([$c['id'], $c['id']]);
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

    /** O jogador novo deste navegador, que adota os heróis sem dono cujos tokens o navegador guardava (antes do jogador). */
    public static function jogador(PDO $db, array $in): array
    {
        self::conferirSenha($in);
        $tokens = $in['herois'] ?? [];
        if (!is_array($tokens) || count($tokens) > 100) throw new ApiError('Pedido inválido.');
        return Db::tx($db, function () use ($db, $tokens) {
            $token = bin2hex(random_bytes(16));
            $codigo = self::sortear($db, 'codigo', 6, 'jogadores');
            $db->prepare('INSERT INTO jogadores (token, codigo, criado, acesso) VALUES (?, ?, ?, ?)')->execute([$token, $codigo, time(), time()]);
            $id = (int) $db->lastInsertId();
            $adota = $db->prepare('UPDATE heroes SET jogador_id = ? WHERE token = ? AND jogador_id IS NULL');
            foreach ($tokens as $t) if (is_string($t)) $adota->execute([$id, $t]);
            return ['jogador' => $token, 'codigo' => $codigo];
        });
    }

    private static function pelaConta(PDO $db, array $in): array
    {
        $q = $db->prepare('SELECT * FROM jogadores WHERE token = ?');
        $q->execute([is_string($in['jogador'] ?? null) ? $in['jogador'] : '']);
        return $q->fetch() ?: throw new ApiError('Não achei seus heróis. Recarregue a página.', 401);
    }

    /** Meus heróis, do usado por último ao mais antigo, com o token de cada um e os mundos onde já jogou (o atual primeiro). */
    public static function meus(PDO $db, array $in): array
    {
        $j = self::pelaConta($db, $in);
        $db->prepare('UPDATE jogadores SET acesso = ? WHERE id = ?')->execute([time(), $j['id']]);
        $q = $db->prepare('SELECT h.id, h.nome, h.classe, h.ficha, h.token, c.codigo, c.chave FROM heroes h LEFT JOIN campaigns c ON c.id = h.campaign_id WHERE h.jogador_id = ? ORDER BY h.acesso DESC, h.id DESC');
        $q->execute([$j['id']]);
        $outros = $db->prepare('SELECT c.codigo, c.chave, m.ficha FROM heroi_mundo m JOIN campaigns c ON c.id = m.campaign_id WHERE m.hero_id = ? ORDER BY c.acesso DESC');
        $herois = [];
        foreach ($q->fetchAll() as $h) {
            $f = json_decode($h['ficha'], true);
            $outros->execute([$h['id']]);
            $mundos = array_map(fn($m) => ['codigo' => $m['codigo'], 'chave' => $m['chave'], 'ala' => json_decode($m['ficha'], true)['ala'] ?? 0, 'atual' => false], $outros->fetchAll());
            if ($h['codigo'] !== null) array_unshift($mundos, ['codigo' => $h['codigo'], 'chave' => $h['chave'], 'ala' => $f['ala'] ?? 0, 'atual' => true]);
            $herois[] = ['id' => (int) $h['id'], 'nome' => $h['nome'], 'classe' => $h['classe'], 'nivel' => $f['nivel'] ?? 1, 'token' => $h['token'], 'mundos' => $mundos];
        }
        return ['codigo' => $j['codigo'], 'herois' => $herois];
    }

    /** O código de outro aparelho: os heróis deste jogador passam para aquele, e este navegador passa a ser aquele jogador. */
    public static function juntar(PDO $db, array $in): array
    {
        self::conferirSenha($in);
        $j = self::pelaConta($db, $in);
        $q = $db->prepare('SELECT * FROM jogadores WHERE codigo = ?');
        $q->execute([is_string($in['codigo'] ?? null) ? strtoupper(trim($in['codigo'])) : '']);
        $outro = $q->fetch() ?: throw new ApiError('Não achei esse código. Confira no outro aparelho.', 404);
        if ($outro['id'] !== $j['id']) Db::tx($db, function () use ($db, $j, $outro) {
            $db->prepare('UPDATE heroes SET jogador_id = ? WHERE jogador_id = ?')->execute([$outro['id'], $j['id']]);
            $db->prepare('DELETE FROM jogadores WHERE id = ?')->execute([$j['id']]);
        });
        return ['jogador' => $outro['token'], 'codigo' => $outro['codigo']];
    }

    /**
     * Leva o herói para a campanha: guarda a parte do mundo de onde ele estava, traz a desta (ou começa na Vila)
     * e leva o ouro junto. Até MAX_HEROIS por campanha, contando quem já jogou nela.
     */
    public static function entrar(PDO $db, array $in): array
    {
        $j = self::pelaConta($db, $in);
        $c = self::campanha($db, $in);
        return Db::tx($db, function () use ($db, $in, $j, $c) {
            $q = $db->prepare('SELECT * FROM heroes WHERE id = ? AND jogador_id = ?');
            $q->execute([is_int($in['heroi'] ?? null) ? $in['heroi'] : 0, $j['id']]);
            $h = $q->fetch() ?: throw new ApiError('Esse herói não é seu.', 403);
            $cid = (int) $c['id'];
            if ((int) $h['campaign_id'] === $cid) return ['ok' => true];
            $q = $db->prepare('SELECT ficha FROM heroi_mundo WHERE hero_id = ? AND campaign_id = ?');
            $q->execute([$h['id'], $cid]);
            $voltando = $q->fetchColumn();
            $n = $db->prepare('SELECT COUNT(*) FROM heroes WHERE campaign_id = ? OR id IN (SELECT hero_id FROM heroi_mundo WHERE campaign_id = ?)');
            $n->execute([$cid, $cid]);
            if ($voltando === false && $n->fetchColumn() >= self::MAX_HEROIS) throw new ApiError('A campanha já tem ' . self::MAX_HEROIS . ' heróis.', 409);

            $ficha = json_decode($h['ficha'], true);
            $ouro = 0;
            if ($h['campaign_id'] !== null) {
                $db->prepare('INSERT OR REPLACE INTO heroi_mundo (hero_id, campaign_id, ficha) VALUES (?, ?, ?)')
                    ->execute([$h['id'], $h['campaign_id'], json_encode(array_intersect_key($ficha + self::DO_MUNDO, self::DO_MUNDO))]);
                $ouro = self::mexerNoOuro($db, (int) $h['campaign_id'], (string) $h['id'], null);
            }
            $db->prepare('DELETE FROM heroi_mundo WHERE hero_id = ? AND campaign_id = ?')->execute([$h['id'], $cid]);
            self::mexerNoOuro($db, $cid, (string) $h['id'], $ouro);
            $ficha = array_merge($ficha, $voltando === false ? self::DO_MUNDO : array_intersect_key(json_decode($voltando, true) + self::DO_MUNDO, self::DO_MUNDO));
            $db->prepare('UPDATE heroes SET campaign_id = ?, ficha = ?, acesso = ? WHERE id = ?')->execute([$cid, json_encode($ficha), time(), $h['id']]);
            $db->prepare('UPDATE campaigns SET acesso = ? WHERE id = ?')->execute([time(), $cid]);
            return ['ok' => true];
        });
    }

    /** O ouro do herói fica no estado da campanha (Mundo): null tira (sai do mundo, e some de "jogando agora"); um número soma. */
    public static function mexerNoOuro(PDO $db, int $campanha, string $id, ?int $somar): int
    {
        $q = $db->prepare('SELECT state FROM campaigns WHERE id = ?');
        $q->execute([$campanha]);
        $s = json_decode($q->fetchColumn() ?: '{}', true) ?: [];
        $ouro = (int) ($s['ouro'][$id] ?? 0);
        if ($somar === null) { unset($s['ouro'][$id], $s['pos'][$id]); }
        else $s['ouro'][$id] = $ouro + $somar;
        $db->prepare('UPDATE campaigns SET state = ? WHERE id = ?')->execute([json_encode($s), $campanha]);
        return $ouro;
    }

    public static function conferirNome(array $in): string
    {
        $nome = is_string($in['nome'] ?? null) ? trim(preg_replace('/\s+/u', ' ', $in['nome'])) : '';
        if (mb_strlen($nome) < 1 || mb_strlen($nome) > 16) throw new ApiError('O nome tem de 1 a 16 letras.');
        return $nome;
    }

    /** Troca o nome de um herói do jogador. */
    public static function renomear(PDO $db, array $in): array
    {
        self::conferirSenha($in);
        $j = self::pelaConta($db, $in);
        $nome = self::conferirNome($in);
        $q = $db->prepare('UPDATE heroes SET nome = ? WHERE id = ? AND jogador_id = ?');
        $q->execute([$nome, is_int($in['heroi'] ?? null) ? $in['heroi'] : 0, $j['id']]);
        if ($q->rowCount() !== 1) throw new ApiError('Esse herói não é seu.', 403);
        return ['nome' => $nome];
    }

    /** Herói novo, do jogador e ainda sem mundo: o primeiro mundo onde entrar começa na Vila. */
    public static function criarHeroi(PDO $db, array $in): array
    {
        self::conferirSenha($in);
        $j = self::pelaConta($db, $in);
        $t = self::tabelas();
        $nome = self::conferirNome($in);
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
            'vida' => null, 'mana' => null, 'mochila' => [], 'arma' => null, 'armadura' => null,
        ] + self::DO_MUNDO; // portas, santuários, Guardiões e o mural são do grupo (Mundo)
        return Db::tx($db, function () use ($db, $j, $nome, $classe, $ficha) {
            $token = bin2hex(random_bytes(16));
            $db->prepare('INSERT INTO heroes (jogador_id, nome, classe, ficha, token, criado, acesso) VALUES (?, ?, ?, ?, ?, ?, ?)')
                ->execute([$j['id'], $nome, $classe, json_encode($ficha), $token, time(), time()]);
            return ['token' => $token, 'heroi' => self::publico($db, (int) $db->lastInsertId())];
        });
    }

    public static function pelaChave(PDO $db, array $in): array
    {
        $q = $db->prepare('SELECT * FROM heroes WHERE token = ?');
        $q->execute([is_string($in['token'] ?? null) ? $in['token'] : '']);
        $h = $q->fetch() ?: throw new ApiError('Entre de novo na campanha.', 401);
        if (isset($in['sessao'], $h['sessao']) && $in['sessao'] !== $h['sessao']) throw new ApiError('Este herói entrou em outro lugar.', 401);
        return $h;
    }

    /** Entrar no jogo: quem chega por último fica com o herói, e a página de antes passa a receber 401. */
    public static function eu(PDO $db, array $in): array
    {
        $sessao = is_string($in['sessao'] ?? null) ? substr($in['sessao'], 0, 40) : null;
        unset($in['sessao']);
        $h = self::pelaChave($db, $in);
        if ($sessao !== null) $db->prepare('UPDATE heroes SET sessao = ? WHERE id = ?')->execute([$sessao, $h['id']]);
        $db->prepare('UPDATE heroes SET acesso = ? WHERE id = ?')->execute([time(), $h['id']]);
        $db->prepare('UPDATE campaigns SET acesso = ? WHERE id = ?')->execute([time(), $h['campaign_id']]);
        // recarregou na arena que já acabou (ou caído nela): volta para a Vila
        $q = $db->prepare('SELECT state FROM campaigns WHERE id = ?');
        $q->execute([$h['campaign_id']]);
        if ($ficha = Arena::voltar(json_decode($h['ficha'], true), json_decode($q->fetchColumn() ?: '{}', true) ?: []))
            $db->prepare('UPDATE heroes SET ficha = ? WHERE id = ?')->execute([json_encode($ficha), $h['id']]);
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
        $q = $db->prepare('SELECT h.id, h.nome, h.classe, h.ficha, c.codigo, c.chave FROM heroes h LEFT JOIN campaigns c ON c.id = h.campaign_id WHERE h.id = ?');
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
        if (!$int($f['ala'] ?? null, 0, Ala::MAX_ALA)) throw $erro('ala');
        $ponto = fn($p) => $p === null || (is_array($p) && $num($p['x'] ?? null) && $num($p['z'] ?? null) && abs($p['x']) < 200 && abs($p['z']) < 200);
        if (!$ponto($f['pos'] ?? null) || !$ponto($f['santuario'] ?? null)) throw $erro('posição');
        foreach (['baus', 'chaves', 'fragmentos'] as $k) {
            $l = $f[$k] ?? null;
            if (!is_array($l) || !array_is_list($l) || count($l) > 200) throw $erro($k);
            foreach ($l as $v) if (!(is_string($v) && strlen($v) <= 40) && !$int($v, 0, 99)) throw $erro($k);
        }
        $saco = $f['saco'] ?? null;
        if ($saco !== null && !($ponto($saco) && $int($saco['ala'] ?? null, 0, Ala::MAX_ALA) && $int($saco['ouro'] ?? null, 0, 10_000_000) && $int($saco['pocoes'] ?? null, 0, 99))) throw $erro('saco');
        if ($saco !== null) foreach (['arma', 'armadura'] as $k) if (($saco[$k] ?? null) !== null && !self::conferirItem($saco[$k], self::tabelas())) throw $erro('saco');
        $limpa = fn($p) => $p === null ? null : array_intersect_key($p, ['x' => 1, 'z' => 1, 'a' => 1, 'ala' => 1, 'ouro' => 1, 'pocoes' => 1]);
        // itens (marco 7): fichas antigas não têm, e entram vazias
        $tabelas = self::tabelas();
        $item = fn($i) => self::conferirItem($i, $tabelas) ?? throw $erro('item');
        $mochila = $f['mochila'] ?? [];
        if (!is_array($mochila) || !array_is_list($mochila) || count($mochila) > $tabelas['itens']['mochila']) throw $erro('mochila');
        // pets (marco 14): os comprados e o que acompanha agora; fichas antigas não têm
        $pets = $f['pets'] ?? [];
        // pet comprado é para sempre: uma ficha atrasada não apaga os que o herói já tinha
        if (is_array($pets)) $pets = [...array_filter($antiga['pets'] ?? [], fn($p) => is_string($p) && isset($tabelas['pets'][$p])), ...$pets];
        if (!is_array($pets) || !array_is_list($pets) || array_filter($pets, fn($p) => !is_string($p) || !isset($tabelas['pets'][$p]))) throw $erro('pets');
        $pet = $f['pet'] ?? null;
        if ($pet !== null && !in_array($pet, $pets, true)) throw $erro('pet');
        // relíquias dos Guardiões (marco 17): as ganhas e a equipada
        $reliquias = $f['reliquias'] ?? [];
        if (!is_array($reliquias) || !array_is_list($reliquias) || array_filter($reliquias, fn($r) => !is_string($r) || !isset($tabelas['reliquias'][$r]))) throw $erro('relíquias');
        $reliquia = $f['reliquia'] ?? null;
        // missões dos moradores (marco 21): a etapa de cada missão, as contas, e os pergaminhos lidos e brinquedos achados
        $mapa = fn($v, int $max) => is_array($v) && !($v && array_is_list($v)) && count($v) <= 100 && !array_filter($v, fn($n, $k) => !is_string($k) || strlen($k) > 30 || !is_int($n) || $n < 0 || $n > $max, ARRAY_FILTER_USE_BOTH);
        $lista = fn($v) => is_array($v) && array_is_list($v) && count($v) <= 500 && !array_filter($v, fn($s) => !is_string($s) || strlen($s) > 40);
        foreach (['missoes' => 20, 'contas' => 10_000_000] as $k => $max) if (!$mapa($f[$k] ?? [], $max)) throw $erro($k);
        foreach (['lidos', 'achados'] as $k) if (!$lista($f[$k] ?? [])) throw $erro($k);
        // mercenários (marco 22): no máximo 'max', das 4 classes, com nível, nome e a vida que têm agora
        $mercs = $f['mercenarios'] ?? [];
        $tm = $tabelas['mercenarios'];
        if (!is_array($mercs) || !array_is_list($mercs)) throw $erro('mercenários');
        $mercs = array_slice($mercs, 0, $tm['max']); // o máximo caiu (de 5 para 1): fica o primeiro, os outros vão embora
        foreach ($mercs as $m) if (!is_array($m) || !is_string($m['id'] ?? null) || strlen($m['id']) > 12 || !isset($tm['classes'][$m['classe'] ?? '']) || !$int($m['nivel'] ?? null, 1, $t['nivelMaximo'])
            || !is_string($m['nome'] ?? null) || mb_strlen($m['nome']) > 16 || !$int($m['vida'] ?? null, 0, 100_000)) throw $erro('mercenário');
        // vitórias de cada pet (marco 18): o pet cresce. Vem como objeto {pet: n}; vazio, o PHP lê como []
        $petVitorias = $f['petVitorias'] ?? [];
        if (!is_array($petVitorias) || (array_is_list($petVitorias) && $petVitorias) || array_filter($petVitorias, fn($n, $p) => !isset($tabelas['pets'][$p]) || !is_int($n) || $n < 0 || $n > 1_000_000, ARRAY_FILTER_USE_BOTH)) throw $erro('vitórias do pet');
        if ($reliquia !== null && !in_array($reliquia, $reliquias, true)) throw $erro('relíquia');
        // o caderno de pesca (marco 30): o maior peixe de cada espécie que o herói já pescou, em cm. Objeto {peixe: cm}
        $peixes = $f['peixes'] ?? [];
        $tp = $tabelas['pesca']['peixes'];
        if (!is_array($peixes) || (array_is_list($peixes) && $peixes) || array_filter($peixes, fn($cm, $p) => !isset($tp[$p]) || !$int($cm, $tp[$p]['tamanho'][0], $tp[$p]['tamanho'][1]), ARRAY_FILTER_USE_BOTH)) throw $erro('peixes');
        $pecas = []; // as peças novas: cada uma só no seu espaço
        foreach (array_keys($tabelas['itens']['pecas']) as $k) {
            $pecas[$k] = ($f[$k] ?? null) === null ? null : $item($f[$k]);
            if ($pecas[$k] !== null && $pecas[$k]['t'] !== $k) throw $erro($k);
        }

        // o ouro de cada herói fica na campanha (Mundo), porque os outros também põem ouro nele: a ficha guarda sempre 0
        return [
            'atributos' => array_intersect_key($at, $antiga['atributos']), 'nivel' => $f['nivel'], 'xp' => $f['xp'], 'pontos' => $f['pontos'],
            'ouro' => 0, 'pocoes' => $f['pocoes'], 'vida' => $f['vida'], 'mana' => $f['mana'], 'ala' => $f['ala'],
            'pos' => $limpa($f['pos']), 'santuario' => $limpa($f['santuario']), 'baus' => $f['baus'],
            'chaves' => $f['chaves'], 'fragmentos' => $f['fragmentos'],
            'saco' => $saco === null ? null : $limpa($saco) + ['arma' => self::conferirItem($saco['arma'] ?? null, $tabelas), 'armadura' => self::conferirItem($saco['armadura'] ?? null, $tabelas)],
            'mochila' => array_map($item, $mochila), 'arma' => ($f['arma'] ?? null) === null ? null : $item($f['arma']),
            'armadura' => ($f['armadura'] ?? null) === null ? null : $item($f['armadura']),
            'pets' => array_values(array_unique($pets)), 'pet' => $pet,
            'reliquias' => array_values(array_unique($reliquias)), 'reliquia' => $reliquia,
            'petVitorias' => (object) $petVitorias, 'peixes' => (object) $peixes,
            'missoes' => (object) ($f['missoes'] ?? []), 'contas' => (object) ($f['contas'] ?? []),
            'lidos' => array_values(array_unique($f['lidos'] ?? [])), 'achados' => array_values(array_unique($f['achados'] ?? [])),
            'mercenarios' => array_map(fn($m) => array_intersect_key($m, ['id' => 1, 'classe' => 1, 'nivel' => 1, 'nome' => 1, 'vida' => 1]), $mercs),
        ] + $pecas;
    }

    /** Um item da mochila (as mesmas regras de itemValido em public/js/itens.js). null: inválido. */
    public static function conferirItem(mixed $i, array $t): ?array
    {
        if (!is_array($i) || !is_string($i['id'] ?? null) || strlen($i['id']) > 12) return null;
        $tipo = is_string($i['t'] ?? null) ? $i['t'] : '';
        $b = is_string($i['b'] ?? null) ? $i['b'] : '';
        $tipoOk = match ($tipo) { // a arma, a armadura ou uma peça do marco 17 (botas, calça, luvas, anel)
            'arma' => isset($t['itens']['armas'][$b]),
            'armadura' => isset($t['itens']['armaduras'][$b]),
            default => isset($t['itens']['pecas'][$tipo]['tipos'][$b]),
        };
        $int = fn($v, $min, $max) => is_int($v) && $v >= $min && $v <= $max;
        if (!$tipoOk || !isset($t['itens']['raridades'][$i['r'] ?? '']) || !$int($i['n'] ?? null, 1, $t['heroi']['nivelMaximo']) || !$int($i['m'] ?? null, 0, $t['itens']['melhorarMax'])) return null;
        $e = $i['e'] ?? null; // encanto da Ferreira (marco 15): só na arma
        if ($e !== null && !($i['t'] === 'arma' && is_string($e) && isset($t['itens']['encantos'][$e]))) return null;
        return ['id' => $i['id'], 't' => $i['t'], 'b' => $i['b'], 'r' => $i['r'], 'n' => $i['n'], 'm' => $i['m']] + ($e === null ? [] : ['e' => $e]);
    }
}
