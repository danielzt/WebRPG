<?php
// incluído por tests/run.php: campanha, heróis e os limites da ficha
$db = Db::open(':memory:');
$erro = function (callable $fn): ?ApiError { try { $fn(); return null; } catch (ApiError $e) { return $e; } };

check('senha errada é 403', $erro(fn() => Campanhas::criar($db, ['senha' => 'xx']))?->status === 403);
$c = Campanhas::criar($db, ['senha' => ' Zana ']);
check('código de 5 letras', (bool) preg_match('/^[A-Z]{5}$/', $c['codigo']));
$base = ['senha' => 'zana', 'codigo' => strtolower($c['codigo'])];
check('código errado é 404', $erro(fn() => Campanhas::herois($db, ['senha' => 'zana', 'codigo' => 'AAAAA']))?->status === 404);

$pontos = ['for' => 2, 'vig' => 2, 'int' => 0, 'agi' => 1];
check('classe inventada não entra', $erro(fn() => Campanhas::criarHeroi($db, $base + ['nome' => 'Ana', 'classe' => 'ninja', 'atributos' => $pontos])) !== null);
check('mais de 5 pontos não entra', $erro(fn() => Campanhas::criarHeroi($db, $base + ['nome' => 'Ana', 'classe' => 'mago', 'atributos' => ['for' => 9] + $pontos])) !== null);
check('nome vazio não entra', $erro(fn() => Campanhas::criarHeroi($db, $base + ['nome' => '  ', 'classe' => 'mago', 'atributos' => $pontos])) !== null);
$h = Campanhas::criarHeroi($db, $base + ['nome' => 'Ana', 'classe' => 'guerreiro', 'atributos' => $pontos]);
check('guerreiro ganha +2 de Força', $h['heroi']['ficha']['atributos'] === ['for' => 7, 'vig' => 5, 'int' => 3, 'agi' => 4]);
check('lista mostra o herói', Campanhas::herois($db, $base)['herois'][0]['nome'] === 'Ana');

$t = $h['token'];
check('a lista não entrega token de ninguém', !isset(Campanhas::herois($db, $base)['herois'][0]['token']));
$ficha = Campanhas::eu($db, ['token' => $t])['heroi']['ficha'];

$sobe = ['nivel' => 2, 'xp' => 25, 'pontos' => 0, 'atributos' => ['for' => 9] + $ficha['atributos'], 'ouro' => 30, 'saco' => ['ala' => 1, 'x' => 3.5, 'z' => 7.5, 'ouro' => 4, 'pocoes' => 1]] + $ficha;
Campanhas::salvar($db, ['token' => $t, 'ficha' => $sobe]);
$salva = Campanhas::eu($db, ['token' => $t])['heroi']['ficha'];
check('ficha salva', $salva['nivel'] === 2 && $salva['saco']['ouro'] === 4);
check('a ficha não guarda ouro (fica na campanha)', $salva['ouro'] === 0);
check('pontos demais não salva', $erro(fn() => Campanhas::salvar($db, ['token' => $t, 'ficha' => ['atributos' => ['for' => 30] + $salva['atributos']] + $salva])) !== null);
check('atributo não desce', $erro(fn() => Campanhas::salvar($db, ['token' => $t, 'ficha' => ['atributos' => ['vig' => 1, 'for' => 13] + $salva['atributos']] + $salva])) !== null);
check('nível não pula 10 de uma vez', $erro(fn() => Campanhas::salvar($db, ['token' => $t, 'ficha' => ['nivel' => 12] + $salva])) !== null);
check('lista com texto gigante não salva', $erro(fn() => Campanhas::salvar($db, ['token' => $t, 'ficha' => ['baus' => [str_repeat('x', 99)]] + $salva])) !== null);
$extra = Campanhas::salvar($db, ['token' => $t, 'ficha' => ['hack' => 1] + $salva]);
check('chave desconhecida é jogada fora', !isset(Campanhas::eu($db, ['token' => $t])['heroi']['ficha']['hack']));

for ($i = 0; $i < 3; $i++) Campanhas::criarHeroi($db, $base + ['nome' => "H$i", 'classe' => 'mago', 'atributos' => $pontos]);
check('no máximo 4 heróis', $erro(fn() => Campanhas::criarHeroi($db, $base + ['nome' => 'Quinto', 'classe' => 'mago', 'atributos' => $pontos]))?->status === 409);

// campanha fechada: só pela chave, e nunca no lobby
$f = Campanhas::criar($db, ['senha' => 'zana', 'aberta' => false]);
check('fechada ganha chave de 6 letras', (bool) preg_match('/^[A-Z]{6}$/', $f['chave']) && $c['chave'] === null);
check('fechada não abre pelo código', $erro(fn() => Campanhas::herois($db, ['senha' => 'zana', 'codigo' => $f['codigo']]))?->status === 404);
check('fechada abre pela chave', Campanhas::herois($db, ['senha' => 'zana', 'chave' => strtolower($f['chave'])])['codigo'] === $f['codigo']);
check('chave errada é 404', $erro(fn() => Campanhas::herois($db, ['senha' => 'zana', 'chave' => 'BBBBBB']))?->status === 404);
check('lobby pede a senha', $erro(fn() => Campanhas::lobby($db, ['senha' => 'x']))?->status === 403);
$tf = Campanhas::criarHeroi($db, ['senha' => 'zana', 'chave' => $f['chave'], 'nome' => 'Rui', 'classe' => 'arqueiro', 'atributos' => $pontos])['token'];
check('o herói sabe a chave da campanha dele', Campanhas::eu($db, ['token' => $tf])['heroi']['chave'] === $f['chave']);
check('ninguém jogando: lobby vazio', Campanhas::lobby($db, ['senha' => 'zana'])['campanhas'] === []);
Mundo::consultar($db, ['token' => $t, 'ala' => 1, 'pos' => ['x' => 36.5, 'z' => 61.5, 'nivel' => 2]]);
Mundo::consultar($db, ['token' => $tf, 'ala' => 1, 'pos' => ['x' => 36.5, 'z' => 61.5]]);
$l = Campanhas::lobby($db, ['senha' => 'zana'])['campanhas'];
check('aberta com alguém jogando aparece no lobby, a fechada não', count($l) === 1 && $l[0]['codigo'] === $c['codigo'] && $l[0]['herois'][0]['nome'] === 'Ana' && $l[0]['herois'][0]['nivel'] === 2);
$db->exec('UPDATE campaigns SET acesso = acesso - 600');
check('parada há 10 min some do lobby', Campanhas::lobby($db, ['senha' => 'zana'])['campanhas'] === []);
