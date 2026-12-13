<?php
/**
 * O mundo de cada campanha (plano §7 e §11.2). O aparelho joga; o servidor guarda:
 * - monstros: posição e vida em castle_monsters. Sem linha = vivo, na casa de origem e com vida cheia,
 *   então renascer é apagar a linha. O id é a casa de origem ("x,y") na ala.
 * - o que é do grupo, em campaigns.state: portas abertas, santuários acesos, Guardiões vencidos e baús abertos.
 * - o ouro de cada herói (ouro[id]): todo ouro encontrado vai inteiro para cada herói da campanha, sem dividir.
 * - o que morreu ou quebrou volta pelo tempo real, mas só em ala sem Guardião vivo.
 * - cooperativo (plano §9): onde cada herói está, para os amigos o verem, e os pedidos de ajuda.
 *   A vida do monstro é uma só: cada aparelho manda o dano que deu e o servidor soma.
 */
final class Mundo
{
    const VISTO_HA = 60;    // s: herói que consultou há menos que isso ainda está na ala (para renascer)
    const ATIVO_HA = 600;   // s: herói que jogou há menos que isso conta no tamanho do grupo
    const AMIGO_HA = 10;    // s: amigo que consultou há menos que isso aparece na tela
    const AJUDA_DURA = 30;  // s que um pedido de ajuda fica valendo
    const RECEBER_MAX = 2000; // venda ou pedido: limite simples contra trapaça
    const OURO_MAX = 200;   // ouro de um evento só (monstro, saco antigo): limite simples contra trapaça
    const CURA_MAX = 500;   // cura de um evento só (Cura em Grupo): limite simples contra trapaça
    const PRESENTES_MAX = 50; // presentes esperando um herói: limite simples contra trapaça

    public static function criarTabelas(PDO $db): void
    {
        $db->exec('CREATE TABLE IF NOT EXISTS castle_monsters (
            campaign_id INTEGER NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE, ala INTEGER NOT NULL, id TEXT NOT NULL,
            x REAL NOT NULL, z REAL NOT NULL, vida INTEGER NOT NULL, morreu REAL, PRIMARY KEY (campaign_id, ala, id))');
        // placar da taverna: uma linha por campanha que venceu o Guardião final (tempo desde a criação e os heróis)
        $db->exec('CREATE TABLE IF NOT EXISTS placar (
            campaign_id INTEGER PRIMARY KEY REFERENCES campaigns(id) ON DELETE CASCADE, segundos INTEGER NOT NULL, herois TEXT NOT NULL, quando INTEGER NOT NULL)');
        // o do Ato 2 (venceu o Malvar, o Magnífico), com a mesma conta de tempo
        $db->exec('CREATE TABLE IF NOT EXISTS placar2 (
            campaign_id INTEGER PRIMARY KEY REFERENCES campaigns(id) ON DELETE CASCADE, segundos INTEGER NOT NULL, herois TEXT NOT NULL, quando INTEGER NOT NULL)');
        // e o andar mais fundo de cada campanha nas Catacumbas
        $db->exec('CREATE TABLE IF NOT EXISTS fundo (
            campaign_id INTEGER PRIMARY KEY REFERENCES campaigns(id) ON DELETE CASCADE, andar INTEGER NOT NULL, herois TEXT NOT NULL, quando INTEGER NOT NULL)');
        // e o melhor tempo de cada campanha no Desafio da Semana
        $db->exec('CREATE TABLE IF NOT EXISTS desafio (
            campaign_id INTEGER NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE, semana INTEGER NOT NULL, segundos INTEGER NOT NULL, herois TEXT NOT NULL, quando INTEGER NOT NULL,
            PRIMARY KEY (campaign_id, semana))');
    }

    /** Os 10 melhores tempos (para quem tem um herói). */
    public static function placar(PDO $db, array $in): array
    {
        Campanhas::pelaChave($db, $in);
        $l = $db->query('SELECT segundos, herois, quando FROM placar ORDER BY segundos LIMIT 10')->fetchAll(PDO::FETCH_ASSOC);
        $l2 = $db->query('SELECT segundos, herois FROM placar2 ORDER BY segundos LIMIT 10')->fetchAll(PDO::FETCH_ASSOC);
        $f = $db->query('SELECT andar, herois, quando FROM fundo ORDER BY andar DESC, quando LIMIT 10')->fetchAll(PDO::FETCH_ASSOC);
        $q = $db->prepare('SELECT segundos, herois, quando FROM desafio WHERE semana = ? ORDER BY segundos LIMIT 10');
        $q->execute([Catacumbas::semana()]);
        $d = $q->fetchAll(PDO::FETCH_ASSOC);
        return ['desafio' => array_map(fn($r) => ['segundos' => (int) $r['segundos'], 'herois' => json_decode($r['herois'], true)], $d),
            'placar' => array_map(fn($r) => ['segundos' => (int) $r['segundos'], 'herois' => json_decode($r['herois'], true), 'quando' => (int) $r['quando']], $l),
            'placar2' => array_map(fn($r) => ['segundos' => (int) $r['segundos'], 'herois' => json_decode($r['herois'], true)], $l2),
            'fundo' => array_map(fn($r) => ['andar' => (int) $r['andar'], 'herois' => json_decode($r['herois'], true), 'quando' => (int) $r['quando']], $f)];
    }

    /** A hora da Vila no instante t (a mesma conta de horaDe em mundo3d.js): 'dia', 'entardecer' ou 'noite'. */
    public static function hora(int $t): string
    {
        $d = Campanhas::tabelas()['dia'];
        $k = fmod($t, $d['ciclo']) / $d['ciclo'];
        return $k < $d['entardecer'] ? 'dia' : ($k < $d['noite'] ? 'entardecer' : 'noite');
    }

    /** Mexe no estado da campanha do herói numa transação: $fn recebe o estado por referência e o que ela devolve sai. */
    private static function comEstado(PDO $db, array $h, callable $fn): array
    {
        if ($h['campaign_id'] === null) throw new ApiError('Escolha um mundo para este herói.', 409);
        return Db::tx($db, function () use ($db, $h, $fn) {
            $q = $db->prepare('SELECT state FROM campaigns WHERE id = ?');
            $q->execute([$h['campaign_id']]);
            $s = json_decode($q->fetchColumn() ?: '{}', true) ?: [];
            $r = $fn($s);
            $db->prepare('UPDATE campaigns SET state = ? WHERE id = ?')->execute([json_encode($s), $h['campaign_id']]);
            return $r;
        });
    }

    /** Marco 31: comprar um móvel da casa do grupo. Quem compra paga com o próprio ouro; o móvel fica para todos. */
    public static function movel(PDO $db, array $in): array
    {
        $h = Campanhas::pelaChave($db, $in);
        $m = Campanhas::tabelas()['casa']['moveis'];
        $id = $in['movel'] ?? null; $op = $in['opcao'] ?? null;
        if (!is_string($id) || !isset($m[$id]) || !is_string($op) || !isset($m[$id]['opcoes'][$op])) throw new ApiError('Esse móvel não existe.');
        $preco = $m[$id]['opcoes'][$op]['preco'];
        return self::comEstado($db, $h, function (array &$s) use ($h, $id, $op, $preco) {
            $eu = (string) $h['id'];
            $ouro = (int) ($s['ouro'][$eu] ?? 0);
            if (($s['casa'][$id] ?? null) === $op) throw new ApiError('Esse já está na casa.');
            if ($ouro < $preco) throw new ApiError("Falta ouro: custa $preco e você tem $ouro.");
            $s['ouro'][$eu] = $ouro - $preco;
            $s['casa'][$id] = $op;
            return ['ouro' => $s['ouro'][$eu], 'casa' => $s['casa']];
        });
    }

    /**
     * Marco 30: um peixe (ou uma tralha) pescado no lago da Vila. Vira ouro na hora para quem pescou, e o maior de cada
     * espécie fica no recorde do grupo (nome do herói e tamanho). Os peixes da noite só valem à noite (com 2 min de folga:
     * a briga pode virar o relógio), e o mesmo herói não pesca dois em menos de 'intervalo' s.
     */
    public static function peixe(PDO $db, array $in): array
    {
        $h = Campanhas::pelaChave($db, $in);
        $p = Campanhas::tabelas()['pesca'];
        $id = $in['peixe'] ?? null; $cm = $in['tamanho'] ?? null;
        $tralha = is_string($id) ? $p['tralhas'][$id] ?? null : null;
        $peixe = is_string($id) ? $p['peixes'][$id] ?? null : null;
        if (!$tralha && !($peixe && is_int($cm) && $cm >= $peixe['tamanho'][0] && $cm <= $peixe['tamanho'][1])) throw new ApiError('Esse peixe não existe.');
        if (!empty($peixe['noite']) && self::hora(time()) !== 'noite' && self::hora(time() - 120) !== 'noite') throw new ApiError('Esse peixe só morde à noite.');
        $preco = $tralha ? $tralha['ouro'] : (int) round($peixe['ouro'][0] + $peixe['ouro'][1] * $cm);
        return self::comEstado($db, $h, function (array &$s) use ($h, $id, $cm, $peixe, $preco, $p) {
            $eu = (string) $h['id'];
            if (($s['pos'][$eu]['ala'] ?? null) !== 0) throw new ApiError('Só dá para pescar no lago da Vila.');
            if (($s['pescou'][$eu] ?? 0) > microtime(true) - $p['intervalo']) throw new ApiError('Calma: um peixe de cada vez.');
            $s['pescou'][$eu] = microtime(true);
            $s['ouro'][$eu] = (int) ($s['ouro'][$eu] ?? 0) + $preco;
            $recorde = $peixe && $cm > ($s['recordes'][$id]['tamanho'] ?? 0);
            if ($recorde) $s['recordes'][$id] = ['nome' => $h['nome'], 'tamanho' => $cm];
            return ['ouro' => $s['ouro'][$eu], 'preco' => $preco, 'recorde' => $recorde, 'recordes' => $s['recordes'] ?? (object) []];
        });
    }

    /** Os heróis da campanha para o placar: nome, classe e nível. */
    private static function monstros(array $linhas): array
    {
        return array_values(array_map(fn($l) => ['id' => $l['id'], 'x' => (float) $l['x'], 'z' => (float) $l['z'], 'vida' => (int) $l['vida']], $linhas));
    }

    private static function grupo(array $s, int $n): array
    {
        return ['abertas' => $s['abertas'] ?? [], 'acesos' => $s['acesos'] ?? [], 'guardioes' => $s['guardioes'] ?? [], 'baus' => $s['baus'] ?? [],
            'quebrados' => array_values(array_filter(array_keys($s['quebrados'] ?? []), fn($q) => str_starts_with($q, "$n:"))),
            'casa' => (object) ($s['casa'] ?? []), 'recordes' => (object) ($s['recordes'] ?? [])]; // marcos 30 e 31: os móveis e os recordes do lago
    }

    /** Os heróis vistos há pouco na ala, menos $eu. */
    private static function amigos(array $s, int $n, ?string $eu): array
    {
        $aqui = array_filter($s['pos'] ?? [], fn($p, $id) => (string) $id !== $eu && $p['ala'] === $n && $p['t'] > time() - self::AMIGO_HA, ARRAY_FILTER_USE_BOTH);
        return array_values(array_map(fn($id, $p) => ['id' => (int) $id] + array_diff_key($p, ['t' => 1, 'ala' => 1]), array_keys($aqui), $aqui));
    }

    /**
     * Gestão, "Assistir": a ala onde o herói está, no formato de consultar(), com ele entre os amigos.
     * Só marca que está sendo assistido, para o aparelho dele consultar no ritmo de quem tem amigo perto. Roda numa transação (Gestao).
     */
    public static function espiar(PDO $db, array $h): array
    {
        $q = $db->prepare('SELECT state FROM campaigns WHERE id = ?');
        $q->execute([$h['campaign_id']]);
        $s = json_decode($q->fetchColumn() ?: '{}', true) ?: [];
        $p = $s['pos'][(string) $h['id']] ?? null;
        if (!$p || $p['t'] <= time() - self::AMIGO_HA) throw new ApiError('Esse herói não está jogando agora.', 409);
        $n = $p['ala'];
        if (($s['assistido'][(string) $h['id']] ?? 0) < time()) { // grava no máximo uma vez por segundo
            $s['assistido'][(string) $h['id']] = time();
            $db->prepare('UPDATE campaigns SET state = ? WHERE id = ?')->execute([json_encode($s), $h['campaign_id']]);
        }
        $q = $db->prepare('SELECT id, x, z, vida FROM castle_monsters WHERE campaign_id = ? AND ala = ?');
        $q->execute([$h['campaign_id'], $n]);
        return ['ala' => $n, 'herois' => $s['herois'][$n] ?? 1, 'heroi' => ['id' => (int) $h['id'], 'nome' => $h['nome'], 'classe' => $h['classe'], 'ficha' => json_decode($h['ficha'], true)],
            'monstros' => self::monstros($q->fetchAll()), 'grupo' => self::grupo($s, $n), 'amigos' => self::amigos($s, $n, null), 'ouro' => 0, 'ajudas' => [],
            'arena' => Arena::publico($s['arena'] ?? null, $n === Arena::ALA)];
    }

    private static function heroisDoPlacar(PDO $db, int $campanha): array
    {
        $q = $db->prepare('SELECT nome, classe, ficha FROM heroes WHERE campaign_id = ? ORDER BY id');
        $q->execute([$campanha]);
        return array_map(fn($r) => ['nome' => $r['nome'], 'classe' => $r['classe'], 'nivel' => (int) (json_decode($r['ficha'], true)['nivel'] ?? 1)], $q->fetchAll(PDO::FETCH_ASSOC));
    }

    /** Os três pedidos do mural: completa com os que faltam, na ordem da tabela a partir de n (o mesmo que completarPedidos em itens.js). */
    public static function completarPedidos(array $todos, array $lista, int $n): array
    {
        $lista = array_values(array_filter($lista, fn($p) => self::pedido($todos, $p['id'] ?? '') !== null));
        for ($i = 0; count($lista) < 3 && $i < count($todos); $i++) {
            $p = $todos[($n + $i) % count($todos)];
            if (!in_array($p['id'], array_column($lista, 'id'), true)) $lista[] = ['id' => $p['id'], 'feito' => 0];
        }
        return $lista;
    }
    private static function pedido(array $todos, string $id): ?array { foreach ($todos as $p) if ($p['id'] === $id) return $p; return null; }

    /** A ala e os monstros comuns dela pela casa de origem, com a vida cheia (a mesma conta do combate.js). */
    private static function ala(int $n, ?int $bando = null): array
    {
        static $cache = [];
        $bando ??= Campanhas::tabelas()['bando'];
        if (isset($cache["$n:$bando"])) return $cache["$n:$bando"];
        if (($n < Catacumbas::PRIMEIRA || $n > Catacumbas::ULTIMA) && !is_file(__DIR__ . "/mundo/ala$n.txt")) throw new ApiError('Ala não encontrada.', 404);
        $ala = Ala::numero($n)->comBando($bando, (int) Campanhas::tabelas()['elite']['cada']);
        $t = Campanhas::tabelas()['monstros'];
        $nivelAla = (int) ($ala->info['nivel'] ?? 1); // "1-4" vale 1
        $monstros = [];
        foreach ($ala->objetos as $o) {
            if ($o['tipo'] !== 'monstro' || !isset($t[$o['nome']])) continue;
            $nivel = (int) ($o['props']['nivel'] ?? 0) ?: $nivelAla;
            $monstros["{$o['x']},{$o['y']}"] = ['x' => $o['x'] + 0.5, 'z' => $o['y'] + 0.5, 'vida' => (int) round(round($t[$o['nome']]['vida'][0] + $t[$o['nome']]['vida'][1] * $nivel) * (isset($o['props']['elite']) ? Campanhas::tabelas()['elite']['vida'] : 1))]; // a mesma conta do combate.js
        }
        // o Guardião: uma vida só para o grupo (id 'guardiao'). O Rei das Gosmas se divide em pedaços e fica de fora.
        foreach ($ala->objetos as $o) if ($o['tipo'] === 'guardiao' && ($gd = Campanhas::guardiao($o['nome'])) && $o['nome'] !== 'rei-gosmas')
            $monstros['guardiao'] = ['x' => $o['x'] + 0.5, 'z' => $o['y'] + 0.5, 'vida' => (int) $gd['vida'], 'final' => !empty($gd['final'])];
        return $cache["$n:$bando"] = [$ala, $monstros];
    }

    /**
     * A consulta do jogo, no intervalo de tabelas['consulta']. Entra: token, ala, pos {x, z, a, vx, vz, vida, vidaMax, nivel, golpes},
     * danos [{id, valor}] desde a última consulta, monstros [{id, x, z}] dos quais este herói é o mais perto,
     * eventos [{abrir: "1:35,16"} | {acender: "1:61,53"} | {guardiao: "rei-gosmas"} | {bau: "1:30,58", ouro} | {ouro} | {curar: id do amigo, valor}
     * | {presente: id do amigo, valor (ouro)} | {presente: id do amigo, item}], ajuda: true e presentes: true (entregar os meus).
     * Sai: os monstros da ala fora do normal (os outros estão cheios na origem), o progresso do grupo,
     * os amigos na mesma ala e os pedidos de ajuda deles.
     */
    public static function consultar(PDO $db, array $in): array
    {
        $h = Campanhas::pelaChave($db, $in);
        if ($h['campaign_id'] === null) throw new ApiError('Escolha um mundo para este herói.', 409); // a campanha dele foi apagada
        $n = $in['ala'] ?? null;
        if (!is_int($n) || $n < 0 || $n > Ala::MAX_ALA) throw new ApiError('Ala inválida.');
        [$ala, $def] = self::ala($n);
        $t = Campanhas::tabelas();
        $num = fn($v) => is_int($v) || is_float($v);

        return Db::tx($db, function () use ($db, $in, $h, $n, $ala, $def, $t, $num) {
            if ($n >= Catacumbas::PRIMEIRA && $n <= Catacumbas::ULTIMA && $n !== Catacumbas::DESAFIO) { // o andar mais fundo da campanha
                $a = Catacumbas::andar($n);
                $db->prepare('INSERT INTO fundo (campaign_id, andar, herois, quando) VALUES (?, ?, ?, ?) ON CONFLICT(campaign_id) DO UPDATE SET andar = excluded.andar, herois = excluded.herois, quando = excluded.quando WHERE excluded.andar > fundo.andar')
                    ->execute([$h['campaign_id'], $a, json_encode(self::heroisDoPlacar($db, $h['campaign_id']), JSON_UNESCAPED_UNICODE), time()]);
            }
            $q = $db->prepare('SELECT state FROM campaigns WHERE id = ?');
            $q->execute([$h['campaign_id']]);
            $s = (json_decode($q->fetchColumn() ?: '{}', true) ?: []) + ['abertas' => [], 'acesos' => [], 'guardioes' => [], 'pos' => [], 'ajudas' => [], 'ajudaN' => 0, 'ouro' => [], 'baus' => [], 'quebrados' => [], 'mural' => ['pedidos' => [], 'n' => 0], 'curas' => [], 'presentes' => [], 'revividos' => []];
            $s['mural']['pedidos'] = self::completarPedidos($t['pedidos'], $s['mural']['pedidos'], $s['mural']['n']);
            if (!is_array($s['ouro'])) $s['ouro'] = []; // por herói
            if ($n === Catacumbas::DESAFIO && ($s['desafio']['semana'] ?? null) !== Catacumbas::semana()) {
                // semana nova, desafio novo: o andar muda, então esquece o que o grupo fez nele, e o relógio começa agora
                $db->prepare('DELETE FROM castle_monsters WHERE campaign_id = ? AND ala = ?')->execute([$h['campaign_id'], $n]);
                foreach (['abertas', 'acesos', 'baus'] as $k) $s[$k] = array_values(array_filter($s[$k], fn($v) => !str_starts_with((string) $v, "$n:")));
                $s['quebrados'] = array_filter($s['quebrados'], fn($q) => !str_starts_with((string) $q, "$n:"), ARRAY_FILTER_USE_KEY);
                $s['desafio'] = ['semana' => Catacumbas::semana(), 'inicio' => time()];
            }
            $q = $db->prepare('SELECT id FROM heroes WHERE campaign_id = ?');
            $q->execute([$h['campaign_id']]);
            $todos = $q->fetchAll(PDO::FETCH_COLUMN);
            $darOuro = function (int $n) use (&$s, $todos) { foreach ($todos as $id) $s['ouro'][(string) $id] = ($s['ouro'][(string) $id] ?? 0) + $n; };

            // fichas do marco 4 guardavam o progresso do grupo no herói: passa para a campanha uma vez
            // e os baús abertos de cada herói passam a ser do grupo; o ouro da ficha passa a ser guardado aqui
            $ficha = json_decode($h['ficha'], true);
            if (isset($ficha['abertas']) || ($ficha['ouro'] ?? 0) > 0 || ($ficha['baus'] ?? [])) {
                foreach (['abertas', 'acesos', 'guardioes', 'baus'] as $k) { $s[$k] = array_values(array_unique([...$s[$k], ...($ficha[$k] ?? [])])); unset($ficha[$k]); }
                $s['ouro'][(string) $h['id']] = ($s['ouro'][(string) $h['id']] ?? 0) + ($ficha['ouro'] ?? 0);
                $ficha['ouro'] = 0; $ficha['baus'] = [];
                $db->prepare('UPDATE heroes SET ficha = ? WHERE id = ?')->execute([json_encode($ficha), $h['id']]);
            }

            $k = (string) $n;
            $agora = time();

            $eu = (string) $h['id'];
            // o tamanho do grupo nesta ala (mais monstros e mais fortes): decidido quando alguém entra com a ala vazia,
            // pelos heróis que jogaram nos últimos 10 min, e fica o mesmo enquanto houver gente nela (todos veem os mesmos monstros)
            $outrosNaAla = array_filter($s['pos'], fn($p, $id) => (string) $id !== $eu && $p['ala'] === $n && $p['t'] > time() - self::VISTO_HA, ARRAY_FILTER_USE_BOTH);
            $entrando = ($s['pos'][$eu]['ala'] ?? null) !== $n || ($s['pos'][$eu]['t'] ?? 0) <= time() - self::VISTO_HA;
            if (!isset($s['herois'][$k]) || (!$outrosNaAla && $entrando))
                $s['herois'][$k] = max(1, min($t['grupo']['max'], count(array_filter($s['pos'], fn($p, $id) => (string) $id === $eu || $p['t'] > time() - self::ATIVO_HA, ARRAY_FILTER_USE_BOTH))));
            $grupo = $s['herois'][$k];
            [$ala, $def] = self::ala($n, Ala::bandoPara($t['bando'], $grupo));
            $naArena = $n === Arena::ALA;
            if ($naArena && isset($s['arena'])) $def = Arena::defs($s['arena']);
            $p = $in['pos'] ?? null;
            $int = fn($v, int $max) => is_int($v) ? max(0, min($max, $v)) : 0;
            if (is_array($p) && $num($p['x'] ?? null) && $num($p['z'] ?? null)) $s['pos'][$eu] = [
                'ala' => $n, 'x' => $p['x'], 'z' => $p['z'], 't' => time(), 'a' => $num($p['a'] ?? null) ? $p['a'] : 0,
                'vx' => $num($p['vx'] ?? null) ? max(-20, min(20, $p['vx'])) : 0, 'vz' => $num($p['vz'] ?? null) ? max(-20, min(20, $p['vz'])) : 0,
                'nome' => $h['nome'], 'classe' => $h['classe'], 'vida' => $int($p['vida'] ?? null, 10_000), 'vidaMax' => $int($p['vidaMax'] ?? null, 10_000),
                'nivel' => $int($p['nivel'] ?? null, 99), 'golpes' => $int($p['golpes'] ?? null, PHP_INT_MAX), 'combo' => $int($p['combo'] ?? null, 3),
                'pet' => is_string($p['pet'] ?? null) && isset($t['pets'][$p['pet']]) ? $p['pet'] : null, // os amigos veem o pet junto
                'petAdulto' => ($p['petAdulto'] ?? false) === true,
                // os mercenários do herói, para os amigos verem (classe, nível, nome, vida, posição e golpes)
                'mercs' => array_values(array_map(fn($m) => ['c' => $m['c'], 'n' => $int($m['n'] ?? null, 99), 'nm' => mb_substr((string) ($m['nm'] ?? ''), 0, 16), 'v' => $int($m['v'] ?? null, 100_000), 'vm' => $int($m['vm'] ?? null, 100_000),
                    'x' => $num($m['x'] ?? null) ? $m['x'] : $p['x'], 'z' => $num($m['z'] ?? null) ? $m['z'] : $p['z'], 'a' => $num($m['a'] ?? null) ? $m['a'] : 0, 'g' => $int($m['g'] ?? null, PHP_INT_MAX)],
                    array_slice(array_filter(is_array($p['mercs'] ?? null) ? $p['mercs'] : [], fn($m) => is_array($m) && isset($t['classes'][$m['c'] ?? ''])), 0, $t['mercenarios']['max']))),
            ];
            if (($in['ajuda'] ?? false) === true && isset($s['pos'][$eu])) {
                $s['ajudas'][] = ['n' => ++$s['ajudaN'], 'de' => $eu, 'nome' => $h['nome'], 'ala' => $n, 'x' => $s['pos'][$eu]['x'], 'z' => $s['pos'][$eu]['z'], 't' => time()];
            }
            $s['ajudas'] = array_values(array_filter($s['ajudas'], fn($a) => $a['t'] > time() - self::AJUDA_DURA));

            // eventos do grupo, conferidos na planta da ala
            $eventos = $in['eventos'] ?? [];
            if (!is_array($eventos) || count($eventos) > 20) throw new ApiError('Eventos inválidos.');
            foreach ($eventos as $ev) {
                if (!is_array($ev)) throw new ApiError('Evento inválido.');
                $casa = function (string $tipo) use ($ev, $n): ?array {
                    if (!is_string($ev[$tipo] ?? null) || !preg_match('/^(0|[1-9]\d{0,3}):(0|[1-9]\d{0,2}),(0|[1-9]\d{0,2})$/', $ev[$tipo], $m) || (int) $m[1] !== $n) return null;
                    return [(int) $m[2], (int) $m[3]];
                };
                // abre: porta K, passagem S, a própria alavanca (puxada) ou a grade que ela abre
                $daAlavanca = fn(array $xy) => (bool) array_filter($ala->objetos, fn($o) => $o['tipo'] === 'alavanca'
                    && ([(int) $o['x'], (int) $o['y']] === $xy || ($o['props']['abre'] ?? '') === "{$xy[0]},{$xy[1]}"));
                if (($xy = $casa('abrir')) && (in_array($ala->casa(...$xy), ['K', 'S'], true) || $daAlavanca($xy)) && !in_array($ev['abrir'], $s['abertas'], true)) $s['abertas'][] = $ev['abrir'];
                if (($xy = $casa('acender')) && !in_array($ev['acender'], $s['acesos'], true)
                    && array_filter($ala->objetos, fn($o) => $o['tipo'] === 'santuario' && [(int) $o['x'], (int) $o['y']] === $xy)) $s['acesos'][] = $ev['acender'];
                $g = $ev['guardiao'] ?? null;
                if (is_string($g) && !in_array($g, $s['guardioes'], true) && array_filter($ala->objetos, fn($o) => $o['tipo'] === 'guardiao' && $o['nome'] === $g)) {
                    $s['guardioes'][] = $g;
                    $gd = Campanhas::guardiao($g) ?? [];
                    $darOuro($gd['ouro'] ?? 0);
                    if ($gd['desafio'] ?? false) { // o Desafio da Semana: o tempo desde que o grupo entrou vai para o placar (fica o melhor)
                        $db->prepare('INSERT INTO desafio (campaign_id, semana, segundos, herois, quando) VALUES (?, ?, ?, ?, ?) ON CONFLICT(campaign_id, semana) DO UPDATE SET segundos = excluded.segundos, herois = excluded.herois, quando = excluded.quando WHERE excluded.segundos < desafio.segundos')
                            ->execute([$h['campaign_id'], $s['desafio']['semana'] ?? Catacumbas::semana(), max(1, time() - (int) ($s['desafio']['inicio'] ?? time())), json_encode(self::heroisDoPlacar($db, $h['campaign_id']), JSON_UNESCAPED_UNICODE), time()]);
                    }
                    if (($gd['final'] ?? false) || ($gd['fimAto2'] ?? false)) { // o fim de um Ato: o tempo desde a criação da campanha vai para o placar dele
                        $tabela = ($gd['final'] ?? false) ? 'placar' : 'placar2';
                        $db->prepare("INSERT OR IGNORE INTO $tabela (campaign_id, segundos, herois, quando) SELECT id, MAX(0, ? - criada), ?, ? FROM campaigns WHERE id = ?")
                            ->execute([time(), json_encode(self::heroisDoPlacar($db, $h['campaign_id']), JSON_UNESCAPED_UNICODE), time(), $h['campaign_id']]);
                    }
                }
                // baú: o primeiro que abre dá o ouro a todos (dentro da faixa do tipo); depois fica vazio para todos
                if (($xy = $casa('bau')) && !in_array($ev['bau'], $s['baus'], true)) {
                    $bau = array_values(array_filter($ala->objetos, fn($o) => $o['tipo'] === 'bau' && [(int) $o['x'], (int) $o['y']] === $xy))[0] ?? null;
                    if ($bau) {
                        $s['baus'][] = $ev['bau'];
                        $faixa = $t['baus'][$bau['flags'][0] ?? 'comum'] ?? $t['baus']['comum'];
                        $darOuro(is_int($ev['ouro'] ?? null) ? max($faixa[0], min($faixa[1], $ev['ouro'])) : $faixa[0]);
                    }
                }
                // quebrou uma decoração: fica quebrada para o grupo (até renascer) e o ouro que caiu vai para todos
                if (($xy = $casa('quebrar')) && !isset($s['quebrados'][$ev['quebrar']])
                    && array_filter($ala->objetos, fn($o) => $o['tipo'] === 'decor' && isset($t['quebraveis'][$o['nome']]) && !in_array('unico', $o['flags'], true) && [(int) $o['x'], (int) $o['y']] === $xy)) {
                    $s['quebrados'][$ev['quebrar']] = $agora;
                    if (is_int($ev['ouro'] ?? null) && $ev['ouro'] > 0) $darOuro(min($t['quebrar']['ouro'][1], $ev['ouro']));
                }
                // mural do grupo: matar ou quebrar conta para todos; entregar dá o ouro a todos (o XP fica com quem entrega, no cliente)
                $alvos = array_column($t['pedidos'], 'alvo');
                if (is_string($ev['contar'] ?? null) && in_array($ev['contar'], $alvos, true)) {
                    foreach ($s['mural']['pedidos'] as &$p) { $d = self::pedido($t['pedidos'], $p['id']); if ($d['alvo'] === $ev['contar']) $p['feito'] = min($d['quantos'], $p['feito'] + 1); }
                    unset($p);
                }
                if (is_string($ev['entregar'] ?? null)) {
                    foreach ($s['mural']['pedidos'] as $i => $p) {
                        $d = self::pedido($t['pedidos'], $p['id']);
                        if ($p['id'] !== $ev['entregar'] || $p['feito'] < $d['quantos']) continue;
                        $darOuro($d['ouro']);
                        array_splice($s['mural']['pedidos'], $i, 1);
                        $s['mural']['n']++;
                        $s['mural']['pedidos'] = self::completarPedidos($t['pedidos'], $s['mural']['pedidos'], $s['mural']['n']);
                        break;
                    }
                }
                // o ouro do próprio herói: gastar na vila (nunca fica negativo) e receber de venda ou de pedido do mural
                if (is_int($ev['gastar'] ?? null) && $ev['gastar'] > 0 && $ev['gastar'] <= 100_000) $s['ouro'][$eu] = max(0, ($s['ouro'][$eu] ?? 0) - $ev['gastar']);
                if (is_int($ev['receber'] ?? null) && $ev['receber'] > 0 && $ev['receber'] <= self::RECEBER_MAX) $s['ouro'][$eu] = ($s['ouro'][$eu] ?? 0) + $ev['receber'];
                if (!isset($ev['bau']) && !isset($ev['quebrar']) && is_int($ev['ouro'] ?? null) && $ev['ouro'] > 0 && $ev['ouro'] <= self::OURO_MAX) $darOuro($ev['ouro']);
                // Cura em Grupo: a vida do amigo está no aparelho dele; a cura espera aqui até a próxima consulta dele
                $para = is_int($ev['curar'] ?? null) ? (string) $ev['curar'] : null;
                if ($para !== null && $para !== $eu && is_int($ev['valor'] ?? null) && $ev['valor'] > 0 && $ev['valor'] <= self::CURA_MAX
                    && ($s['pos'][$para]['ala'] ?? null) === $n && $s['pos'][$para]['t'] > time() - self::AMIGO_HA)
                    $s['curas'][$para] = min(self::CURA_MAX, ($s['curas'][$para] ?? 0) + $ev['valor']);
                // presente para outro herói da campanha (marco 20): o ouro passa na hora; o item espera aqui até ele consultar
                $para = is_int($ev['presente'] ?? null) ? (string) $ev['presente'] : null;
                if ($para !== null && $para !== $eu && in_array($para, array_map('strval', $todos), true) && count($s['presentes'][$para] ?? []) < self::PRESENTES_MAX) {
                    if (is_int($ev['valor'] ?? null) && $ev['valor'] > 0 && $ev['valor'] <= ($s['ouro'][$eu] ?? 0)) {
                        $s['ouro'][$eu] -= $ev['valor'];
                        $s['ouro'][$para] = ($s['ouro'][$para] ?? 0) + $ev['valor'];
                        $s['presentes'][$para][] = ['de' => $h['nome'], 'ouro' => $ev['valor']];
                    } elseif (($item = Campanhas::conferirItem($ev['item'] ?? null, $t)) !== null) {
                        $s['presentes'][$para][] = ['de' => $h['nome'], 'item' => $item];
                    }
                }
                // marco 20: levantar o amigo caído, na mesma ala e visto há pouco
                $r = is_int($ev['reviver'] ?? null) ? (string) $ev['reviver'] : null;
                if ($r !== null && $r !== $eu && ($s['pos'][$r]['ala'] ?? null) === $n && $s['pos'][$r]['t'] > time() - self::AMIGO_HA) $s['revividos'][$r] = time();
            }

            // monstros: o dano de todos soma na mesma vida; a posição vem do herói mais perto (o morto só volta pelo tempo)
            $q = $db->prepare('SELECT id, x, z, vida, morreu FROM castle_monsters WHERE campaign_id = ? AND ala = ?');
            $q->execute([$h['campaign_id'], $n]);
            $linhas = [];
            foreach ($q->fetchAll() as $l) $linhas[$l['id']] = $l;
            // o Guardião: a vida cresce 40% por herói na ala (até 8) quando a luta começa; o combate.js pega a vida daqui
            if (isset($def['guardiao']) && !isset($linhas['guardiao'])) {
                $aqui = count(array_filter($s['pos'], fn($p) => $p['ala'] === $n && $p['t'] > time() - self::AMIGO_HA));
                $def['guardiao']['vida'] = (int) round($def['guardiao']['vida'] * (0.6 + 0.4 * max(1, min(8, $aqui))));
            }
            $grava = $db->prepare('INSERT OR REPLACE INTO castle_monsters (campaign_id, ala, id, x, z, vida, morreu) VALUES (?, ?, ?, ?, ?, ?, ?)');
            $maisVida = 1 + $t['grupo']['vida'] * ($grupo - 1);
            $vivo = function ($m) use ($def, &$linhas, $maisVida) {
                $id = is_array($m) ? ($m['id'] ?? null) : null;
                if (!is_string($id) || !isset($def[$id])) return null;
                $vida = $id === 'guardiao' || !empty($def[$id]['fixo']) ? $def[$id]['vida'] : (int) round($def[$id]['vida'] * $maisVida); // a do Guardião cresce pelos heróis presentes
                $l = $linhas[$id] ?? ['id' => $id, 'x' => $def[$id]['x'], 'z' => $def[$id]['z'], 'vida' => $vida, 'morreu' => null];
                return $l['vida'] > 0 ? $l : null;
            };
            $lista = fn(string $k) => is_array($in[$k] ?? []) && count($in[$k] ?? []) <= 200 ? ($in[$k] ?? []) : throw new ApiError('Monstros inválidos.');
            foreach ($lista('danos') as $d) {
                if (!($l = $vivo($d)) || !is_int($d['valor'] ?? null) || $d['valor'] < 1 || $d['valor'] > 500) continue;
                $l['vida'] = max(0, $l['vida'] - $d['valor']);
                $l['morreu'] = $l['vida'] <= 0 ? $agora : null;
                $linhas[$l['id']] = $l;
            }
            foreach ($lista('monstros') as $m) {
                if (!($l = $vivo($m)) || !$num($m['x'] ?? null) || !$num($m['z'] ?? null)) continue;
                $l['x'] = max(0, min($ala->largura(), $m['x'])); $l['z'] = max(0, min($ala->altura(), $m['z']));
                $linhas[$l['id']] = $l;
            }
            foreach ([...$lista('danos'), ...$lista('monstros')] as $m) {
                $id = $m['id'] ?? null;
                if (is_string($id) && isset($linhas[$id])) { $l = $linhas[$id]; $grava->execute([$h['campaign_id'], $n, $id, $l['x'], $l['z'], $l['vida'], $l['morreu']]); }
            }

            // renascer: morto há tempo bastante e nenhum herói perto da casa de origem. Com o Guardião da ala vivo, nada volta.
            $guardiaoVivo = (bool) array_filter($ala->objetos, fn($o) => $o['tipo'] === 'guardiao' && !in_array($o['nome'], $s['guardioes'], true));
            $venceu = fn($quando) => !$guardiaoVivo && $agora - $quando >= $t['renascer'];
            $perto = array_filter($s['pos'], fn($p) => $p['ala'] === $n && $p['t'] > time() - self::VISTO_HA);
            $apaga = $db->prepare('DELETE FROM castle_monsters WHERE campaign_id = ? AND ala = ? AND id = ?');
            foreach ($linhas as $id => $l) {
                if ($naArena || $l['vida'] > 0 || !$venceu($l['morreu'])) continue; // na arena nada renasce
                $o = $def[$id] ?? null;
                if ($o && array_filter($perto, fn($p) => hypot($p['x'] - $o['x'], $p['z'] - $o['z']) < $t['renascerLonge'])) continue;
                $apaga->execute([$h['campaign_id'], $n, $id]);
                unset($linhas[$id]);
            }

            // decorações quebradas desta ala voltam pela mesma regra dos monstros
            foreach ($s['quebrados'] as $q => $quando) if (str_starts_with($q, "$n:") && $venceu($quando)) unset($s['quebrados'][$q]);

            // a arena: acaba sem ninguém dentro (ou com todos caídos); dentro dela, a onda anda
            if (isset($s['arena'])) {
                $dentro = Arena::dentro($s);
                if (Arena::abandonada($s['arena'], $dentro, $agora)) {
                    unset($s['arena']);
                    $db->prepare('DELETE FROM castle_monsters WHERE campaign_id = ? AND ala = ?')->execute([$h['campaign_id'], Arena::ALA]);
                    if ($naArena) $linhas = [];
                } elseif ($naArena) {
                    $pontos = array_values(array_filter($ala->objetos, fn($o) => $o['tipo'] === 'nascer'));
                    $antes = $s['arena']['onda'];
                    Arena::avancar($s['arena'], $linhas, $dentro, $pontos, microtime(true));
                    if ($s['arena']['onda'] !== $antes) { // onda nova: as linhas da anterior não servem mais
                        $db->prepare('DELETE FROM castle_monsters WHERE campaign_id = ? AND ala = ?')->execute([$h['campaign_id'], Arena::ALA]);
                        $linhas = [];
                    }
                }
            }

            $cura = $s['curas'][$eu] ?? 0; // entregue uma vez só
            unset($s['curas'][$eu]);
            // só a consulta que vai mostrar os presentes os leva (a da troca de ala e a de sair não leem a resposta)
            $presentes = ($in['presentes'] ?? false) === true ? ($s['presentes'][$eu] ?? []) : [];
            if ($presentes) unset($s['presentes'][$eu]);
            $revivido = ($s['revividos'][$eu] ?? 0) > time() - 30; // marco 20: também uma vez só
            unset($s['revividos'][$eu]);
            $db->prepare('UPDATE campaigns SET state = ?, acesso = ? WHERE id = ?')->execute([json_encode($s), time(), $h['campaign_id']]);
            return [
                'monstros' => self::monstros($linhas),
                'grupo' => self::grupo($s, $n),
                'ouro' => $s['ouro'][$eu] ?? 0,
                'cura' => $cura, 'revivido' => $revivido,
                'presentes' => $presentes,
                'herois' => $grupo,
                'arena' => Arena::publico($s['arena'] ?? null, $naArena),
                'mural' => $s['mural']['pedidos'],
                'amigos' => self::amigos($s, $n, $eu),
                'assistido' => ($s['assistido'][$eu] ?? 0) > time() - 3,
                'ajudas' => array_values(array_filter($s['ajudas'], fn($a) => $a['de'] !== $eu && $a['ala'] === $n)),
            ];
        });
    }
}
