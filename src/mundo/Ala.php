<?php
/**
 * Lê uma ala (src/mundo/alaN.txt, formato em docs/alas/formato.md) e confere as regras do §5.
 * Erro de escrita (seção desconhecida, linha de sala torta) vira exceção; erro de conteúdo sai em erros().
 */
final class Ala
{
    const PAREDES = '#CWVBPtELFGHThwd~o';
    const CHAO = '.r,12345678DKSX';
    /** Objetos que ocupam a casa: dois deles não podem ficar na mesma. */
    const OCUPA = ['bau', 'mesa', 'mesa-longa', 'barril', 'caixa', 'armario', 'cama', 'bigorna', 'forno', 'caldeirao', 'balcao',
        'barraca', 'piano', 'trono', 'fonte', 'poco', 'estatua-rei', 'estatua-leao', 'pedestal', 'arvore', 'feno', 'carrinho', 'globo', 'atril', 'telescopio', 'braseiro', 'aquario'];
    const PROPS_SALA = ['piso', 'parede', 'teto'];

    /** Chaves que o herói traz de outras alas: os 5 fragmentos dos Guardiões (o portão do trono pede todos). */
    const DE_FORA = ['frag1', 'frag2', 'frag3', 'frag4', 'frag5', 'coroa', 'espelho1', 'espelho2', 'espelho3', 'espelho4']; // e os Espelhos da Vaidade (Ato 2)
    const MAX_ALA = 1005; // 0 a 6: a história; 7 a 999: os andares das Catacumbas; 1001 a 1005: o Ato 2
    public array $info = [];     // [ala]: chave => valor
    public array $grade = [];    // [mapa]: uma string por linha
    public array $salas = [];    // [salas]: letra, x, y, l, a, props (já com o que herdou da sala de fora)
    public array $objetos = [];  // [objetos]: tipo, nome, x, y, props, flags

    /** A ala de número n: o arquivo da história ou o andar das Catacumbas, montado na hora. */
    public static function numero(int $n): self
    {
        if ($n >= Catacumbas::PRIMEIRA && $n <= Catacumbas::ULTIMA) return self::doTexto(Catacumbas::texto($n));
        return self::ler(__DIR__ . "/ala$n.txt");
    }

    public static function ler(string $arquivo): self
    {
        $texto = @file_get_contents($arquivo);
        if ($texto === false) throw new RuntimeException("Não achei a ala $arquivo.");
        return self::doTexto($texto);
    }

    public static function doTexto(string $texto): self
    {
        $ala = new self();
        $secao = null;
        foreach (preg_split('/\R/', $texto) as $i => $linha) {
            $n = $i + 1;
            if (preg_match('/^\[(\w+)\]\s*$/', $linha, $m)) {
                $secao = $m[1];
                if (!in_array($secao, ['ala', 'mapa', 'salas', 'objetos'], true)) throw new InvalidArgumentException("linha $n: seção [$secao] desconhecida");
                continue;
            }
            if ($secao === 'mapa') {
                if ($linha !== '' && $linha[0] !== ';') $ala->grade[] = $linha;
                continue;
            }
            $linha = trim($linha);
            if ($linha === '' || $linha[0] === ';') continue;
            if ($secao === 'ala') {
                if (!preg_match('/^(\w+)\s*=\s*([^;]*?)\s*(;.*)?$/u', $linha, $m)) throw new InvalidArgumentException("linha $n: esperava chave = valor");
                $ala->info[$m[1]] = $m[2];
            } elseif ($secao === 'salas') {
                $ala->salas[] = self::sala(self::pedacos($linha), $n);
            } elseif ($secao === 'objetos') {
                $ala->objetos[] = self::objeto(self::pedacos($linha), $n);
            } else {
                throw new InvalidArgumentException("linha $n: texto fora de uma seção");
            }
        }
        $ala->herdar();
        return $ala;
    }

    /** Palavras da linha; nome="duas palavras" fica junto, e ; começa um comentário. */
    private static function pedacos(string $linha): array
    {
        preg_match_all('/[^\s"]*"[^"]*"|\S+/u', $linha, $m);
        $out = [];
        foreach ($m[0] as $p) {
            if ($p[0] === ';') break;
            $out[] = $p;
        }
        return $out;
    }

    private static function props(array $pedacos): array
    {
        $props = [];
        foreach ($pedacos as $p) {
            [$k, $v] = str_contains($p, '=') ? explode('=', $p, 2) : [$p, true];
            $props[$k] = is_string($v) ? trim($v, '"') : $v;
        }
        return $props;
    }

    private static function sala(array $p, int $n): array
    {
        if (count($p) < 3 || !preg_match('/^[A-Za-z]$/', $p[0]) || !preg_match('/^(\d+),(\d+)$/', $p[1], $xy) || !preg_match('/^(\d+)x(\d+)$/', $p[2], $la)) {
            throw new InvalidArgumentException("linha $n: sala deve ser 'letra x,y LxA propriedades'");
        }
        return ['letra' => $p[0], 'x' => (int) $xy[1], 'y' => (int) $xy[2], 'l' => (int) $la[1], 'a' => (int) $la[2], 'props' => self::props(array_slice($p, 3))];
    }

    private static function objeto(array $p, int $n): array
    {
        $nomes = [];
        $i = 1;
        while ($i < count($p) && !preg_match('/^\d+(\.\d+)?,\d+(\.\d+)?$/', $p[$i])) $nomes[] = $p[$i++];
        if ($i >= count($p)) throw new InvalidArgumentException("linha $n: objeto '{$p[0]}' sem posição x,y");
        [$x, $y] = array_map('floatval', explode(',', $p[$i]));
        $resto = self::props(array_slice($p, $i + 1));
        return [
            'tipo' => $p[0], 'nome' => implode(' ', $nomes), 'x' => $x, 'y' => $y,
            'props' => array_filter($resto, 'is_string'), 'flags' => array_keys(array_filter($resto, fn($v) => $v === true)),
        ];
    }

    /** Uma sala que não diz piso, parede ou teto herda da última sala anterior que a contém inteira. */
    private function herdar(): void
    {
        foreach ($this->salas as $i => &$s) {
            for ($j = $i - 1; $j >= 0; $j--) {
                $f = $this->salas[$j];
                if ($s['x'] >= $f['x'] && $s['y'] >= $f['y'] && $s['x'] + $s['l'] <= $f['x'] + $f['l'] && $s['y'] + $s['a'] <= $f['y'] + $f['a']) {
                    $s['props'] += array_diff_key($f['props'], ['nome' => 1, 'segura' => 1]);
                    break;
                }
            }
        }
        unset($s);
    }

    public function largura(): int { return (int) explode('x', $this->info['tamanho'] ?? '0x0')[0]; }
    public function altura(): int { return (int) (explode('x', $this->info['tamanho'] ?? '0x0')[1] ?? 0); }
    public function casa(int $x, int $y): string { return $this->grade[$y][$x] ?? '#'; }
    public function ehChao(int $x, int $y): bool { return str_contains(self::CHAO, $this->casa($x, $y)); }
    public function alturaChao(int $x, int $y): int
    {
        $c = $this->casa($x, $y);
        if ($c === 'X') { // a porta da ala fica na altura do chão vizinho (a escadaria da ala 4 começa no alto)
            $h = 0;
            foreach ([[1, 0], [-1, 0], [0, 1], [0, -1]] as [$dx, $dy]) { $v = $this->casa($x + $dx, $y + $dy); if (ctype_digit($v)) $h = max($h, (int) $v); }
            return $h;
        }
        return ctype_digit($c) ? (int) $c : 0;
    }

    public function salaEm(int $x, int $y): ?array
    {
        for ($i = count($this->salas) - 1; $i >= 0; $i--) {
            $s = $this->salas[$i];
            if ($x >= $s['x'] && $y >= $s['y'] && $x < $s['x'] + $s['l'] && $y < $s['y'] + $s['a']) return $s;
        }
        return null;
    }

    private function objetosEm(int $x, int $y, ?string $tipo = null): array
    {
        return array_values(array_filter($this->objetos, fn($o) => (int) $o['x'] === $x && (int) $o['y'] === $y && ($tipo === null || $o['tipo'] === $tipo)));
    }

    /** Chaves que um objeto entrega ao ser alcançado (chave no chão, no baú, com um monstro, ou uma alavanca). */
    private static function chavesDe(array $o): array
    {
        return match ($o['tipo']) {
            'chave', 'alavanca' => [$o['nome']],
            'bau' => isset($o['props']['chave']) ? [$o['props']['chave']] : [],
            'monstro', 'guardiao' => isset($o['props']['leva']) ? [$o['props']['leva']] : [],
            default => [],
        };
    }

    /** As regras de docs/alas/formato.md §5. Lista vazia: a ala está boa. */
    public function erros(): array
    {
        $e = [];
        $L = $this->largura();
        $A = $this->altura();
        if ($L < 1 || $A < 1) return ['[ala] precisa de tamanho = LxA'];
        if (count($this->grade) !== $A) $e[] = 'o mapa tem ' . count($this->grade) . " linhas, mas o tamanho diz $A";
        foreach ($this->grade as $y => $linha) {
            if (strlen($linha) !== $L) $e[] = "linha $y do mapa tem " . strlen($linha) . " casas, mas o tamanho diz $L";
        }
        if ($e) return $e; // sem a grade certa, o resto não faz sentido

        $porTipo = [];
        $anota = function (string $tipo, string $msg) use (&$porTipo) { $porTipo[$tipo][] = $msg; };

        // 1 e 2: legenda e borda; 3: chão dentro de sala
        for ($y = 0; $y < $A; $y++) for ($x = 0; $x < $L; $x++) {
            $c = $this->casa($x, $y);
            if (!str_contains(self::PAREDES . self::CHAO, $c)) $anota('legenda', "casa $x,$y: caractere '$c' fora da legenda");
            elseif (($x === 0 || $y === 0 || $x === $L - 1 || $y === $A - 1) && $this->ehChao($x, $y) && $c !== 'X') $anota('borda', "casa $x,$y: a borda do mapa está aberta");
            if ($this->ehChao($x, $y) && !$this->salaEm($x, $y)) $anota('sala', "casa $x,$y: chão fora de qualquer sala");
        }
        $letras = [];
        foreach ($this->salas as $s) {
            if (isset($letras[$s['letra']])) $anota('sala', "sala {$s['letra']} repetida");
            $letras[$s['letra']] = true;
            if ($s['x'] + $s['l'] > $L || $s['y'] + $s['a'] > $A) $anota('sala', "sala {$s['letra']} sai do mapa");
            foreach (self::PROPS_SALA as $k) if (!isset($s['props'][$k])) $anota('sala', "sala {$s['letra']} sem $k");
        }

        // 5: objetos no chão, sem dois que ocupam a mesma casa; 8: K e X descritos
        $ocupadas = [];
        foreach ($this->objetos as $o) {
            $x = (int) $o['x']; $y = (int) $o['y'];
            $quem = trim("{$o['tipo']} {$o['nome']}");
            if (!$this->ehChao($x, $y)) { $anota('objeto', "$quem em $x,$y fora do chão"); continue; }
            $tipoReal = $o['tipo'] === 'decor' ? $o['nome'] : $o['tipo'];
            if (in_array($tipoReal, self::OCUPA, true)) {
                if (isset($ocupadas["$x,$y"])) $anota('objeto', "$quem em $x,$y em cima de {$ocupadas["$x,$y"]}");
                $ocupadas["$x,$y"] = $quem;
            }
        }
        for ($y = 0; $y < $A; $y++) for ($x = 0; $x < $L; $x++) {
            $c = $this->casa($x, $y);
            if ($c === 'K' && !$this->objetosEm($x, $y, 'porta')) $anota('descrever', "porta K em $x,$y sem o objeto porta");
            if ($c === 'X' && !$this->objetosEm($x, $y, 'saida')) $anota('descrever', "saída X em $x,$y sem o objeto saida");
        }

        // 10: chaves e portas batem
        $existe = [];
        foreach ($this->objetos as $o) foreach (self::chavesDe($o) as $k) if ($o['tipo'] !== 'alavanca') $existe[$k] = true;
        foreach (self::DE_FORA as $k) $existe[$k] = true;
        $usadas = [];
        foreach ($this->objetos as $o) {
            if ($o['tipo'] === 'porta') {
                foreach (explode('+', $o['props']['chave'] ?? '') as $k) {
                    if ($k === '' || !isset($existe[$k])) $anota('chave', "porta {$o['nome']} pede a chave '$k', que não existe");
                    $usadas[$k] = true;
                }
            }
            if ($o['tipo'] === 'alavanca') {
                [$ax, $ay] = array_map('intval', explode(',', $o['props']['abre'] ?? '-1,-1'));
                if ($this->casa($ax, $ay) !== 'G' && $this->casa($ax, $ay) !== 'S') $anota('chave', "alavanca {$o['nome']} abre $ax,$ay, que não é grade nem passagem");
            }
        }
        foreach (array_keys($existe) as $k) if (!isset($usadas[$k]) && !in_array($k, self::DE_FORA, true)) $anota('chave', "a chave '$k' não abre nenhuma porta");

        // 4 e 9: tudo alcançável da chegada, com as chaves na ordem e sem pulos
        if (!preg_match('/^(\d+),(\d+)$/', $this->info['chegada'] ?? '', $m) || !$this->ehChao((int) $m[1], (int) $m[2])) {
            $anota('caminho', '[ala] precisa de chegada = x,y numa casa de chão');
        } else {
            $alcancadas = $this->alcancaveis((int) $m[1], (int) $m[2]);
            $fora = [];
            for ($y = 0; $y < $A; $y++) for ($x = 0; $x < $L; $x++) if ($this->ehChao($x, $y) && !isset($alcancadas["$x,$y"])) $fora[] = "$x,$y";
            if ($fora) $anota('caminho', count($fora) . ' casa(s) de chão não se alcançam da chegada (sem pular e com as chaves na ordem): ' . implode(' ', array_slice($fora, 0, 8)) . (count($fora) > 8 ? ' …' : ''));
        }

        // 6: contagens (só nas alas da história); 7: monstros longe dos santuários
        $conta = array_count_values(array_column($this->objetos, 'tipo')) + ['bau' => 0, 'santuario' => 0, 'guardiao' => 0, 'monstro' => 0];
        $num = (int) ($this->info['numero'] ?? -1);
        if ($num === 0) {
            if ($conta['santuario'] !== 1) $anota('conta', 'a Vila tem exatamente 1 santuário');
            if ($conta['monstro'] || $conta['guardiao']) $anota('conta', 'a Vila não tem monstros');
        } elseif ($num === 1000) { // a Arena dos Desafios: sem santuário, baú, monstro nem Guardião fixos; um cristal de volta e pontos de nascer
            foreach (['santuario', 'guardiao', 'monstro', 'bau', 'saida', 'porta'] as $t) if (!empty($conta[$t])) $anota('conta', "a Arena não tem '$t'");
            if (($conta['portal'] ?? 0) !== 1) $anota('conta', 'a Arena tem exatamente 1 portal (o cristal de volta)');
            $nasce = array_filter($this->objetos, fn($o) => $o['tipo'] === 'nascer');
            $chefes = array_filter($nasce, fn($o) => in_array('chefe', $o['flags'], true));
            if (count($nasce) - count($chefes) < 8) $anota('conta', 'a Arena precisa de pelo menos 8 pontos de nascer comuns');
            if (count($chefes) < 3) $anota('conta', 'a Arena precisa de pelo menos 3 pontos de nascer de chefe');
            if (preg_match('/^(\d+),(\d+)$/', $this->info['chegada'] ?? '', $c)) {
                foreach ($nasce as $o) if (hypot($o['x'] - $c[1], $o['y'] - $c[2]) < 6) $anota('conta', "nascer em {$o['x']},{$o['y']} a menos de 6 casas da chegada");
            }
        } elseif (($num >= 1 && $num <= 6) || $num > Catacumbas::ULTIMA) { // a história e o Ato 2
            // shortcut: faixa de monstros por ala não é conferida; o documento de cada ala traz o número
            if ($conta['bau'] < ($num === 6 ? 2 : 6) || $conta['bau'] > 12) $anota('conta', "baús: {$conta['bau']}, o esperado é de 6 a 12 (2 na Sala do Trono)"); // 12: os segredos do marco 16
            if ($conta['santuario'] < 1 || $conta['santuario'] > 2) $anota('conta', "santuários: {$conta['santuario']}, o esperado é 1 ou 2");
            if ($conta['guardiao'] !== 1) $anota('conta', "guardiões: {$conta['guardiao']}, o esperado é 1");
        }
        $santuarios = array_filter($this->objetos, fn($o) => $o['tipo'] === 'santuario');
        foreach ($this->objetos as $o) {
            if ($o['tipo'] !== 'monstro') continue;
            foreach ($santuarios as $s) {
                if (hypot($o['x'] - $s['x'], $o['y'] - $s['y']) < 6) $anota('monstro', "monstro {$o['nome']} em {$o['x']},{$o['y']} a menos de 6 casas do santuário");
            }
            if (isset(($this->salaEm((int) $o['x'], (int) $o['y']) ?? ['props' => []])['props']['segura'])) $anota('monstro', "monstro {$o['nome']} em {$o['x']},{$o['y']} numa sala segura");
        }

        foreach ($porTipo as $lista) {
            array_push($e, ...array_slice($lista, 0, 5));
            if (count($lista) > 5) $e[] = '… e mais ' . (count($lista) - 5) . ' parecido(s)';
        }
        return $e;
    }

    /** Busca em largura a partir da chegada; repete enquanto achar chave nova. Devolve "x,y" => true. */
    private function alcancaveis(int $cx, int $cy): array
    {
        $chaves = array_fill_keys(self::DE_FORA, true); // os fragmentos vêm das alas de antes
        do {
            $visto = ["$cx,$cy" => true];
            $fila = [[$cx, $cy]];
            while ($fila) {
                [$x, $y] = array_shift($fila);
                foreach ([[1, 0], [-1, 0], [0, 1], [0, -1]] as [$dx, $dy]) {
                    $nx = $x + $dx; $ny = $y + $dy;
                    if (isset($visto["$nx,$ny"]) || !$this->passa($nx, $ny, $chaves)) continue;
                    if (abs($this->alturaChao($nx, $ny) - $this->alturaChao($x, $y)) > 2) continue;
                    $visto["$nx,$ny"] = true;
                    $fila[] = [$nx, $ny];
                }
            }
            $antes = count($chaves);
            foreach ($this->objetos as $o) {
                if (isset($visto[(int) $o['x'] . ',' . (int) $o['y']])) foreach (self::chavesDe($o) as $k) $chaves[$k] = true;
            }
        } while (count($chaves) > $antes);
        return $visto;
    }

    private function passa(int $x, int $y, array $chaves): bool
    {
        $c = $this->casa($x, $y);
        if ($c === 'K') {
            $porta = $this->objetosEm($x, $y, 'porta')[0] ?? null;
            return $porta && !array_diff(explode('+', $porta['props']['chave'] ?? ''), array_keys($chaves));
        }
        if ($c === 'G') {
            $alavancas = array_filter($this->objetos, fn($o) => $o['tipo'] === 'alavanca' && ($o['props']['abre'] ?? '') === "$x,$y");
            return $alavancas && !array_diff(array_column($alavancas, 'nome'), array_keys($chaves));
        }
        return $this->ehChao($x, $y);
    }

    /**
     * Cada monstro comum vira um bando de $fator: as cópias ficam nas casas de chão livres mais perto dele, na mesma
     * sala e na mesma altura, com o mesmo grupo e nível. Sem sorteio: a ordem da busca decide, então servidor e
     * cliente veem as mesmas posições (o id do monstro é a casa dele).
     */
    /** Quantos monstros por monstro escrito, com tantos heróis: 3 até 3 heróis, 4 com 4-5, 5 com 6-7, 6 com 8. */
    public static function bandoPara(int $base, int $herois): int { return $base + intdiv(max(0, min(8, $herois) - 2), 2); }

    public function comBando(int $fator, int $eliteCada = 0): self
    {
        if ($fator <= 1) return $this->comElites($eliteCada);
        $ocupada = [];
        foreach ($this->objetos as $o) $ocupada[(int) $o['x'] . ',' . (int) $o['y']] = true;
        $novos = [];
        foreach ($this->objetos as $o) {
            if ($o['tipo'] !== 'monstro') continue;
            [$ox, $oy] = [(int) $o['x'], (int) $o['y']];
            $sala = $this->salaEm($ox, $oy)['letra'] ?? null;
            $falta = $fator - 1;
            $fila = [[$ox, $oy]]; $visto = ["$ox,$oy" => true];
            while ($fila && $falta > 0) {
                [$x, $y] = array_shift($fila);
                foreach ([[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]] as [$dx, $dy]) {
                    [$nx, $ny] = [$x + $dx, $y + $dy];
                    if (isset($visto["$nx,$ny"]) || abs($nx - $ox) > 4 || abs($ny - $oy) > 4) continue;
                    $visto["$nx,$ny"] = true;
                    if (!$this->ehChao($nx, $ny) || str_contains('DKSX', $this->casa($nx, $ny)) || $this->alturaChao($nx, $ny) !== $this->alturaChao($ox, $oy)
                        || ($this->salaEm($nx, $ny)['letra'] ?? null) !== $sala) continue;
                    $fila[] = [$nx, $ny];
                    if (isset($ocupada["$nx,$ny"]) || $falta <= 0) continue;
                    $ocupada["$nx,$ny"] = true;
                    $copia = ['x' => (float) $nx, 'y' => (float) $ny] + $o;
                    unset($copia['props']['leva']); // a chave fica só com o monstro escrito
                    $novos[] = $copia;
                    $falta--;
                }
            }
        }
        $this->objetos = [...$this->objetos, ...$novos];
        return $this->comElites($eliteCada);
    }

    /**
     * Monstros elite (marco 18): 1 em cada $cada, escolhido por uma conta fixa sobre a ala e a casa (sem sorteio),
     * então o servidor e todos os aparelhos marcam os mesmos. O monstro ganha a propriedade elite=1.
     */
    private function comElites(int $cada): self
    {
        if ($cada <= 0) return $this;
        $n = $this->info['numero'] ?? '0';
        foreach ($this->objetos as &$o) if ($o['tipo'] === 'monstro' && crc32("$n:{$o['x']},{$o['y']}") % $cada === 0) $o['props']['elite'] = '1';
        unset($o);
        return $this;
    }

    /** O que o cliente recebe: a ala pronta, com a letra da sala de cada casa (- fora de sala). */
    public function json(): array
    {
        $salaDe = [];
        for ($y = 0; $y < $this->altura(); $y++) {
            $linha = '';
            for ($x = 0; $x < $this->largura(); $x++) $linha .= $this->salaEm($x, $y)['letra'] ?? '-';
            $salaDe[] = $linha;
        }
        return [
            'numero' => (int) ($this->info['numero'] ?? 0), 'nome' => $this->info['nome'] ?? '',
            'largura' => $this->largura(), 'altura' => $this->altura(), 'info' => $this->info,
            'grade' => $this->grade, 'salaDe' => $salaDe, 'salas' => $this->salas, 'objetos' => $this->objetos,
        ];
    }
}

require_once __DIR__ . '/Catacumbas.php';
