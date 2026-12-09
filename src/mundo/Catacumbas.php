<?php
/**
 * Catacumbas (depois do fim): andares sem fim, montados ao acaso com uma semente por andar, para todo o grupo ver o
 * mesmo. O andar K é a "ala" 6 + K (os monstros e o progresso de cada andar ficam separados, como numa ala).
 * Cada andar: salas ligadas por corredores; a primeira é segura, com o santuário e a escada de volta à Vila; a mais
 * longe tem a escada para o próximo andar. Monstros mais fortes e em maior número a cada andar.
 */
final class Catacumbas
{
    const PRIMEIRA = 7;          // número da ala do andar 1
    const ULTIMA = 999;          // o andar mais fundo; de 1001 em diante são as alas do Ato 2
    const VOLTA = '41,9';
    const DESAFIO = 998;         // a ala do Desafio da Semana (o andar 992 nunca é alcançado)
    const CHEFE_CADA = 5;        // a cada tantos andares, o covil de uma Sombra (a ficha dela: Campanhas::guardiao)       // onde se chega na Vila, junto da porta das Catacumbas
    /** O tema do andar gira com ele: piso, parede, luz e a cor dos monstros (as alas da história). */
    const TEMAS = [
        ['pedra:#7A7484:#8A8494', 'pedra:#5A5664', 'quente:.55', '#8AA07A', 'pedra:2.5'],
        ['lajota:#8A6A50:#A0805E', 'tijolo:#7A5A44', 'quente:.6', '#C98A4A', 'vigas:2.5'],
        ['tabua:#4A3A2A:#5A4A34', 'madeira:#5A4030', 'quente:.55', '#4A6FA5', 'abobada:3'],
        ['terra:#5A4A34:#4A3A2A', 'caverna:#5A4A44', 'quente:.55', '#A55D45', 'abobada:3'],
        ['marmore:#8C7A9A:#6A5A7A', 'marmore:#7A6A8A', 'quente:.6', '#8C6F9A', 'abobada:4'],
    ];
    const MONSTROS = ['rato', 'gosma', 'morcego', 'aranha', 'goblin', 'golem', 'livro', 'sombra', 'armadura-viva'];

    public static function andar(int $ala): int { return $ala - self::PRIMEIRA + 1; }

    /** A planta do andar: grade, salas [x, y, l, a] e a chegada (centro da primeira sala). */
    private static function planta(int $andar, ?int $semente = null): array
    {
        mt_srand($semente ?? $andar * 7919 + 13);
        $L = 40 + 2 * min($andar, 10); $A = 30 + min($andar, 10);
        $g = array_fill(0, $A, str_repeat('#', $L));
        $salas = [];
        for ($tenta = 0; count($salas) < 6 + min(intdiv($andar, 3), 4) && $tenta < 400; $tenta++) {
            $l = mt_rand(5, 9); $a = mt_rand(4, 7); $x = mt_rand(2, $L - $l - 3); $y = mt_rand(2, $A - $a - 3);
            $bate = false;
            foreach ($salas as [$sx, $sy, $sl, $sa]) if ($x < $sx + $sl + 2 && $sx < $x + $l + 2 && $y < $sy + $sa + 2 && $sy < $y + $a + 2) $bate = true;
            if (!$bate) $salas[] = [$x, $y, $l, $a];
        }
        usort($salas, fn($p, $q) => $p[0] <=> $q[0]); // da esquerda para a direita: a última fica longe da primeira
        $cava = function (int $x, int $y) use (&$g) { $g[$y][$x] = '.'; };
        foreach ($salas as [$x, $y, $l, $a]) for ($j = $y; $j < $y + $a; $j++) for ($i = $x; $i < $x + $l; $i++) $cava($i, $j);
        $centro = fn($s) => [$s[0] + intdiv($s[2], 2), $s[1] + intdiv($s[3], 2)];
        for ($k = 1; $k < count($salas); $k++) { // corredor em L entre salas vizinhas
            [$x1, $y1] = $centro($salas[$k - 1]); [$x2, $y2] = $centro($salas[$k]);
            if (mt_rand(0, 1)) { for ($i = min($x1, $x2); $i <= max($x1, $x2); $i++) $cava($i, $y1); for ($j = min($y1, $y2); $j <= max($y1, $y2); $j++) $cava($x2, $j); }
            else { for ($j = min($y1, $y2); $j <= max($y1, $y2); $j++) $cava($x1, $j); for ($i = min($x1, $x2); $i <= max($x1, $x2); $i++) $cava($i, $y2); }
        }
        return [$g, $salas, $centro($salas[0])];
    }

    /** O texto do andar, no formato das alas (docs/alas/formato.md). A ala 998 é o Desafio da Semana. */
    public static function texto(int $ala): string
    {
        if ($ala === self::DESAFIO) return self::desafio();
        $andar = self::andar($ala);
        // a cada CHEFE_CADA andares, o covil de uma Sombra; nos outros, alguns andares especiais pela conta do andar
        $tipo = $andar % self::CHEFE_CADA === 0 ? 'chefe' : ([3 => 'tesouro', 5 => 'escuro', 6 => 'bando'][$andar % 7] ?? 'comum');
        $prox = $ala + 1 === self::DESAFIO ? null : self::planta($andar + 1)[2]; // a chegada do próximo andar
        return self::montar($ala, $andar, self::planta($andar), $prox, $tipo, $tipo === 'chefe' ? "sombrio-$andar" : null, 15 + $andar, "Catacumbas, andar $andar", $andar * 104729 + 7);
    }

    /** A semana do ano (ISO), que escolhe o Desafio da Semana: igual para todos até segunda-feira. */
    public static function semana(?int $agora = null): int { return (int) date('oW', $agora ?? time()); }

    /** O Desafio da Semana: um andar fundo, montado pela semana, com uma Sombra no fim e o tempo no placar. */
    private static function desafio(): string
    {
        $s = self::semana();
        $andar = 20 + $s % 10;
        $tipos = ['comum', 'tesouro', 'escuro', 'bando'];
        return self::montar(self::DESAFIO, $andar, self::planta($andar, $s * 6151 + 97), null, $tipos[$s % 4], "desafio-$s", 28, 'Desafio da Semana', $s * 104729 + 11);
    }

    /**
     * Monta o texto de um andar: escadas, santuário, tochas, monstros, baús e enfeites; tipo é comum, tesouro (mais baús, monstros
     * mais fortes), escuro (quase sem luz), bando (só gosmas e ratos, muitos) ou chefe (o covil de uma Sombra na última sala).
     */
    private static function montar(int $ala, int $andar, array $planta, ?array $prox, string $tipo, ?string $guardiao, int $nivel, string $nome, int $semente): string
    {
        [$g, $salas, [$cx, $cy]] = $planta;
        mt_srand($semente);
        $A = count($g); $L = strlen($g[0]);
        $objs = [];
        $livre = function ($x, $y) use (&$g, &$objs) { return $g[$y][$x] === '.' && !isset($objs["$x,$y"]); };
        // escadas: na parede de cima da primeira sala (volta à Vila) e da última (desce)
        $escada = function (array $s) use (&$g) {
            for ($i = $s[0] + 1; $i < $s[0] + $s[2] - 1; $i++) if ($g[$s[1] - 1][$i] === '#' && $g[$s[1] - 1][$i + 1] === '#' && $g[$s[1] - 2][$i] === '#') { $g[$s[1] - 1][$i] = 'X'; return [$i, $s[1] - 1]; }
            return null;
        };
        $sobe = $escada($salas[0]);
        $desce = $prox ? $escada($salas[count($salas) - 1]) : null;
        [$vx, $vy] = explode(',', self::VOLTA);
        $linhas = [];
        if ($sobe) $linhas[] = "saida {$sobe[0]},{$sobe[1]} ala=0 chegada=$vx,$vy olha=oeste";
        if ($desce) $linhas[] = "saida {$desce[0]},{$desce[1]} ala=" . ($ala + 1) . " chegada={$prox[0]},{$prox[1]} olha=norte";
        $s0 = $salas[0];
        $santo = [$s0[0], $s0[1] + $s0[3] - 1];
        $linhas[] = "santuario {$santo[0]},{$santo[1]}"; $objs["{$santo[0]},{$santo[1]}"] = 1; $objs["$cx,$cy"] = 1;
        // tochas nas paredes das salas (no andar escuro, só na primeira)
        foreach ($salas as $i => [$x, $y, $l, $a]) {
            if ($tipo === 'escuro' && $i > 0) continue;
            foreach ([[$x - 1, $y + intdiv($a, 2)], [$x + $l, $y + intdiv($a, 2)]] as [$tx, $ty]) if ($g[$ty][$tx] === '#') $g[$ty][$tx] = 't';
        }
        // o covil da Sombra: a última sala; ela fica no meio, e um baú raro aparece quando cai
        $covil = '';
        if ($guardiao) {
            $sc = $salas[count($salas) - 1];
            [$gx, $gy] = [$sc[0] + intdiv($sc[2], 2), $sc[1] + intdiv($sc[3], 2)];
            if ($livre($gx, $gy)) { $linhas[] = "guardiao $guardiao $gx,$gy arena=b"; $objs["$gx,$gy"] = 1; }
            if ($livre($gx + 1, $gy + 1)) { $linhas[] = 'bau ' . ($gx + 1) . ',' . ($gy + 1) . " raro depois=$guardiao"; $objs[($gx + 1) . ',' . ($gy + 1)] = 1; }
            $covil = "b {$sc[0]},{$sc[1]} {$sc[2]}x{$sc[3]} nome=\"Covil da Sombra\" luz=fria:.5\n";
        }
        // monstros, baús e enfeites nas outras salas (fora o covil)
        $tipos = $tipo === 'bando' ? ['gosma', 'rato'] : array_slice(self::MONSTROS, 0, min(count(self::MONSTROS), 4 + $andar));
        $n = $tipo === 'bando' ? min(20, intdiv((4 + $andar) * 3, 2)) : min(4 + $andar, 14);
        if ($tipo === 'tesouro') $nivel += 2;
        $outras = array_slice($salas, 1, $guardiao ? -1 : null);
        if (!$outras) $outras = array_slice($salas, 1);
        $ponto = function () use ($outras, $livre, $santo) {
            for ($t = 0; $t < 50; $t++) {
                [$x, $y, $l, $a] = $outras[mt_rand(0, count($outras) - 1)];
                $px = mt_rand($x, $x + $l - 1); $py = mt_rand($y, $y + $a - 1);
                if ($livre($px, $py) && hypot($px - $santo[0], $py - $santo[1]) >= 7) return [$px, $py];
            }
            return null;
        };
        for ($i = 0; $i < $n; $i++) if ($p = $ponto()) {
            $tm = $tipos[mt_rand(0, count($tipos) - 1)];
            $linhas[] = "monstro $tm {$p[0]},{$p[1]} grupo=m$i nivel=" . ($nivel + mt_rand(0, 2)); $objs["{$p[0]},{$p[1]}"] = 1;
        }
        $baus = $tipo === 'tesouro' ? 6 : 3;
        for ($i = 0; $i < $baus; $i++) if ($p = $ponto()) { $linhas[] = 'bau ' . "{$p[0]},{$p[1]} " . (($i === 0 && $andar % 5 === 0) || ($tipo === 'tesouro' && $i < 2) ? 'raro' : 'comum'); $objs["{$p[0]},{$p[1]}"] = 1; }
        foreach (['ossos-de-peixe', 'teia', 'pedras', 'vela', 'caixa', 'teia'] as $e) if ($p = $ponto()) { $linhas[] = "decor $e {$p[0]},{$p[1]}"; $objs["{$p[0]},{$p[1]}"] = 1; }
        [$piso, $parede, $luz, $cor, $teto] = self::TEMAS[($andar - 1) % count(self::TEMAS)];
        $nevoa = '#140C0A:.06';
        if ($tipo === 'escuro') { $luz = 'quente:.18'; $nevoa = '#050302:.22'; }
        $objetivo = [
            'comum' => "Andar $andar das Catacumbas: ache a escada que desce (o arco claro na parede).",
            'tesouro' => "Andar $andar: a Câmara do Tesouro! Muitos baús e monstros mais fortes. A escada que desce é o arco claro.",
            'escuro' => "Andar $andar: o andar escuro, quase sem tochas. Ache a escada que desce (o arco claro na parede).",
            'bando' => "Andar $andar: o andar do bando, cheio de gosmas e ratos. Ache a escada que desce.",
            'chefe' => "Andar $andar: o covil de uma Sombra. Vença-a e desça.",
        ][$tipo];
        if ($ala === self::DESAFIO) $objetivo = 'Desafio da Semana: vença a Sombra do fundo do andar o mais rápido que puder. O tempo vai para o placar da taverna.';
        $sl = $s0[2]; $sa = $s0[3];
        return "[ala]\nnumero = $ala\nnome = $nome\ntamanho = {$L}x{$A}\ncor = $cor\nnivel = $nivel\n"
            . "chegada = $cx,$cy\nolhar = norte\nobjetivo = $objetivo\nmusica = catacumbas\n\n"
            . "[mapa]\n" . implode("\n", $g) . "\n\n[salas]\n"
            . "c 0,0 {$L}x{$A} nome=\"Catacumbas\" piso=$piso parede=$parede teto=$teto luz=$luz nevoa=$nevoa\n"
            . $covil
            . "a {$s0[0]},{$s0[1]} {$sl}x{$sa} nome=\"Escada das Catacumbas\" segura\n\n[objetos]\n" . implode("\n", $linhas) . "\n";
    }
}
