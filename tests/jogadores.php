<?php
// incluído por tests/run.php: o herói é do jogador e troca de mundo; a migração dos heróis de antes do jogador
$db = Db::open(':memory:');
$erro = function (callable $fn): ?ApiError { try { $fn(); return null; } catch (ApiError $e) { return $e; } };
$pontos = ['for' => 2, 'vig' => 2, 'int' => 0, 'agi' => 1];
$a = Campanhas::criar($db, ['senha' => 'zana']);
$b = Campanhas::criar($db, ['senha' => 'zana', 'aberta' => false]);
$emA = ['senha' => 'zana', 'codigo' => $a['codigo']];
$emB = ['senha' => 'zana', 'chave' => $b['chave']];

check('jogador pede a senha', $erro(fn() => Campanhas::jogador($db, ['senha' => 'x']))?->status === 403);
$eu = Campanhas::jogador($db, ['senha' => 'zana']);
check('jogador ganha código de 6 letras', (bool) preg_match('/^[A-Z]{6}$/', $eu['codigo']));
$r = Campanhas::criarHeroi($db, $eu + ['senha' => 'zana', 'nome' => 'Bruna', 'classe' => 'mago', 'atributos' => $pontos]);
$bruna = $r['heroi']['id']; $tk = $r['token'];
$meus = Campanhas::meus($db, $eu)['herois'];
check('herói novo é do jogador e ainda sem mundo', count($meus) === 1 && $meus[0]['token'] === $tk && $meus[0]['mundos'] === []);
check('sem mundo não joga', $erro(fn() => Mundo::consultar($db, ['token' => $tk, 'ala' => 0]))?->status === 409);

Campanhas::entrar($db, $emA + $eu + ['heroi' => $bruna]);
Mundo::consultar($db, ['token' => $tk, 'ala' => 1, 'pos' => ['x' => 36.5, 'z' => 61.5], 'eventos' => [['ouro' => 40]]]);
$f = Campanhas::eu($db, ['token' => $tk])['heroi']['ficha'];
Campanhas::salvar($db, ['token' => $tk, 'ficha' => ['ala' => 1, 'chaves' => ['bronze'], 'nivel' => 3, 'pontos' => 0] + $f]);

$outro = Campanhas::jogador($db, ['senha' => 'zana']);
check('herói de outro jogador não entra', $erro(fn() => Campanhas::entrar($db, $emB + $outro + ['heroi' => $bruna]))?->status === 403);
check('herói de outro jogador não é renomeado', $erro(fn() => Campanhas::renomear($db, $outro + ['senha' => 'zana', 'heroi' => $bruna, 'nome' => 'Xis']))?->status === 403);
check('nome vazio não renomeia', $erro(fn() => Campanhas::renomear($db, $eu + ['senha' => 'zana', 'heroi' => $bruna, 'nome' => ' ']))?->status === 400);
Campanhas::renomear($db, $eu + ['senha' => 'zana', 'heroi' => $bruna, 'nome' => '  Bruna  Maga ']);
check('renomear troca o nome (espaços arrumados)', Campanhas::meus($db, $eu)['herois'][0]['nome'] === 'Bruna Maga');
Campanhas::renomear($db, $eu + ['senha' => 'zana', 'heroi' => $bruna, 'nome' => 'Bruna']);

Campanhas::entrar($db, $emB + $eu + ['heroi' => $bruna]);
$f = Campanhas::eu($db, ['token' => $tk])['heroi']['ficha'];
check('mundo novo: começa na Vila, sem as chaves de lá', $f['ala'] === 0 && $f['chaves'] === [] && $f['pos'] === null);
check('o nível vai junto', $f['nivel'] === 3);
check('o ouro vai junto', Mundo::consultar($db, ['token' => $tk, 'ala' => 0])['ouro'] === 40);
check('o outro mundo esquece o ouro dela', !isset(json_decode($db->query("SELECT state FROM campaigns WHERE codigo = '{$a['codigo']}'")->fetchColumn(), true)['ouro'][(string) $bruna]));
check('a campanha velha ainda lista a Bruna', Campanhas::herois($db, $emA)['herois'][0]['nome'] === 'Bruna');
$m = Campanhas::meus($db, $eu)['herois'][0]['mundos'];
check('meus: o mundo atual primeiro, depois onde já jogou', count($m) === 2 && $m[0]['atual'] && $m[0]['chave'] === $b['chave'] && !$m[1]['atual'] && $m[1]['ala'] === 1);

Campanhas::entrar($db, $emA + $eu + ['heroi' => $bruna]);
$f = Campanhas::eu($db, ['token' => $tk])['heroi']['ficha'];
check('voltando: continua de onde parou', $f['ala'] === 1 && $f['chaves'] === ['bronze'] && $f['nivel'] === 3);
check('entrar de novo onde já está não muda nada', Campanhas::entrar($db, $emA + $eu + ['heroi' => $bruna]) === ['ok' => true]);

// limite de 8 heróis por campanha, contando quem já jogou nela; quem já jogou sempre volta
$c = Campanhas::criar($db, ['senha' => 'zana']);
$emC = ['senha' => 'zana', 'codigo' => $c['codigo']];
Campanhas::entrar($db, $emC + $eu + ['heroi' => $bruna]);
for ($i = 0; $i < 7; $i++) heroiEm($db, $emC + ['nome' => "H$i", 'classe' => 'mago', 'atributos' => $pontos]);
Campanhas::entrar($db, $emA + $eu + ['heroi' => $bruna]);
check('campanha cheia: o nono não entra', $erro(fn() => heroiEm($db, $emC + ['nome' => 'Nono', 'classe' => 'mago', 'atributos' => $pontos]))?->status === 409);
check('quem já jogou nela volta mesmo cheia', Campanhas::entrar($db, $emC + $eu + ['heroi' => $bruna]) === ['ok' => true]);

// juntar: os heróis deste aparelho passam para o jogador do código
Campanhas::criarHeroi($db, $outro + ['senha' => 'zana', 'nome' => 'Pipoca', 'classe' => 'arqueiro', 'atributos' => $pontos]);
check('código errado não junta', $erro(fn() => Campanhas::juntar($db, ['jogador' => $outro['jogador'], 'senha' => 'zana', 'codigo' => 'BBBBBB']))?->status === 404);
$j = Campanhas::juntar($db, ['senha' => 'zana', 'jogador' => $outro['jogador'], 'codigo' => strtolower($eu['codigo'])]);
check('juntar devolve o jogador do código', $j === $eu);
check('os heróis se juntam', count(Campanhas::meus($db, $eu)['herois']) === 2);
check('o jogador deste aparelho deixa de existir', $erro(fn() => Campanhas::meus($db, $outro))?->status === 401);

// campanha apagada: o herói fica, sem mundo
$db->prepare('DELETE FROM campaigns WHERE id = (SELECT campaign_id FROM heroes WHERE id = ?)')->execute([$bruna]);
check('campanha apagada não apaga o herói', Campanhas::eu($db, ['token' => $tk])['heroi']['campanha'] === null);
check('e ele pode entrar em outro mundo', Campanhas::entrar($db, $emB + $eu + ['heroi' => $bruna]) === ['ok' => true]);

// migração: um banco de antes do jogador (heróis presos à campanha), com os heróis de dois navegadores
$arquivo = tempnam(sys_get_temp_dir(), 'lume');
$velho = new PDO("sqlite:$arquivo");
$velho->exec("CREATE TABLE campaigns (id INTEGER PRIMARY KEY, codigo TEXT NOT NULL UNIQUE, criada INTEGER NOT NULL, acesso INTEGER NOT NULL, state TEXT NOT NULL DEFAULT '{}', chave TEXT)");
$velho->exec('CREATE TABLE heroes (id INTEGER PRIMARY KEY, campaign_id INTEGER NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
    nome TEXT NOT NULL, classe TEXT NOT NULL, ficha TEXT NOT NULL, token TEXT NOT NULL UNIQUE, criado INTEGER NOT NULL, acesso INTEGER NOT NULL)');
$agora = time();
$velho->exec("INSERT INTO campaigns (id, codigo, criada, acesso, state) VALUES (7, 'KKKKK', $agora, $agora, '{\"ouro\":{\"1\":55}}')");
$fichaVelha = json_encode(['nivel' => 5, 'ala' => 2, 'chaves' => ['prata']] + $f);
$velho->exec("INSERT INTO heroes VALUES (1, 7, 'Tonhão', 'guerreiro', '$fichaVelha', 'tk1', $agora, $agora), (2, 7, 'Mel', 'arqueiro', '$fichaVelha', 'tk2', $agora, $agora)");
$velho = null;
$db = Db::open($arquivo);
Db::open($arquivo); // a segunda abertura não refaz nada
$migrado = $db->query('SELECT id, campaign_id, jogador_id, ficha FROM heroes ORDER BY id')->fetchAll();
check('migração: os heróis continuam no mundo deles, sem dono', count($migrado) === 2 && (int) $migrado[0]['campaign_id'] === 7 && $migrado[0]['jogador_id'] === null && $migrado[0]['ficha'] === $fichaVelha);
$pc = Campanhas::jogador($db, ['senha' => 'zana', 'herois' => ['tk1', 'nao-existe']]);
$cel = Campanhas::jogador($db, ['senha' => 'zana', 'herois' => ['tk1', 'tk2']]);
check('o navegador adota os heróis que conhecia', array_column(Campanhas::meus($db, $pc)['herois'], 'nome') === ['Tonhão']);
check('herói já adotado não muda de dono', array_column(Campanhas::meus($db, $cel)['herois'], 'nome') === ['Mel']);
$m = Campanhas::meus($db, $pc)['herois'][0];
check('migrado: o mundo atual é a campanha dele, na ala onde parou', $m['mundos'] === [['codigo' => 'KKKKK', 'chave' => null, 'ala' => 2, 'atual' => true]] && $m['nivel'] === 5);
check('migrado: o ouro continua lá', Mundo::consultar($db, ['token' => 'tk1', 'ala' => 2])['ouro'] === 55);
$db->exec('DELETE FROM campaigns');
check('migrado: apagar a campanha não apaga mais o herói', (int) $db->query('SELECT COUNT(*) FROM heroes')->fetchColumn() === 2);
$db = null;
@unlink($arquivo); @unlink("$arquivo-wal"); @unlink("$arquivo-shm");
