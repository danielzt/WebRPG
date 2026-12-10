<?php
// incluído por tests/run.php: o mundo da campanha (monstros, renascimento, progresso do grupo)
$db = Db::open(':memory:');
$c = Campanhas::criar($db, ['senha' => 'zana']);
$base = ['senha' => 'zana', 'codigo' => $c['codigo']];
$pontos = ['for' => 2, 'vig' => 2, 'int' => 0, 'agi' => 1];
$t = heroiEm($db, $base + ['nome' => 'Ana', 'classe' => 'guerreiro', 'atributos' => $pontos])['token'];
$t2 = heroiEm($db, $base + ['nome' => 'Bia', 'classe' => 'mago', 'atributos' => $pontos])['token'];
$longe = ['x' => 36.5, 'z' => 61.5];  // chegada da ala 1, longe da gosma de 29,52
$mundo = fn(string $tk, array $mais = []) => Mundo::consultar($db, $mais + ['token' => $tk, 'ala' => 1, 'pos' => $longe]);
$achar = fn(array $r, string $id) => array_values(array_filter($r['monstros'], fn($m) => $m['id'] === $id))[0] ?? null;
/** Passa o tempo sem esperar: joga as mortes e as quebras para o passado. */
$passar = function (int $s) use ($db) {
    $db->exec("UPDATE castle_monsters SET morreu = morreu - $s");
    $st = json_decode($db->query('SELECT state FROM campaigns')->fetchColumn(), true);
    $st['quebrados'] = array_map(fn($q) => $q - $s, $st['quebrados'] ?? []);
    $db->prepare('UPDATE campaigns SET state = ?')->execute([json_encode($st)]);
};

$r = $mundo($t);
check('mundo novo: todos os monstros cheios na origem', $r['monstros'] === [] && $r['grupo']['abertas'] === []);

$r = $mundo($t, ['danos' => [['id' => '29,52', 'valor' => 5], ['id' => '0,0', 'valor' => 1]], 'monstros' => [['id' => '29,52', 'x' => 30.2, 'z' => 53.1]]]);
check('monstro ferido fica ferido e onde parou', $achar($r, '29,52') == ['id' => '29,52', 'x' => 30.2, 'z' => 53.1, 'vida' => 9]);
check('monstro inventado é ignorado', $achar($r, '0,0') === null);
check('o outro herói vê o mesmo monstro', $achar($mundo($t2), '29,52')['vida'] === 9);
check('o dano dos dois soma na mesma vida', $achar($mundo($t2, ['danos' => [['id' => '29,52', 'valor' => 3]]]), '29,52')['vida'] === 6);
check('dano absurdo é ignorado', $achar($mundo($t, ['danos' => [['id' => '42,52', 'valor' => 9999]]]), '42,52') === null);

$mundo($t, ['danos' => [['id' => '29,52', 'valor' => 5]]]);
$r = $mundo($t, ['monstros' => [['id' => '29,52', 'x' => 31, 'z' => 53]], 'danos' => [['id' => '29,52', 'valor' => 1]]]);
check('morto não anda nem morre de novo', $achar($r, '29,52')['vida'] === 0 && $achar($r, '29,52')['x'] === 30.2);

$passar(1700);
check('ainda não renasce antes de 30 min', $achar($mundo($t), '29,52')['vida'] === 0);
$passar(200);
check('com o Guardião da ala vivo, não renasce', $achar($mundo($t), '29,52')['vida'] === 0);
$perto = ['x' => 29.5, 'z' => 55.5];
check('com herói perto da origem, não renasce', $achar($mundo($t, ['pos' => $perto, 'eventos' => [['guardiao' => 'rei-gosmas']]]), '29,52')['vida'] === 0);
$mundo($t2); // a Bia está longe; a Ana continua perto (consultou há pouco)
check('nem quando outro herói consulta', $achar($mundo($t2), '29,52')['vida'] === 0);
$mundo($t);  // a Ana se afastou
check('Guardião vencido: renasce cheio na origem depois de 30 min', $achar($mundo($t), '29,52') === null);

$r = $mundo($t, ['eventos' => [['abrir' => '1:35,16'], ['abrir' => '1:20,20'], ['abrir' => '2:35,16'], ['acender' => '1:61,53'], ['acender' => '1:5,5'], ['guardiao' => 'rei-gosmas'], ['guardiao' => 'dragao']]]);
check('grade aberta vale para o grupo', $r['grupo']['abertas'] === ['1:35,16']);
check('santuário aceso vale para o grupo', $r['grupo']['acesos'] === ['1:61,53']);
check('Guardião vencido vale para o grupo', $r['grupo']['guardioes'] === ['rei-gosmas']);
check('a outra heroína vê a grade aberta', $mundo($t2)['grupo']['abertas'] === ['1:35,16']);

// cooperativo: amigos na mesma ala e pedidos de ajuda
$mundo($t, ['pos' => ['x' => 40.5, 'z' => 50.5, 'a' => 1.5, 'vx' => 2.5, 'vz' => -99, 'vida' => 20, 'vidaMax' => 25, 'nivel' => 2, 'golpes' => 7], 'ajuda' => true]);
$r = $mundo($t2);
$ana = $r['amigos'][0] ?? null;
check('a amiga aparece com nome, classe e vida', count($r['amigos']) === 1 && $ana['nome'] === 'Ana' && $ana['classe'] === 'guerreiro' && $ana['vida'] === 20 && $ana['golpes'] === 7);
check('a velocidade da amiga chega, limitada', $ana['vx'] === 2.5 && $ana['vz'] === -20);
check('quem consulta não se vê como amigo', !array_filter($mundo($t)['amigos'], fn($a) => $a['nome'] === 'Ana'));
check('o pedido de ajuda chega para a amiga', ($r['ajudas'][0]['nome'] ?? '') === 'Ana' && $r['ajudas'][0]['x'] === 40.5);
check('e não volta para quem pediu', $mundo($t)['ajudas'] === []);
// Cura em Grupo: a Bia (maga) cura a Ana, que recebe uma vez na próxima consulta
$idAna = $mundo($t2)['amigos'][0]['id'];
$mundo($t2, ['eventos' => [['curar' => $idAna, 'valor' => 7], ['curar' => $idAna, 'valor' => 9999], ['curar' => 424242, 'valor' => 5]]]);
check('a cura chega para a amiga', $mundo($t)['cura'] === 7);
check('e só uma vez', $mundo($t)['cura'] === 0);
$idBia = $mundo($t)['amigos'][0]['id'];
$mundo($t2, ['eventos' => [['curar' => $idBia, 'valor' => 5]]]);
check('ninguém se cura por este caminho', $mundo($t2)['cura'] === 0);
// marco 20: a Bia levanta a Ana caída; chega uma vez só
$mundo($t2, ['eventos' => [['reviver' => $idAna], ['reviver' => 424242]]]);
check('levantar chega para a amiga', $mundo($t)['revivido'] === true);
check('e só uma vez', $mundo($t)['revivido'] === false);
$mundo($t2, ['eventos' => [['reviver' => $idBia]]]);
check('ninguém se levanta sozinho', $mundo($t2)['revivido'] === false);

// presentes (marco 20): a Bia dá ouro e um item para a Ana
$ouroBia = $mundo($t2)['ouro'];
$ouroAna = $mundo($t)['ouro'];
$anel = ['id' => 'anl001', 't' => 'anel', 'b' => 'rubi', 'r' => 'comum', 'n' => 1, 'm' => 0];
$r = $mundo($t2, ['eventos' => [['presente' => $idAna, 'valor' => $ouroBia + 1], ['presente' => $idAna, 'item' => ['t' => 'anel', 'b' => 'falso'] + $anel], ['presente' => $idBia, 'item' => $anel], ['presente' => 424242, 'item' => $anel]]]);
check('presente de ouro que não tem, item inventado, para si ou para quem não existe: nada', $r['ouro'] === $ouroBia && $mundo($t, ['presentes' => true])['presentes'] === []);
$mundo($t2, ['eventos' => [['ouro' => 10]]]); // os dois ganham 10
$r = $mundo($t2, ['eventos' => [['presente' => $idAna, 'valor' => 7], ['presente' => $idAna, 'item' => $anel]]]);
check('quem dá o ouro fica com menos', $r['ouro'] === $ouroBia + 10 - 7);
check('a consulta sem pedir não entrega', $mundo($t)['presentes'] === []);
$r = $mundo($t, ['presentes' => true]);
check('a amiga recebe o ouro e o anel, com o nome de quem deu', $r['ouro'] === $ouroAna + 10 + 7 && $r['presentes'] === [['de' => 'Bia', 'ouro' => 7], ['de' => 'Bia', 'item' => $anel]]);
check('e só uma vez', $mundo($t, ['presentes' => true])['presentes'] === []);

check('amigo de outra ala não aparece', Mundo::consultar($db, ['token' => $t2, 'ala' => 9, 'pos' => $longe])['amigos'] === []);

// ouro: cada herói tem o seu, e todo ouro encontrado vai inteiro para todos da campanha
$ouro = fn(array $r) => $r['ouro'];
$a0 = $ouro($mundo($t)); $b0 = $ouro($mundo($t2));
check('ouro de monstro vai inteiro para os dois', $ouro($mundo($t, ['eventos' => [['ouro' => 3]]])) === $a0 + 3 && $ouro($mundo($t2)) === $b0 + 3);
check('ouro absurdo é ignorado', $ouro($mundo($t, ['eventos' => [['ouro' => 5000], ['ouro' => -2]]])) === $a0 + 3);
$r = $mundo($t2, ['eventos' => [['bau' => '1:30,58', 'ouro' => 9]]]);
check('baú dá o ouro aos dois e fica aberto para o grupo', $ouro($r) === $b0 + 12 && $ouro($mundo($t)) === $a0 + 12 && $r['grupo']['baus'] === ['1:30,58']);
check('o mesmo baú não dá ouro duas vezes', $ouro($mundo($t, ['eventos' => [['bau' => '1:30,58', 'ouro' => 9]]])) === $a0 + 12);
check('baú pede ouro dentro da faixa do tipo', $ouro($mundo($t, ['eventos' => [['bau' => '1:64,56', 'ouro' => 999]]])) === $a0 + 24);
check('baú inventado não dá ouro', $ouro($mundo($t, ['eventos' => [['bau' => '1:3,3', 'ouro' => 9]]])) === $a0 + 24);
$g = $ouro($mundo($t));
check('o Guardião vencido já tinha dado o ouro uma vez', $ouro($mundo($t, ['eventos' => [['guardiao' => 'rei-gosmas']]])) === $g);

// ouro do próprio herói: gastar na vila e receber de venda
$a0 = $ouro($mundo($t)); $b0 = $ouro($mundo($t2));
check('gastar tira só do meu ouro', $ouro($mundo($t, ['eventos' => [['gastar' => 2]]])) === $a0 - 2 && $ouro($mundo($t2)) === $b0);
check('receber de venda é só meu', $ouro($mundo($t, ['eventos' => [['receber' => 5]]])) === $a0 + 3 && $ouro($mundo($t2)) === $b0);
check('gastar mais do que tem zera, nunca negativo', $ouro($mundo($t, ['eventos' => [['gastar' => 99_999]]])) === 0);
check('receber demais é ignorado', $ouro($mundo($t, ['eventos' => [['receber' => 50_000], ['gastar' => -5]]])) === 0);
$mundo($t, ['eventos' => [['receber' => $a0]]]);

// mural do grupo: o que um faz conta para todos; entregar dá o ouro a todos
$r = $mundo($t);
check('mural tem três pedidos, começando pelas gosmas', count($r['mural']) === 3 && $r['mural'][0]['id'] === 'gosmas');
$mundo($t, ['eventos' => array_fill(0, 6, ['contar' => 'gosma'])]);
$r = $mundo($t2, ['eventos' => array_fill(0, 6, ['contar' => 'gosma'])]);
check('as gosmas dos dois somam no mesmo pedido', $r['mural'][0]['feito'] === 12);
check('alvo inventado não conta', $mundo($t, ['eventos' => [['contar' => 'dragao']]])['mural'] === $r['mural']);
check('pedido não passa do total', $mundo($t, ['eventos' => [['contar' => 'gosma']]])['mural'][0]['feito'] === 12);
$a0 = $ouro($mundo($t)); $b0 = $ouro($mundo($t2));
$r = $mundo($t2, ['eventos' => [['entregar' => 'gosmas']]]);
check('entregar dá o ouro aos dois', $ouro($r) === $b0 + 25 && $ouro($mundo($t)) === $a0 + 25);
check('o pedido entregue sai e entra outro', count($r['mural']) === 3 && !in_array('gosmas', array_column($r['mural'], 'id'), true));
check('entregar de novo ou o que não está pronto não dá ouro', $ouro($mundo($t, ['eventos' => [['entregar' => 'gosmas'], ['entregar' => 'ratos']]])) === $a0 + 25);

// decorações quebradas: do grupo, com o ouro de dentro para todos, e voltam depois de 30 min
$a0 = $ouro($mundo($t)); $b0 = $ouro($mundo($t2));
$r = $mundo($t, ['eventos' => [['quebrar' => '1:44,61', 'ouro' => 2]]]);
check('barril quebrado fica quebrado para o grupo', in_array('1:44,61', $r['grupo']['quebrados'], true) && in_array('1:44,61', $mundo($t2)['grupo']['quebrados'], true));
check('o ouro do barril vai para os dois', $ouro($mundo($t)) === $a0 + 2 && $ouro($mundo($t2)) === $b0 + 2);
check('quebrar de novo não dá ouro', $ouro($mundo($t2, ['eventos' => [['quebrar' => '1:44,61', 'ouro' => 2]]])) === $b0 + 2);
check('o ouro de dentro tem limite', $ouro($mundo($t, ['eventos' => [['quebrar' => '1:45,61', 'ouro' => 150]]])) === $a0 + 2 + 3);
$r = $mundo($t, ['eventos' => [['quebrar' => '1:3,3'], ['quebrar' => '1:1,1']]]);
check('item único (poço, pedestal, o feno da pista) não quebra', !array_filter($mundo($t, ['eventos' => [['quebrar' => '1:60,32'], ['quebrar' => '1:35,28'], ['quebrar' => '1:65,9']]])['grupo']['quebrados'], fn($q) => in_array($q, ['1:60,32', '1:35,28', '1:65,9'], true)));
check('não quebra o que não existe', !array_filter($r['grupo']['quebrados'], fn($q) => in_array($q, ['1:3,3', '1:1,1'], true)));
$passar(2000);
check('o barril volta depois de 30 min', !in_array('1:44,61', $mundo($t)['grupo']['quebrados'], true));

// ficha do marco 4, com o progresso do grupo dentro do herói
$antes = $ouro($mundo($t2)); $daAna = $ouro($mundo($t));
$db->prepare('UPDATE heroes SET ficha = json_set(ficha, \'$.abertas\', json(\'["1:66,8"]\'), \'$.acesos\', json(\'["1:7,27"]\'), \'$.guardioes\', json(\'[]\'), \'$.ouro\', 50) WHERE token = ?')->execute([$t2]);
$r = $mundo($t2);
check('ouro antigo da ficha fica com o herói, uma vez só', $ouro($r) === $antes + 50 && $ouro($mundo($t2)) === $antes + 50 && $ouro($mundo($t)) === $daAna);
check('ficha antiga passa o progresso para o grupo', in_array('1:66,8', $r['grupo']['abertas'], true) && in_array('1:7,27', $r['grupo']['acesos'], true));
check('e sai da ficha', !isset(Campanhas::eu($db, ['token' => $t2])['heroi']['ficha']['abertas']));
check('token errado é 401', (function () use ($db) { try { Mundo::consultar($db, ['token' => 'x', 'ala' => 1]); } catch (ApiError $e) { return $e->status === 401; } return false; })());

// o fim: vencer Malvar (ala 6) grava a campanha no placar, uma vez, com os heróis; o placar pede um token
check('placar vazio antes do fim', Mundo::placar($db, ['token' => $t])['placar'] === []);
Mundo::consultar($db, ['token' => $t, 'ala' => 6, 'pos' => ['x' => 15.5, 'z' => 72.5], 'eventos' => [['guardiao' => 'malvar']]]);
Mundo::consultar($db, ['token' => $t2, 'ala' => 6, 'pos' => ['x' => 15.5, 'z' => 72.5], 'eventos' => [['guardiao' => 'malvar']]]);
$p = Mundo::placar($db, ['token' => $t2])['placar'];
check('vencer Malvar grava o placar uma vez, com os dois heróis', count($p) === 1 && array_column($p[0]['herois'], 'nome') === ['Ana', 'Bia'] && $p[0]['segundos'] >= 0);
check('o placar do Ato 2 é outro: vencer o Ato 1 não entra nele', Mundo::placar($db, ['token' => $t])['placar2'] === []);
foreach ([$t, $t2] as $tk) Mundo::consultar($db, ['token' => $tk, 'ala' => 1005, 'pos' => ['x' => 1.5, 'z' => 1.5], 'eventos' => [['guardiao' => 'malvar-magnifico']]]);
$p = Mundo::placar($db, ['token' => $t]);
check('vencer o Malvar gigante grava o placar do Ato 2 uma vez, com os heróis', count($p['placar2']) === 1 && array_column($p['placar2'][0]['herois'], 'nome') === ['Ana', 'Bia'] && $p['placar2'][0]['segundos'] >= 0 && count($p['placar']) === 1);
$sa = array_values(array_filter(Ala::numero(1001)->objetos, fn($o) => $o['tipo'] === 'santuario'))[0];
$r = Mundo::consultar($db, ['token' => $t, 'ala' => 1001, 'pos' => ['x' => 1.5, 'z' => 1.5], 'eventos' => [['acender' => "1001:{$sa['x']},{$sa['y']}"]]]);
check('os eventos de casa valem nas alas de 4 dígitos (Ato 2)', in_array("1001:{$sa['x']},{$sa['y']}", $r['grupo']['acesos'], true));
$semToken = false; try { Mundo::placar($db, []); } catch (ApiError $e) { $semToken = true; }
check('o placar pede o token de um herói', $semToken);
Mundo::consultar($db, ['token' => $t, 'ala' => 9, 'pos' => ['x' => 1.5, 'z' => 1.5]]);
Mundo::consultar($db, ['token' => $t, 'ala' => 8, 'pos' => ['x' => 1.5, 'z' => 1.5]]);
$f = Mundo::placar($db, ['token' => $t])['fundo'];
check('o placar guarda o andar mais fundo das Catacumbas (e não desce)', count($f) === 1 && $f[0]['andar'] === 3);

// o Guardião tem uma vida só para o grupo (id 'guardiao'); a do Malvar cresce com os heróis na ala
$g2 = fn($tk, $d) => Mundo::consultar($db, ['token' => $tk, 'ala' => 2, 'pos' => ['x' => 5.5, 'z' => 34.5], 'danos' => $d]);
$g2($t, [['id' => 'guardiao', 'valor' => 100]]);
$r = $g2($t2, [['id' => 'guardiao', 'valor' => 50]]);
check('o dano dos dois heróis no Guardião soma na mesma vida', $achar($r, 'guardiao')['vida'] === Campanhas::tabelas()['guardioes']['cozinheiro-pedra']['vida'] - 150);
$r = Mundo::consultar($db, ['token' => $t, 'ala' => 6, 'pos' => ['x' => 15.5, 'z' => 20.5], 'danos' => [['id' => 'guardiao', 'valor' => 1]]]);
check('a vida do Malvar com 1 herói na ala é 60% + 40%', $achar($r, 'guardiao')['vida'] === Campanhas::tabelas()['guardioes']['malvar']['vida'] - 1);

// com dois heróis na ala quando a luta começa, o Guardião tem 40% a mais de vida
foreach ([$t, $t2] as $tk) Mundo::consultar($db, ['token' => $tk, 'ala' => 3, 'pos' => ['x' => 11.5, 'z' => 44.5]]);
$r = Mundo::consultar($db, ['token' => $t, 'ala' => 3, 'pos' => ['x' => 11.5, 'z' => 44.5], 'danos' => [['id' => 'guardiao', 'valor' => 1]]]);
$gr = array_values(array_filter(Ala::ler(__DIR__ . '/../src/mundo/ala3.txt')->objetos, fn($o) => $o['tipo'] === 'guardiao'))[0]['nome'];
check('com 2 heróis na ala o Guardião tem 40% a mais de vida', $achar($r, 'guardiao')['vida'] === (int) round(Campanhas::tabelas()['guardioes'][$gr]['vida'] * 1.4) - 1);

// grupo grande: o tamanho é decidido ao entrar na ala vazia; mais monstros por bando e mais vida em cada um
check('bando: 3 até 3 heróis, 4 com 4, 6 com 8', Ala::bandoPara(3, 1) === 3 && Ala::bandoPara(3, 3) === 3 && Ala::bandoPara(3, 4) === 4 && Ala::bandoPara(3, 8) === 6);
$r = Mundo::consultar($db, ['token' => $t, 'ala' => 4, 'pos' => ['x' => 5.5, 'z' => 5.5]]);
check('a ala diz quantos heróis contam (os 2 que jogaram agora)', $r['herois'] === 2);
$mon = array_values(array_filter(Ala::numero(4)->comBando(3)->objetos, fn($o) => $o['tipo'] === 'monstro'))[0];
$id = "{$mon['x']},{$mon['y']}";
$r = Mundo::consultar($db, ['token' => $t, 'ala' => 4, 'danos' => [['id' => $id, 'valor' => 1]]]);
$tm = Campanhas::tabelas()['monstros'][$mon['nome']]; $nv = (int) ($mon['props']['nivel'] ?? 0) ?: (int) Ala::numero(4)->info['nivel'];
check('com 2 heróis o monstro tem 25% a mais de vida', $achar($r, $id)['vida'] === (int) round(round($tm['vida'][0] + $tm['vida'][1] * $nv) * 1.25) - 1);
