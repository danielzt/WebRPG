<?php
/**
 * Arena dos Desafios (docs/alas/ala1000-arena.md): ondas de monstros já vencidos, com chefe em toda onda.
 * Uma arena por campanha, em campaigns.state['arena']. O servidor monta a onda (sem sorteio) pelos heróis que estão lá
 * dentro, solta os monstros em levas e passa para a próxima quando todos caem. A vida de cada um é somada em
 * castle_monsters (ala 1000), como nas outras alas. Os números ficam em tabelas.php, bloco 'arena'.
 */
final class Arena
{
    const ALA = 1000;
    const SUMIU_HA = 30; // s sem consultar: o herói não está mais na arena
    const CHEGANDO = 20; // s depois de começar em que a arena vazia ainda não é apagada (a troca de ala)

    /** Guardiões que o grupo venceu ou de que o herói tem a relíquia. */
    public static function vencidos(array $ficha, array $s): array
    {
        return array_values(array_unique([...($s['guardioes'] ?? []), ...($ficha['reliquias'] ?? [])]));
    }

    /** Quem dá para desafiar: a mesma regra do Livro dos Monstros (vistoMonstro e vistoGuardiao em livros.js). */
    public static function disponiveis(array $ficha, array $s): array
    {
        $t = Campanhas::tabelas();
        $vencidos = self::vencidos($ficha, $s);
        $moradas = Campanhas::moradas();
        $monstros = [];
        foreach ($t['monstros'] as $k => $m) {
            if (empty($m['velocidade'])) continue; // o que não anda (tentáculo) não entra
            $visto = ($ficha['contas'][$k] ?? 0) > 0;
            foreach ($moradas['guardioes'] as $g => $ala) if (in_array($g, $vencidos, true) && in_array($ala, $moradas['monstros'][$k] ?? [], true)) $visto = true;
            if ($visto) $monstros[] = $k;
        }
        return ['monstros' => $monstros, 'chefes' => array_values(array_intersect(array_keys($t['guardioes']), $vencidos))];
    }

    /** POST arena: { token, op: 'comecar', dificuldade, monstros: [], chefes: [] }. */
    public static function pedido(PDO $db, array $in): array
    {
        $h = Campanhas::pelaChave($db, $in);
        if ($h['campaign_id'] === null) throw new ApiError('Escolha um mundo para este herói.', 409);
        if (($in['op'] ?? null) !== 'comecar') throw new ApiError('Pedido inválido.');
        $t = Campanhas::tabelas()['arena'];
        $dif = $in['dificuldade'] ?? null;
        if (!is_string($dif) || !isset($t['dificuldades'][$dif])) throw new ApiError('Escolha a dificuldade.');

        return Db::tx($db, function () use ($db, $in, $h, $t, $dif) {
            $q = $db->prepare('SELECT state FROM campaigns WHERE id = ?');
            $q->execute([$h['campaign_id']]);
            $s = json_decode($q->fetchColumn() ?: '{}', true) ?: [];
            $ficha = json_decode($h['ficha'], true);
            if (!in_array($t['libera'], self::vencidos($ficha, $s), true)) throw new ApiError('A arena abre depois de vencer o Rei das Gosmas.');
            // outro herói já abriu: entra na mesma
            if (isset($s['arena']) && $s['arena']['estado'] !== 'vencida' && !self::abandonada($s['arena'], self::dentro($s, (string) $h['id']), time())) return ['andamento' => true];
            $pode = self::disponiveis($ficha, $s);
            $escolha = function (string $k) use ($in, $pode): array {
                $v = is_array($in[$k] ?? null) ? array_values(array_intersect($pode[$k], $in[$k])) : [];
                return $v ?: throw new ApiError($k === 'chefes' ? 'Escolha um chefe que você já venceu.' : 'Escolha um monstro que você já venceu.');
            };
            $s['arena'] = ['rodada' => ($s['arenaN'] ?? 0) + 1, 'estado' => 'espera', 'dificuldade' => $dif,
                'tipos' => $escolha('monstros'), 'chefes' => $escolha('chefes'), 'onda' => 0, 'total' => $t['dificuldades'][$dif]['ondas'],
                'inicio' => time(), 'lista' => [], 'liberados' => 0, 'levaT' => 0, 'restam' => 0, 'dono' => $h['nome']];
            $s['arenaN'] = $s['arena']['rodada'];
            $db->prepare('DELETE FROM castle_monsters WHERE campaign_id = ? AND ala = ?')->execute([$h['campaign_id'], self::ALA]);
            $db->prepare('UPDATE campaigns SET state = ? WHERE id = ?')->execute([json_encode($s), $h['campaign_id']]);
            return ['ok' => true];
        });
    }

    /** Os heróis que estão na arena agora (id => posição), sem contar $fora. */
    public static function dentro(array $s, ?string $fora = null): array
    {
        return array_filter($s['pos'] ?? [], fn($p, $id) => (string) $id !== $fora && $p['ala'] === self::ALA && $p['t'] > time() - self::SUMIU_HA, ARRAY_FILTER_USE_BOTH);
    }

    /** Ninguém lá dentro (passado o tempo de chegar), ou todos caídos: acabou. */
    public static function abandonada(array $a, array $dentro, int $agora): bool
    {
        if (!$dentro) return $agora - $a['inicio'] > ($a['estado'] === 'espera' ? self::CHEGANDO : 3);
        return $a['estado'] !== 'vencida' && !array_filter($dentro, fn($p) => ($p['vida'] ?? 0) > 0);
    }

    /**
     * A onda $n para os heróis $dentro: nível médio do grupo mais a dificuldade, chefes primeiro (toda onda tem pelo menos um),
     * tipos e pontos de nascer em rodízio. $pontos: os objetos 'nascer' da ala.
     */
    public static function onda(array $a, int $n, array $dentro, array $pontos): array
    {
        $tab = Campanhas::tabelas();
        $t = $tab['arena'];
        $d = $t['dificuldades'][$a['dificuldade']];
        $herois = max(1, min($tab['grupo']['max'], count($dentro)));
        $media = $dentro ? array_sum(array_map(fn($p) => max(1, $p['nivel'] ?? 1), $dentro)) / count($dentro) : 1;
        $nivel = max(1, min($tab['heroi']['nivelAgora'], (int) round($media) + $d['nivel']));
        $maisDano = $t['forcaPorHeroi'] ** ($herois - 1); // caídos também contam
        $maisVida = $d['vida'] * $maisDano;
        $porNivel = fn(array $p) => $p[0] + $p[1] * $nivel;

        $deChefe = array_values(array_filter($pontos, fn($o) => in_array('chefe', $o['flags'], true)));
        $comuns = array_values(array_filter($pontos, fn($o) => !in_array('chefe', $o['flags'], true))) ?: $deChefe;
        $chefes = min($t['chefesMax'], 1 + intdiv($n - 1, $t['chefesCada']) + intdiv($herois - 1, $t['chefesHerois']));
        $quantos = (int) round(($t['quantos']['base'] + $t['quantos']['porOnda'] * ($n - 1)) * $d['quantidade']) * $herois;

        $lista = [];
        $poe = function (array $ponto, int $i, array $m) use (&$lista, $a, $n, $nivel) {
            $lista[] = $m + ['id' => "r{$a['rodada']}o$n:$i", 'nivel' => $nivel,
                'x' => $ponto['x'] + 0.5 + (($i % 3) - 1) * 0.25, 'z' => $ponto['y'] + 0.5 + ((intdiv($i, 3) % 3) - 1) * 0.25];
        };
        for ($i = 0; $i < $chefes; $i++) {
            $c = $a['chefes'][($n - 1 + $i) % count($a['chefes'])];
            $poe($deChefe[($n - 1 + $i) % count($deChefe)], $i, ['tipo' => $c, 'chefe' => true,
                'vida' => (int) round($porNivel($t['chefe']['vida']) * $maisVida), 'dano' => round($porNivel($t['chefe']['dano']) * $maisDano, 1)]);
        }
        for ($i = 0; $i < $quantos; $i++) {
            $tipo = $a['tipos'][($n - 1 + $i) % count($a['tipos'])];
            $m = $tab['monstros'][$tipo];
            $poe($comuns[($i + $n) % count($comuns)], $chefes + $i, ['tipo' => $tipo,
                'vida' => (int) round($porNivel($m['vida']) * $maisVida), 'dano' => round($porNivel($m['dano']) * $maisDano, 1)]);
        }
        return $lista;
    }

    /** As definições dos monstros soltos, no formato que Mundo::consultar confere (a vida já vem pronta: 'fixo'). */
    public static function defs(array $a): array
    {
        $def = [];
        foreach (array_slice($a['lista'], 0, $a['liberados']) as $m) $def[$m['id']] = ['x' => $m['x'], 'z' => $m['z'], 'vida' => $m['vida'], 'fixo' => true];
        return $def;
    }

    /**
     * Anda o relógio da arena depois dos danos: começa a primeira onda, solta a próxima leva e, com a onda toda no chão,
     * começa a seguinte na hora (ou vence). $linhas: castle_monsters da ala 1000. Devolve true se a onda mudou.
     */
    public static function avancar(array &$a, array $linhas, array $dentro, array $pontos, float $agora): bool
    {
        $tab = Campanhas::tabelas();
        $t = $tab['arena'];
        if ($a['estado'] === 'vencida' || !$dentro) return false;
        $mudou = false;
        if ($a['estado'] === 'espera') {
            if ($agora - $a['inicio'] < $t['espera']) return false;
            $a['estado'] = 'ondas';
            $mudou = true;
        }
        $vivos = 0;
        foreach (array_slice($a['lista'], 0, $a['liberados']) as $m) if (($linhas[$m['id']]['vida'] ?? 1) > 0) $vivos++;
        if ($mudou || ($vivos === 0 && $a['liberados'] >= count($a['lista']))) {
            if ($a['onda'] >= $a['total']) { $a['estado'] = 'vencida'; $a['restam'] = 0; return true; }
            $a['onda']++;
            $a['lista'] = self::onda($a, $a['onda'], $dentro, $pontos);
            $a['liberados'] = 0; $a['levaT'] = 0; $vivos = 0;
            $mudou = true;
        }
        $herois = max(1, count($dentro));
        $max = min($t['maxVivos']['max'], $t['maxVivos']['base'] + $t['maxVivos']['porHeroi'] * ($herois - 1));
        $falta = count($a['lista']) - $a['liberados'];
        if ($falta > 0 && $vivos < $max && $agora - $a['levaT'] >= $t['levaCada']) {
            $solta = min($mudou ? $t['primeiraLeva'] : $t['leva'], $falta, $max - $vivos);
            $a['liberados'] += $solta;
            $a['levaT'] = $agora;
            $vivos += $solta;
        }
        $a['restam'] = $vivos + count($a['lista']) - $a['liberados'];
        return $mudou;
    }

    /** O que o aparelho recebe. Com $lista, os monstros soltos (só quem está na arena precisa). */
    public static function publico(?array $a, bool $lista): ?array
    {
        if (!$a) return null;
        $r = ['rodada' => $a['rodada'], 'estado' => $a['estado'], 'onda' => $a['onda'], 'total' => $a['total'], 'dificuldade' => $a['dificuldade'],
            'dono' => $a['dono'], 'restam' => $a['restam'], 'falta' => max(0, Campanhas::tabelas()['arena']['espera'] - (time() - $a['inicio']))];
        if ($lista) $r['lista'] = array_slice($a['lista'], 0, $a['liberados']);
        return $r;
    }

    /** Quem recarrega na arena que acabou (ou caído) volta para a Vila. Devolve a ficha corrigida, ou null se não precisa. */
    public static function voltar(array $ficha, array $s): ?array
    {
        if (($ficha['ala'] ?? null) !== self::ALA || (isset($s['arena']) && ($ficha['vida'] ?? 1) !== 0)) return null;
        $ficha['ala'] = 0; $ficha['pos'] = null;
        return $ficha;
    }
}
