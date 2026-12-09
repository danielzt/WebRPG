<?php
// incluído por tests/run.php: confere todas as alas de src/mundo e que o teste pega alas quebradas
require_once __DIR__ . '/../src/mundo/Ala.php';

foreach (glob(__DIR__ . '/../src/mundo/ala*.txt') as $arquivo) {
    $erros = Ala::ler($arquivo)->erros();
    check(basename($arquivo) . " está boa:\n  " . implode("\n  ", $erros), $erros === []);
}

// tudo em LF: no Windows o git pode gravar este arquivo ou a ala em CRLF, e os trechos abaixo deixariam de ser achados
$lf = fn(string $s) => str_replace("\r\n", "\n", $s);
$exemplo = $lf(file_get_contents(__DIR__ . '/../src/mundo/ala9.txt'));
$quebrada = function (string $de, string $para) use ($exemplo, $lf): array {
    $texto = str_replace($lf($de), $lf($para), $exemplo, $n);
    if ($n !== 1) throw new LogicException("o teste não achou '$de' no exemplo");
    return Ala::doTexto($texto)->erros();
};
$pega = function (string $oque, array $erros, string $trecho) {
    check("pega $oque (veio: " . implode(' | ', $erros) . ')', (bool) array_filter($erros, fn($e) => str_contains($e, $trecho)));
};
$pega('linha faltando', $quebrada("#...rrrr...#\n#####", "#####"), 'linhas');
$pega('linha curta', $quebrada('#..........#', '#.........#'), 'casas');
$pega('caractere estranho', $quebrada('#..........#', '#....?.....#'), 'fora da legenda');
$pega('borda aberta', $quebrada("t.C.2222.C.t", "..C.2222.C.t"), 'borda');
$pega('chão fora de sala', $quebrada('A 1,1 10x8', 'A 1,1 8x8'), 'fora de qualquer sala');
$pega('sala sem piso', $quebrada('piso=lajota ', ''), 'sem piso');
$pega('objeto na parede', $quebrada('bau 9,1 comum', 'bau 0,0 comum'), 'fora do chão');
$pega('dois que ocupam a casa', $quebrada('decor lustre 6,4', 'decor barril 9,1'), 'em cima de');
$pega('saída sem objeto', $quebrada("saida 6,8 ala=0 chegada=20,3\n", ''), 'sem o objeto saida');
$pega('estrado alto demais', $quebrada("t.C.2222.C.t
#...2222...#", "t.C.6666.C.t
#...6666...#"), 'não se alcançam');
$pega('monstro perto do santuário', $quebrada('bau 9,1 comum', "bau 9,1 comum\nsantuario 4,6"), 'menos de 6 casas');
$pega('chave que não existe', $quebrada('bau 9,1 comum', "bau 9,1 comum\nporta p1 10,1 chave=ouro"), "chave 'ouro'");

// uma chave atrás da própria porta: o quarto da direita só abre com a chave que está nele
$porta = <<<'ALA'
[ala]
tamanho = 7x3
chegada = 1,1
[mapa]
#######
#..K..#
#######
[salas]
A 1,1 5x1 piso=pedra parede=tijolo teto=pedra:2
[objetos]
porta p 3,1 chave=ferro
chave ferro 5,1
ALA;
$pega('chave atrás da porta', Ala::doTexto($porta)->erros(), 'não se alcançam');
check('chave do lado de cá abre a porta', Ala::doTexto(str_replace('chave ferro 5,1', 'chave ferro 2,1', $porta))->erros() === []);
check('sala de dentro herda piso', Ala::doTexto($exemplo)->salaEm(5, 2)['props']['piso'] === 'lajota');
check('json traz a sala de cada casa', Ala::doTexto($exemplo)->json()['salaDe'][2] === '-AAABBBBAAA-');

// bando: cada monstro escrito vira 3, em casas de chão diferentes, e a ala continua sem erros
$a = Ala::ler(__DIR__ . '/../src/mundo/ala1.txt');
$conta = fn() => array_values(array_filter($a->objetos, fn($o) => $o['tipo'] === 'monstro'));
$antes = count($conta());
$a->comBando(3);
$m = $conta();
check('bando triplica os monstros', count($m) === 3 * $antes);
check('bando: cada monstro numa casa', count(array_unique(array_map(fn($o) => "{$o['x']},{$o['y']}", $m))) === count($m));
check('bando: todos no chão e a ala sem erros', !array_filter($m, fn($o) => !$a->ehChao((int) $o['x'], (int) $o['y'])) && !$a->erros());

// a chave que um monstro leva (leva=) fica só com o monstro escrito, não com as cópias do bando
$a2 = Ala::ler(__DIR__ . '/../src/mundo/ala2.txt')->comBando(3);
check('bando: só um goblin leva a Chave da Despensa', count(array_filter($a2->objetos, fn($o) => ($o['props']['leva'] ?? null) === 'despensa')) === 1);
check('ala 2: o Cozinheiro de Pedra é o Guardião e está nas tabelas', ($g = array_values(array_filter($a2->objetos, fn($o) => $o['tipo'] === 'guardiao'))) && $g[0]['nome'] === 'cozinheiro-pedra'
    && isset(Campanhas::tabelas()['guardioes']['cozinheiro-pedra']));

// ala 3: a torre só abre com as três páginas, e a rampa sobe do chão (1) até o Observatório (8) de casa em casa
$a3 = Ala::ler(__DIR__ . '/../src/mundo/ala3.txt');
$torre = array_values(array_filter($a3->objetos, fn($o) => $o['tipo'] === 'porta'))[0] ?? null;
check('ala 3: a porta da torre pede as três páginas', $torre && $torre['props']['chave'] === 'selo1+selo2+selo3');
check('ala 3: o Observatório fica na altura 8 e o Grimório está nas tabelas', $a3->alturaChao(30, 18) === 8 && isset(Campanhas::tabelas()['guardioes']['grimorio']));

// ala 4: a grade da Toca abre com as três alavancas, e a escadaria começa no alto (a porta da ala fica na altura vizinha)
$a4 = Ala::ler(__DIR__ . '/../src/mundo/ala4.txt');
check('ala 4: três alavancas abrem a grade da Toca', count(array_filter($a4->objetos, fn($o) => $o['tipo'] === 'alavanca' && ($o['props']['abre'] ?? '') === '35,17')) === 3 && $a4->casa(35, 17) === 'G');
check('ala 4: a porta da escadaria fica na altura 8', $a4->alturaChao(55, 47) === 8 && isset(Campanhas::tabelas()['guardioes']['rainha-aranha']));

// ala 5: as portas do baile pedem as três fitas, e o Cavaleiro começa numa casa escura do xadrez
$a5 = Ala::ler(__DIR__ . '/../src/mundo/ala5.txt');
$cav = array_values(array_filter($a5->objetos, fn($o) => $o['tipo'] === 'guardiao'))[0];
check('ala 5: o Cavaleiro começa numa casa escura', $a5->casa((int) $cav['x'], (int) $cav['y']) === ',' && $cav['nome'] === 'cavaleiro-onix');
check('ala 5: três fitas, cada uma com uma armadura', count(array_filter($a5->objetos, fn($o) => str_starts_with($o['props']['leva'] ?? '', 'fita-'))) === 3);

// Catacumbas: os andares montados ao acaso são alas válidas, iguais para todos, e a Vila chega na chegada do andar 1
foreach ([7, 8, 12, 30, 106] as $n) check("catacumbas: o andar " . Catacumbas::andar($n) . " é uma ala válida", Ala::numero($n)->erros() === []);
check('catacumbas: o mesmo andar sai igual', Catacumbas::texto(9) === Catacumbas::texto(9) && Catacumbas::texto(9) !== Catacumbas::texto(10));
$vila = Ala::ler(__DIR__ . '/../src/mundo/ala0.txt');
$porta = array_values(array_filter($vila->objetos, fn($o) => $o['tipo'] === 'saida' && (int) $o['props']['ala'] === 7))[0];
check('catacumbas: a porta da Vila chega na chegada do andar 1', $porta['props']['chegada'] === Ala::numero(7)->info['chegada']);

// monstros elite (marco 18): os mesmos a cada leitura, perto de 1 em 20, e só monstros
$elites = fn() => array_values(array_map(fn($o) => "{$o['x']},{$o['y']}", array_filter(Ala::numero(1)->comBando(3, 20)->objetos, fn($o) => isset($o['props']['elite']))));
$e1 = $elites();
$total = count(array_filter(Ala::numero(1)->comBando(3, 20)->objetos, fn($o) => $o['tipo'] === 'monstro'));
check('elites: os mesmos a cada leitura', $e1 === $elites());
check("elites: perto de 1 em 20 (" . count($e1) . " de $total)", count($e1) >= 1 && count($e1) <= $total / 8);
check('sem eliteCada, nenhum elite', !array_filter(Ala::numero(1)->comBando(3)->objetos, fn($o) => isset($o['props']['elite'])));

// Catacumbas (2026-12-09): o covil da Sombra a cada 5 andares, os andares especiais e o Desafio da Semana
foreach ([11, 16, 9, 12, Catacumbas::DESAFIO] as $n) check("catacumbas: a ala $n é válida", Ala::numero($n)->erros() === []);
$covil = fn(int $n) => array_values(array_filter(Ala::numero($n)->objetos, fn($o) => $o['tipo'] === 'guardiao'));
check('o andar 5 tem a Sombra sombrio-5', ($covil(11)[0]['nome'] ?? '') === 'sombrio-5');
check('o andar 10 tem a Sombra sombrio-10', ($covil(16)[0]['nome'] ?? '') === 'sombrio-10');
check('um andar comum não tem Sombra', $covil(8) === []);
check('o desafio da semana tem a Sombra da semana', ($covil(Catacumbas::DESAFIO)[0]['nome'] ?? '') === 'desafio-' . Catacumbas::semana());
check('o andar 3 é a Câmara do Tesouro (6 baús)', count(array_filter(Ala::numero(9)->objetos, fn($o) => $o['tipo'] === 'bau')) === 6);
check('o desafio é o mesmo a semana toda', Catacumbas::texto(Catacumbas::DESAFIO) === Catacumbas::texto(Catacumbas::DESAFIO));
$s10 = Campanhas::guardiao('sombrio-10');
check('sombrio-10: a Sombra do Kraken, vida e nível escalados', $s10['nome'] === 'Sombra do Kraken de Cristal' && $s10['roteiro'] === 'kraken-cristal' && $s10['vida'] === 2064 && $s10['dano'] == 18.7 && $s10['nivel'] === 28);
$d = Campanhas::guardiao('desafio-202650');
check('desafio-202650: a Sombra do Carvalho, nível 30', $d['roteiro'] === 'carvalho-anciao' && $d['nivel'] === 30 && $d['vida'] === 2242 && $d['desafio'] === true);
check('nome que não é Guardião', Campanhas::guardiao('qualquer') === null);
