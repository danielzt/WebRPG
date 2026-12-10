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
check('classe inventada não entra', $erro(fn() => heroiEm($db, $base + ['nome' => 'Ana', 'classe' => 'ninja', 'atributos' => $pontos])) !== null);
check('mais de 5 pontos não entra', $erro(fn() => heroiEm($db, $base + ['nome' => 'Ana', 'classe' => 'mago', 'atributos' => ['for' => 9] + $pontos])) !== null);
check('nome vazio não entra', $erro(fn() => heroiEm($db, $base + ['nome' => '  ', 'classe' => 'mago', 'atributos' => $pontos])) !== null);
$h = heroiEm($db, $base + ['nome' => 'Ana', 'classe' => 'guerreiro', 'atributos' => $pontos]);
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
check('o nível pode subir vários de uma vez (um chefe forte dá muito XP)', $erro(fn() => Campanhas::conferirFicha(['nivel' => 12] + $salva, $salva)) === null);
check('lista com texto gigante não salva', $erro(fn() => Campanhas::salvar($db, ['token' => $t, 'ficha' => ['baus' => [str_repeat('x', 99)]] + $salva])) !== null);
$extra = Campanhas::salvar($db, ['token' => $t, 'ficha' => ['hack' => 1] + $salva]);
check('chave desconhecida é jogada fora', !isset(Campanhas::eu($db, ['token' => $t])['heroi']['ficha']['hack']));

// itens (marco 7): mochila, arma, armadura e pedidos
$espada = ['id' => 'abc123', 't' => 'arma', 'b' => 'guerreiro', 'r' => 'verde', 'n' => 2, 'm' => 1];
$couro = ['id' => 'def456', 't' => 'armadura', 'b' => 'couro', 'r' => 'comum', 'n' => 1, 'm' => 0];
$salva = Campanhas::eu($db, ['token' => $t])['heroi']['ficha'];
check('ficha antiga sem itens ainda salva', Campanhas::salvar($db, ['token' => $t, 'ficha' => array_diff_key($salva, ['mochila' => 1, 'arma' => 1, 'armadura' => 1, 'pedidos' => 1])]) !== null);
Campanhas::salvar($db, ['token' => $t, 'ficha' => ['mochila' => [$couro], 'arma' => $espada, 'armadura' => null] + $salva]);
$com = Campanhas::eu($db, ['token' => $t])['heroi']['ficha'];
check('itens salvos', $com['arma'] === $espada && $com['mochila'] === [$couro]);
foreach ([['r' => 'roxo'], ['m' => 4], ['b' => 'pirata'], ['n' => 0], ['id' => str_repeat('x', 13)], ['t' => 'anel']] as $ruim) {
    check('item inválido não salva: ' . json_encode($ruim), $erro(fn() => Campanhas::salvar($db, ['token' => $t, 'ficha' => ['arma' => $ruim + $espada] + $com])) !== null);
}
Campanhas::salvar($db, ['token' => $t, 'ficha' => ['saco' => ['ala' => 1, 'x' => 3.5, 'z' => 7.5, 'ouro' => 0, 'pocoes' => 2, 'arma' => $espada, 'armadura' => null]] + $com]);
check('saco guarda a arma de quem caiu', Campanhas::eu($db, ['token' => $t])['heroi']['ficha']['saco']['arma'] === $espada);
check('saco com item inválido não salva', $erro(fn() => Campanhas::salvar($db, ['token' => $t, 'ficha' => ['saco' => ['ala' => 1, 'x' => 3.5, 'z' => 7.5, 'ouro' => 0, 'pocoes' => 2, 'arma' => ['r' => 'roxo'] + $espada]] + $com])) !== null);
check('mochila com mais de 12 itens salva', $erro(fn() => Campanhas::salvar($db, ['token' => $t, 'ficha' => ['mochila' => array_fill(0, 13, $couro)] + $com])) === null);
check('mochila cheia demais não salva', $erro(fn() => Campanhas::salvar($db, ['token' => $t, 'ficha' => ['mochila' => array_fill(0, 1001, $couro)] + $com])) !== null);
Campanhas::salvar($db, ['token' => $t, 'ficha' => ['arma' => ['dano' => 999] + $espada] + $com]);
check('campo extra do item é jogado fora', !isset(Campanhas::eu($db, ['token' => $t])['heroi']['ficha']['arma']['dano']));

// encantos (marco 15) e pets (marco 14)
Campanhas::salvar($db, ['token' => $t, 'ficha' => ['arma' => ['e' => 'fogo'] + $espada, 'pets' => ['raposa', 'vagalume'], 'pet' => 'raposa'] + $com]);
$com2 = Campanhas::eu($db, ['token' => $t])['heroi']['ficha'];
check('arma encantada e pets salvos', $com2['arma']['e'] === 'fogo' && $com2['pets'] === ['raposa', 'vagalume'] && $com2['pet'] === 'raposa');
check('encanto inventado não salva', $erro(fn() => Campanhas::salvar($db, ['token' => $t, 'ficha' => ['arma' => ['e' => 'raio'] + $espada] + $com2])) !== null);
check('armadura encantada não salva', $erro(fn() => Campanhas::salvar($db, ['token' => $t, 'ficha' => ['armadura' => ['e' => 'fogo'] + $couro] + $com2])) !== null);
check('pet inventado não salva', $erro(fn() => Campanhas::salvar($db, ['token' => $t, 'ficha' => ['pets' => ['unicornio']] + $com2])) !== null);
check('pet que não comprou não acompanha', $erro(fn() => Campanhas::salvar($db, ['token' => $t, 'ficha' => ['pet' => 'dragao'] + $com2])) !== null);
check('lista de pets com objeto não salva', $erro(fn() => Campanhas::salvar($db, ['token' => $t, 'ficha' => ['pets' => [['x' => 1]], 'pet' => null] + $com2])) !== null);
Campanhas::salvar($db, ['token' => $t, 'ficha' => array_diff_key($com2, ['pets' => 1, 'pet' => 1])]);
$sem = Campanhas::eu($db, ['token' => $t])['heroi']['ficha'];
check('ficha sem pets não apaga os que o herói tinha', $sem['pets'] === ['raposa', 'vagalume'] && $sem['pet'] === null);

for ($i = 0; $i < 7; $i++) heroiEm($db, $base + ['nome' => "H$i", 'classe' => 'mago', 'atributos' => $pontos]);
check('no máximo 8 heróis', $erro(fn() => heroiEm($db, $base + ['nome' => 'Nono', 'classe' => 'mago', 'atributos' => $pontos]))?->status === 409);

// campanha fechada: só pela chave, e nunca no lobby
$f = Campanhas::criar($db, ['senha' => 'zana', 'aberta' => false]);
check('fechada ganha chave de 6 letras', (bool) preg_match('/^[A-Z]{6}$/', $f['chave']) && $c['chave'] === null);
check('fechada não abre pelo código', $erro(fn() => Campanhas::herois($db, ['senha' => 'zana', 'codigo' => $f['codigo']]))?->status === 404);
check('fechada abre pela chave', Campanhas::herois($db, ['senha' => 'zana', 'chave' => strtolower($f['chave'])])['codigo'] === $f['codigo']);
check('chave errada é 404', $erro(fn() => Campanhas::herois($db, ['senha' => 'zana', 'chave' => 'BBBBBB']))?->status === 404);
check('lobby pede a senha', $erro(fn() => Campanhas::lobby($db, ['senha' => 'x']))?->status === 403);
$tf = heroiEm($db, ['senha' => 'zana', 'chave' => $f['chave'], 'nome' => 'Rui', 'classe' => 'arqueiro', 'atributos' => $pontos])['token'];
check('o herói sabe a chave da campanha dele', Campanhas::eu($db, ['token' => $tf])['heroi']['chave'] === $f['chave']);
check('ninguém jogando: lobby vazio', Campanhas::lobby($db, ['senha' => 'zana'])['campanhas'] === []);
Mundo::consultar($db, ['token' => $t, 'ala' => 1, 'pos' => ['x' => 36.5, 'z' => 61.5, 'nivel' => 2]]);
Mundo::consultar($db, ['token' => $tf, 'ala' => 1, 'pos' => ['x' => 36.5, 'z' => 61.5]]);
$l = Campanhas::lobby($db, ['senha' => 'zana'])['campanhas'];
check('aberta com alguém jogando aparece no lobby, a fechada não', count($l) === 1 && $l[0]['codigo'] === $c['codigo'] && $l[0]['herois'][0]['nome'] === 'Ana' && $l[0]['herois'][0]['nivel'] === 2);
$db->exec('UPDATE campaigns SET acesso = acesso - 600');
check('parada há 10 min some do lobby', Campanhas::lobby($db, ['senha' => 'zana'])['campanhas'] === []);

// peças e relíquias (marco 17)
$botas = ['id' => 'bot001', 't' => 'botas', 'b' => 'leves', 'r' => 'comum', 'n' => 1, 'm' => 0];
$f17 = Campanhas::eu($db, ['token' => $t])['heroi']['ficha'];
Campanhas::salvar($db, ['token' => $t, 'ficha' => ['botas' => $botas, 'mochila' => [['t' => 'anel', 'b' => 'rubi', 'id' => 'anl001'] + $botas], 'reliquias' => ['rei-gosmas'], 'reliquia' => 'rei-gosmas'] + $f17]);
$g17 = Campanhas::eu($db, ['token' => $t])['heroi']['ficha'];
check('botas, anel na mochila e relíquia salvos', $g17['botas'] === $botas && $g17['mochila'][0]['t'] === 'anel' && $g17['reliquia'] === 'rei-gosmas' && $g17['luvas'] === null);
check('botas no espaço do anel não salvam', $erro(fn() => Campanhas::salvar($db, ['token' => $t, 'ficha' => ['anel' => $botas] + $g17])) !== null);
check('peça de tipo inventado não salva', $erro(fn() => Campanhas::salvar($db, ['token' => $t, 'ficha' => ['botas' => ['b' => 'aladas'] + $botas] + $g17])) !== null);
check('relíquia inventada não salva', $erro(fn() => Campanhas::salvar($db, ['token' => $t, 'ficha' => ['reliquias' => ['coroa-falsa']] + $g17])) !== null);
check('relíquia que não ganhou não equipa', $erro(fn() => Campanhas::salvar($db, ['token' => $t, 'ficha' => ['reliquia' => 'malvar'] + $g17])) !== null);

// pets que crescem (marco 18): vitórias por pet
$h18 = Campanhas::eu($db, ['token' => $t])['heroi']['ficha'];
Campanhas::salvar($db, ['token' => $t, 'ficha' => ['petVitorias' => ['raposa' => 12]] + $h18]);
check('vitórias do pet salvas', Campanhas::eu($db, ['token' => $t])['heroi']['ficha']['petVitorias'] === ['raposa' => 12]);
check('vitórias de pet inventado não salvam', $erro(fn() => Campanhas::salvar($db, ['token' => $t, 'ficha' => ['petVitorias' => ['grifo' => 3]] + $h18])) !== null);
check('vitórias negativas não salvam', $erro(fn() => Campanhas::salvar($db, ['token' => $t, 'ficha' => ['petVitorias' => ['raposa' => -1]] + $h18])) !== null);

// mercenários: acima do máximo, a ficha salva com os primeiros (o máximo caiu de 5 para 1 em 2026-12-09)
$fm = Campanhas::eu($db, ['token' => $t])['heroi']['ficha'];
$merc = fn($i) => ['id' => "mer00$i", 'classe' => 'arqueiro', 'nivel' => 1, 'nome' => "M$i", 'vida' => 10];
Campanhas::salvar($db, ['token' => $t, 'ficha' => ['mercenarios' => [$merc(1), $merc(2), $merc(3), $merc(4)]] + $fm]);
$sm = Campanhas::eu($db, ['token' => $t])['heroi']['ficha']['mercenarios'];
check('mercenários demais: salva só os primeiros', count($sm) === Campanhas::tabelas()['mercenarios']['max'] && $sm[0]['id'] === 'mer001');

// ---- um lugar de cada vez: quem entra por último fica com o herói ----
(function () {
    $db = Db::open(':memory:');
    $c = Campanhas::criar($db, ['senha' => 'zana']);
    $t = heroiEm($db, ['senha' => 'zana', 'codigo' => $c['codigo'], 'nome' => 'Ana', 'classe' => 'guerreiro', 'atributos' => ['for' => 2, 'vig' => 2, 'int' => 0, 'agi' => 1]])['token'];
    $ficha = Campanhas::eu($db, ['token' => $t, 'sessao' => 'celular'])['heroi']['ficha'];
    Campanhas::eu($db, ['token' => $t, 'sessao' => 'pc']);
    $cai = function (callable $fn): bool { try { $fn(); return false; } catch (ApiError $e) { return $e->getMessage() === 'Este herói entrou em outro lugar.'; } };
    check('quem entrou antes não salva mais', $cai(fn() => Campanhas::salvar($db, ['token' => $t, 'sessao' => 'celular', 'ficha' => $ficha])));
    check('quem entrou antes não vê mais o mundo', $cai(fn() => Mundo::consultar($db, ['token' => $t, 'sessao' => 'celular', 'ala' => 0])));
    check('quem entrou por último joga', !$cai(fn() => Campanhas::salvar($db, ['token' => $t, 'sessao' => 'pc', 'ficha' => $ficha])));
})();
