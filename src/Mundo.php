<?php
/**
 * O mundo de cada campanha (plano §7 e §11.2). O aparelho joga; o servidor guarda:
 * - monstros: posição e vida em castle_monsters. Sem linha = vivo, na casa de origem e com vida cheia,
 *   então renascer é apagar a linha. O id é a casa de origem ("x,y") na ala.
 * - o que é do grupo, em campaigns.state: portas abertas, santuários acesos e Guardiões vencidos.
 * - o relógio de cada ala, que só anda enquanto há herói nela (a ala vazia fica congelada).
 */
final class Mundo
{
    const PASSO_MAX = 10;   // s contados por consulta: um aparelho que sumiu não faz o relógio pular
    const VISTO_HA = 60;    // s: herói que consultou há menos que isso ainda está na ala

    public static function criarTabelas(PDO $db): void
    {
        $db->exec('CREATE TABLE IF NOT EXISTS castle_monsters (
            campaign_id INTEGER NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE, ala INTEGER NOT NULL, id TEXT NOT NULL,
            x REAL NOT NULL, z REAL NOT NULL, vida INTEGER NOT NULL, morreu REAL, PRIMARY KEY (campaign_id, ala, id))');
    }

    /** A ala e os monstros comuns dela pela casa de origem, com a vida cheia (a mesma conta do combate.js). */
    private static function ala(int $n): array
    {
        static $cache = [];
        if (isset($cache[$n])) return $cache[$n];
        $arquivo = __DIR__ . "/mundo/ala$n.txt";
        if (!is_file($arquivo)) throw new ApiError('Ala não encontrada.', 404);
        $ala = Ala::ler($arquivo);
        $t = Campanhas::tabelas()['monstros'];
        $nivelAla = (int) ($ala->info['nivel'] ?? 1); // "1-4" vale 1
        $monstros = [];
        foreach ($ala->objetos as $o) {
            if ($o['tipo'] !== 'monstro' || !isset($t[$o['nome']])) continue;
            $nivel = (int) ($o['props']['nivel'] ?? 0) ?: $nivelAla;
            $monstros["{$o['x']},{$o['y']}"] = ['x' => $o['x'] + 0.5, 'z' => $o['y'] + 0.5, 'vida' => (int) round($t[$o['nome']]['vida'][0] + $t[$o['nome']]['vida'][1] * $nivel)];
        }
        return $cache[$n] = [$ala, $monstros];
    }

    /**
     * A consulta do jogo. Entra: token, ala, pos {x, z}, monstros [{id, x, z, vida}] que mudaram,
     * eventos [{abrir: "1:35,16"} | {acender: "1:61,53"} | {guardiao: "rei-gosmas"}].
     * Sai: os monstros da ala fora do normal (os outros estão cheios na origem) e o progresso do grupo.
     */
    public static function consultar(PDO $db, array $in): array
    {
        $h = Campanhas::pelaChave($db, $in);
        $n = $in['ala'] ?? null;
        if (!is_int($n) || $n < 0 || $n > 9) throw new ApiError('Ala inválida.');
        [$ala, $def] = self::ala($n);
        $t = Campanhas::tabelas();
        $num = fn($v) => is_int($v) || is_float($v);

        return Db::tx($db, function () use ($db, $in, $h, $n, $ala, $def, $t, $num) {
            $q = $db->prepare('SELECT state FROM campaigns WHERE id = ?');
            $q->execute([$h['campaign_id']]);
            $s = (json_decode($q->fetchColumn() ?: '{}', true) ?: []) + ['abertas' => [], 'acesos' => [], 'guardioes' => [], 'relogio' => [], 'tick' => [], 'pos' => []];

            // fichas do marco 4 guardavam o progresso do grupo no herói: passa para a campanha uma vez
            $ficha = json_decode($h['ficha'], true);
            if (isset($ficha['abertas'])) {
                foreach (['abertas', 'acesos', 'guardioes'] as $k) { $s[$k] = array_values(array_unique([...$s[$k], ...($ficha[$k] ?? [])])); unset($ficha[$k]); }
                $db->prepare('UPDATE heroes SET ficha = ? WHERE id = ?')->execute([json_encode($ficha), $h['id']]);
            }

            // relógio da ala: soma o tempo desde a última consulta de qualquer herói nela
            $k = (string) $n;
            $agora = microtime(true);
            $s['relogio'][$k] = ($s['relogio'][$k] ?? 0) + min(self::PASSO_MAX, max(0, $agora - ($s['tick'][$k] ?? $agora)));
            $s['tick'][$k] = $agora;
            $relogio = $s['relogio'][$k];

            $p = $in['pos'] ?? null;
            if (is_array($p) && $num($p['x'] ?? null) && $num($p['z'] ?? null)) $s['pos'][(string) $h['id']] = ['ala' => $n, 'x' => $p['x'], 'z' => $p['z'], 't' => time()];

            // eventos do grupo, conferidos na planta da ala
            $eventos = $in['eventos'] ?? [];
            if (!is_array($eventos) || count($eventos) > 20) throw new ApiError('Eventos inválidos.');
            foreach ($eventos as $ev) {
                if (!is_array($ev)) throw new ApiError('Evento inválido.');
                $casa = function (string $tipo) use ($ev, $n): ?array {
                    if (!is_string($ev[$tipo] ?? null) || !preg_match('/^(\d):(\d{1,3}),(\d{1,3})$/', $ev[$tipo], $m) || (int) $m[1] !== $n) return null;
                    return [(int) $m[2], (int) $m[3]];
                };
                if (($xy = $casa('abrir')) && in_array($ala->casa(...$xy), ['K', 'S'], true) && !in_array($ev['abrir'], $s['abertas'], true)) $s['abertas'][] = $ev['abrir'];
                if (($xy = $casa('acender')) && !in_array($ev['acender'], $s['acesos'], true)
                    && array_filter($ala->objetos, fn($o) => $o['tipo'] === 'santuario' && [(int) $o['x'], (int) $o['y']] === $xy)) $s['acesos'][] = $ev['acender'];
                $g = $ev['guardiao'] ?? null;
                if (is_string($g) && !in_array($g, $s['guardioes'], true) && array_filter($ala->objetos, fn($o) => $o['tipo'] === 'guardiao' && $o['nome'] === $g)) $s['guardioes'][] = $g;
            }

            // monstros que o aparelho mudou (o morto só volta pelo relógio)
            $q = $db->prepare('SELECT id, x, z, vida, morreu FROM castle_monsters WHERE campaign_id = ? AND ala = ?');
            $q->execute([$h['campaign_id'], $n]);
            $linhas = [];
            foreach ($q->fetchAll() as $l) $linhas[$l['id']] = $l;
            $grava = $db->prepare('INSERT OR REPLACE INTO castle_monsters (campaign_id, ala, id, x, z, vida, morreu) VALUES (?, ?, ?, ?, ?, ?, ?)');
            $monstros = $in['monstros'] ?? [];
            if (!is_array($monstros) || count($monstros) > 200) throw new ApiError('Monstros inválidos.');
            foreach ($monstros as $m) {
                $id = is_array($m) ? ($m['id'] ?? null) : null;
                if (!is_string($id) || !isset($def[$id])) continue;
                if (!$num($m['x'] ?? null) || !$num($m['z'] ?? null) || !is_int($m['vida'] ?? null)) continue;
                if (isset($linhas[$id]) && $linhas[$id]['vida'] <= 0) continue;
                $x = max(0, min($ala->largura(), $m['x'])); $z = max(0, min($ala->altura(), $m['z']));
                $vida = max(0, min($def[$id]['vida'], $m['vida']));
                $morreu = $vida <= 0 ? $relogio : null;
                $grava->execute([$h['campaign_id'], $n, $id, $x, $z, $vida, $morreu]);
                $linhas[$id] = ['id' => $id, 'x' => $x, 'z' => $z, 'vida' => $vida, 'morreu' => $morreu];
            }

            // renascer: morto há tempo bastante de jogo nesta ala, e nenhum herói perto da casa de origem
            $perto = array_filter($s['pos'], fn($p) => $p['ala'] === $n && $p['t'] > time() - self::VISTO_HA);
            $apaga = $db->prepare('DELETE FROM castle_monsters WHERE campaign_id = ? AND ala = ? AND id = ?');
            foreach ($linhas as $id => $l) {
                if ($l['vida'] > 0 || $relogio - $l['morreu'] < $t['renascer']) continue;
                $o = $def[$id] ?? null;
                if ($o && array_filter($perto, fn($p) => hypot($p['x'] - $o['x'], $p['z'] - $o['z']) < $t['renascerLonge'])) continue;
                $apaga->execute([$h['campaign_id'], $n, $id]);
                unset($linhas[$id]);
            }

            $db->prepare('UPDATE campaigns SET state = ?, acesso = ? WHERE id = ?')->execute([json_encode($s), time(), $h['campaign_id']]);
            return [
                'monstros' => array_values(array_map(fn($l) => ['id' => $l['id'], 'x' => (float) $l['x'], 'z' => (float) $l['z'], 'vida' => (int) $l['vida']], $linhas)),
                'grupo' => ['abertas' => $s['abertas'], 'acesos' => $s['acesos'], 'guardioes' => $s['guardioes']],
            ];
        });
    }
}
