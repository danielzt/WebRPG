<?php
// incluído por tests/run.php: a área de gestão (src/Gestao.php)
$db = Db::open(':memory:');
$erro = function (callable $fn): ?ApiError { try { $fn(); return null; } catch (ApiError $e) { return $e; } };
$g = fn(string $op, array $d = []) => Gestao::pedido($db, ['senha' => 'zana', 'codigo' => '292910', 'op' => $op] + $d);

$c = Campanhas::criar($db, ['senha' => 'zana']);
$r = heroiEm($db, ['senha' => 'zana', 'codigo' => $c['codigo'], 'nome' => 'Teste', 'classe' => 'mago', 'atributos' => ['for' => 2, 'vig' => 2, 'int' => 0, 'agi' => 1]]);
$tk = $r['token']; $id = $r['heroi']['id'];
Mundo::consultar($db, ['token' => $tk, 'ala' => 1, 'pos' => ['x' => 36.5, 'z' => 61.5], 'eventos' => [['ouro' => 40]]]);

check('gestão: código errado é 404', $erro(fn() => Gestao::pedido($db, ['senha' => 'zana', 'codigo' => '0000000']))?->status === 404);
check('gestão: pede a senha', $erro(fn() => Gestao::pedido($db, ['codigo' => '292910']))?->status === 403);
$l = $g('lista');
$h = $l['herois'][0]; $jogo = $h['jogo'];
check('gestão: lista heróis e jogos, com ouro e quem joga', $h['nome'] === 'Teste' && $h['ouro'] === 40 && $h['jogando'] && $l['jogos'][0]['jogando'] === 1);
check('gestão: a lista não leva tokens', !str_contains(json_encode($l), $tk));
check('gestão: chaves das alas e dos Guardiões, sem fragmentos', in_array('ferro', $l['chaves'], true) && in_array('coroa', $l['chaves'], true) && !in_array('frag1', $l['chaves'], true));

$v = $g('assistir', ['id' => $id]);
check('gestão: assistir vê a ala e o herói, sem token', $v['ala'] === 1 && $v['amigos'][0]['id'] === $id && $v['amigos'][0]['x'] === 36.5 && !str_contains(json_encode($v), $tk));
check('gestão: quem é assistido fica sabendo, para consultar mais rápido', Mundo::consultar($db, ['token' => $tk, 'ala' => 1])['assistido'] === true);
check('gestão: assistir não desconecta quem joga', Campanhas::eu($db, ['token' => $tk])['heroi']['id'] === $id);

$f = $h['ficha'];
$f['nivel'] = 20; $f['atributos'] = ['for' => 1, 'vig' => 40, 'int' => 2, 'agi' => 3]; $f['pontos'] = 50;
$f['mochila'] = [['id' => 'g1', 't' => 'anel', 'b' => 'rubi', 'r' => 'dourado', 'n' => 20, 'm' => 3]];
$l = $g('heroi', ['id' => $id, 'nome' => 'Editado', 'ficha' => $f, 'ouro' => 999]);
$h = $l['herois'][0];
check('gestão: grava nível, atributo menor, itens, nome e ouro', $h['nome'] === 'Editado' && $h['ficha']['nivel'] === 20 && $h['ficha']['atributos']['for'] === 1 && $h['ficha']['mochila'][0]['b'] === 'rubi' && $h['ouro'] === 999);
check('gestão: quem jogava é desconectado', $erro(fn() => Campanhas::salvar($db, ['token' => $tk, 'ficha' => $f]))?->status === 401);
check('gestão: ficha inválida não grava', $erro(fn() => $g('heroi', ['id' => $id, 'nome' => 'X', 'ficha' => ['nivel' => 99] + $f, 'ouro' => 1])) !== null && $g('lista')['herois'][0]['nome'] === 'Editado');

check('gestão: assistir quem não está jogando é 409', $erro(fn() => $g('assistir', ['id' => $id]))?->status === 409);

$novo = $g('jogar', ['id' => $id])['token'];
check('gestão: jogar dá um token novo que vale, com o mesmo começo (mapa explorado)', Campanhas::eu($db, ['token' => $novo])['heroi']['nome'] === 'Editado' && substr($novo, 0, 8) === substr($tk, 0, 8));

$eu = Campanhas::jogador($db, ['senha' => 'zana']);
$l = $g('duplicar', ['id' => $id, 'jogador' => $eu['jogador']]);
check('gestão: a cópia vai para este aparelho, sem mundo', count($l['herois']) === 2 && Campanhas::meus($db, $eu)['herois'][0]['mundos'] === []);
$copia = Campanhas::meus($db, $eu)['herois'][0]['id'];
check('gestão: apagar herói', count($g('apagarHeroi', ['id' => $copia])['herois']) === 1);

$l = $g('jogo', ['id' => $jogo, 'guardioes' => ['rei-gosmas']]);
check('gestão: marca Guardião vencido', $l['jogos'][0]['guardioes'] === ['rei-gosmas']);
check('gestão: Guardião que não existe', $erro(fn() => $g('jogo', ['id' => $jogo, 'guardioes' => ['ninguem']]))?->status === 400);
check('gestão: ação que não existe', $erro(fn() => $g('mundo', ['id' => $jogo, 'acao' => 'x']))?->status === 400);
$l = $g('mundo', ['id' => $jogo, 'acao' => 'zerar']);
check('gestão: zerar volta o mundo e guarda nível e ouro', $l['jogos'][0]['guardioes'] === [] && $l['herois'][0]['ficha']['ala'] === 0 && $l['herois'][0]['ficha']['nivel'] === 20 && $l['herois'][0]['ouro'] === 999);
$l = $g('apagarJogo', ['id' => $jogo]);
check('gestão: apagar o jogo deixa o herói sem mundo', $l['jogos'] === [] && $l['herois'][0]['jogo'] === null);
