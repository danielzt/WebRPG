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

$e = Campanhas::entrar($db, $base + ['id' => $h['heroi']['id']]);
check('token antigo deixa de valer', $erro(fn() => Campanhas::eu($db, ['token' => $h['token']]))?->status === 401);
$t = $e['token'];
$ficha = Campanhas::eu($db, ['token' => $t])['heroi']['ficha'];

$sobe = ['nivel' => 2, 'xp' => 25, 'pontos' => 0, 'atributos' => ['for' => 9] + $ficha['atributos'], 'ouro' => 30, 'saco' => ['ala' => 1, 'x' => 3.5, 'z' => 7.5, 'ouro' => 4, 'pocoes' => 1]] + $ficha;
Campanhas::salvar($db, ['token' => $t, 'ficha' => $sobe]);
$salva = Campanhas::eu($db, ['token' => $t])['heroi']['ficha'];
check('ficha salva', $salva['nivel'] === 2 && $salva['ouro'] === 30 && $salva['saco']['ouro'] === 4);
check('pontos demais não salva', $erro(fn() => Campanhas::salvar($db, ['token' => $t, 'ficha' => ['atributos' => ['for' => 30] + $salva['atributos']] + $salva])) !== null);
check('atributo não desce', $erro(fn() => Campanhas::salvar($db, ['token' => $t, 'ficha' => ['atributos' => ['vig' => 1, 'for' => 13] + $salva['atributos']] + $salva])) !== null);
check('nível não pula 10 de uma vez', $erro(fn() => Campanhas::salvar($db, ['token' => $t, 'ficha' => ['nivel' => 12] + $salva])) !== null);
check('lista com texto gigante não salva', $erro(fn() => Campanhas::salvar($db, ['token' => $t, 'ficha' => ['baus' => [str_repeat('x', 99)]] + $salva])) !== null);
$extra = Campanhas::salvar($db, ['token' => $t, 'ficha' => ['hack' => 1] + $salva]);
check('chave desconhecida é jogada fora', !isset(Campanhas::eu($db, ['token' => $t])['heroi']['ficha']['hack']));

for ($i = 0; $i < 3; $i++) Campanhas::criarHeroi($db, $base + ['nome' => "H$i", 'classe' => 'mago', 'atributos' => $pontos]);
check('no máximo 4 heróis', $erro(fn() => Campanhas::criarHeroi($db, $base + ['nome' => 'Quinto', 'classe' => 'mago', 'atributos' => $pontos]))?->status === 409);
