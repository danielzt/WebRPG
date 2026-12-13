<?php
/**
 * Gestão (plano §11.4): ver e mudar todos os heróis e jogos. Área escondida: abre pelo código digitado no campo
 * "código do outro aparelho". Todo pedido leva a senha e o código, e toda mudança devolve a lista nova.
 * Quem estiver jogando com o que mudou é desconectado, senão o aparelho salvaria por cima.
 */
final class Gestao
{
    const CODIGO = '292910'; // só no servidor; o cliente não o tem. Só números: nunca bate com um código de jogador

    public static function pedido(PDO $db, array $in): array
    {
        Campanhas::conferirSenha($in);
        if (!is_string($in['codigo'] ?? null) || !hash_equals(self::CODIGO, trim($in['codigo']))) {
            usleep(500_000); // freia quem tenta adivinhar
            throw new ApiError('Não achei esse código. Confira no outro aparelho.', 404); // a mesma frase de juntar: não revela a área
        }
        $op = $in['op'] ?? 'lista';
        if ($op === 'lista') return self::lista($db);
        return Db::tx($db, function () use ($db, $in, $op) {
            $id = is_int($in['id'] ?? null) ? $in['id'] : 0;
            return match ($op) {
                'assistir' => Mundo::espiar($db, self::heroi($db, $id)),
                'heroi' => self::salvarHeroi($db, $id, $in),
                'jogar' => self::jogar($db, $id),
                'duplicar' => self::duplicar($db, $id, $in),
                'apagarHeroi' => self::apagarHeroi($db, $id),
                'jogo' => self::salvarJogo($db, $id, $in),
                'mundo' => self::mundo($db, $id, $in['acao'] ?? null),
                'apagarJogo' => self::apagarJogo($db, $id),
                default => throw new ApiError('Pedido inválido.'),
            };
        });
    }

    private static function lista(PDO $db): array
    {
        $jogos = [];
        foreach ($db->query('SELECT * FROM campaigns ORDER BY acesso DESC')->fetchAll() as $c) {
            $s = json_decode($c['state'], true) ?: [];
            $jogos[$c['id']] = ['id' => (int) $c['id'], 'codigo' => $c['codigo'], 'chave' => $c['chave'], 'criada' => (int) $c['criada'], 'acesso' => (int) $c['acesso'],
                'guardioes' => $s['guardioes'] ?? [], 'ouro' => $s['ouro'] ?? [],
                'arena' => Arena::publico($s['arena'] ?? null, false),
                'jogando' => array_keys(array_filter($s['pos'] ?? [], fn($p) => ($p['t'] ?? 0) > time() - Mundo::VISTO_HA))];
        }
        $herois = [];
        foreach ($db->query('SELECT h.*, j.codigo AS jogador FROM heroes h LEFT JOIN jogadores j ON j.id = h.jogador_id ORDER BY h.acesso DESC, h.id DESC')->fetchAll() as $h) {
            $c = $jogos[$h['campaign_id']] ?? null;
            $herois[] = ['id' => (int) $h['id'], 'nome' => $h['nome'], 'classe' => $h['classe'], 'jogador' => $h['jogador'], 'acesso' => (int) $h['acesso'],
                'jogo' => $c['id'] ?? null, 'ouro' => (int) ($c['ouro'][$h['id']] ?? 0), 'jogando' => $c !== null && in_array((int) $h['id'], $c['jogando'], true),
                'ficha' => json_decode($h['ficha'], true)];
        }
        $jogos = array_values(array_map(fn($c) => ['jogando' => count($c['jogando'])] + array_diff_key($c, ['ouro' => 1]), $jogos));
        return ['herois' => $herois, 'jogos' => $jogos, 'chaves' => self::chaves()];
    }

    /** Todas as chaves que um herói pode carregar: as dos Guardiões e as escritas nas alas (os fragmentos são à parte). */
    private static function chaves(): array
    {
        $t = Campanhas::tabelas();
        $todas = array_column($t['guardioes'], 'chave');
        foreach ($t['alasProntas'] as $n) {
            foreach (Ala::numero($n)->objetos as $o) {
                if ($o['tipo'] === 'chave') $todas[] = $o['nome'];
                foreach (['chave', 'leva'] as $k) if (isset($o['props'][$k])) array_push($todas, ...explode('+', $o['props'][$k]));
            }
        }
        return array_values(array_unique(array_filter($todas, fn($c) => !preg_match('/^frag\d$/', $c))));
    }

    private static function heroi(PDO $db, int $id): array
    {
        $q = $db->prepare('SELECT * FROM heroes WHERE id = ?');
        $q->execute([$id]);
        return $q->fetch() ?: throw new ApiError('Esse herói não existe mais.', 404);
    }

    private static function jogo(PDO $db, int $id): array
    {
        $q = $db->prepare('SELECT * FROM campaigns WHERE id = ?');
        $q->execute([$id]);
        return $q->fetch() ?: throw new ApiError('Esse jogo não existe mais.', 404);
    }

    private static function gravarEstado(PDO $db, int $jogo, array $s): void
    {
        $db->prepare('UPDATE campaigns SET state = ? WHERE id = ?')->execute([json_encode($s), $jogo]);
    }

    /** Troca o token: o aparelho que está com o herói passa a levar 401. Os 8 primeiros ficam: o mapa explorado usa. */
    private static function desconectar(PDO $db, int $id): string
    {
        $token = substr(self::heroi($db, $id)['token'], 0, 8) . bin2hex(random_bytes(12));
        $db->prepare('UPDATE heroes SET token = ? WHERE id = ?')->execute([$token, $id]);
        return $token;
    }

    private static function desconectarJogo(PDO $db, int $jogo): void
    {
        $q = $db->prepare('SELECT id FROM heroes WHERE campaign_id = ?');
        $q->execute([$jogo]);
        foreach ($q->fetchAll(PDO::FETCH_COLUMN) as $id) self::desconectar($db, (int) $id);
    }

    private static function salvarHeroi(PDO $db, int $id, array $in): array
    {
        $h = self::heroi($db, $id);
        $nome = Campanhas::conferirNome($in);
        $f = is_array($in['ficha'] ?? null) ? $in['ficha'] : [];
        // os mesmos limites do jogo, menos os de progresso: aqui dá para diminuir atributo e dar pontos
        $ficha = Campanhas::conferirFicha($in['ficha'] ?? null, ['atributos' => ['for' => 1, 'vig' => 1, 'int' => 1, 'agi' => 1], 'pontos' => 1000, 'nivel' => $f['nivel'] ?? 1]);
        $db->prepare('UPDATE heroes SET nome = ?, ficha = ? WHERE id = ?')->execute([$nome, json_encode($ficha), $id]);
        if ($h['campaign_id'] !== null) {
            $ouro = $in['ouro'] ?? null;
            if (!is_int($ouro) || $ouro < 0 || $ouro > 10_000_000) throw new ApiError('Ouro inválido.');
            $s = json_decode(self::jogo($db, (int) $h['campaign_id'])['state'], true) ?: [];
            $s['ouro'][(string) $id] = $ouro;
            unset($s['pos'][(string) $id]);
            self::gravarEstado($db, (int) $h['campaign_id'], $s);
        }
        self::desconectar($db, $id);
        return self::lista($db);
    }

    /** O token para este aparelho jogar com o herói (quem estava com ele sai). */
    private static function jogar(PDO $db, int $id): array
    {
        if (self::heroi($db, $id)['campaign_id'] === null) throw new ApiError('Esse herói ainda não está em nenhum jogo.', 409);
        return ['token' => self::desconectar($db, $id)];
    }

    /** Cópia sem mundo, nos heróis deste aparelho (para testar sem estragar o original). */
    private static function duplicar(PDO $db, int $id, array $in): array
    {
        $h = self::heroi($db, $id);
        $q = $db->prepare('SELECT id FROM jogadores WHERE token = ?');
        $q->execute([is_string($in['jogador'] ?? null) ? $in['jogador'] : '']);
        $dono = $q->fetchColumn() ?: $h['jogador_id'];
        $db->prepare('INSERT INTO heroes (jogador_id, nome, classe, ficha, token, criado, acesso) VALUES (?, ?, ?, ?, ?, ?, ?)')
            ->execute([$dono, mb_substr($h['nome'], 0, 10) . ' cópia', $h['classe'], $h['ficha'], bin2hex(random_bytes(16)), time(), time()]);
        return self::lista($db);
    }

    private static function apagarHeroi(PDO $db, int $id): array
    {
        $h = self::heroi($db, $id);
        if ($h['campaign_id'] !== null) Campanhas::mexerNoOuro($db, (int) $h['campaign_id'], (string) $id, null);
        $db->prepare('DELETE FROM heroes WHERE id = ?')->execute([$id]);
        return self::lista($db);
    }

    /** Os Guardiões vencidos do grupo. Desmarcar um apaga a vida guardada dele: volta inteiro. */
    private static function salvarJogo(PDO $db, int $id, array $in): array
    {
        $s = json_decode(self::jogo($db, $id)['state'], true) ?: [];
        $todos = Campanhas::tabelas()['guardioes'];
        $novos = $in['guardioes'] ?? null;
        if (!is_array($novos) || array_filter($novos, fn($g) => !is_string($g) || !isset($todos[$g]))) throw new ApiError('Guardião inválido.');
        $antes = $s['guardioes'] ?? [];
        $morada = Campanhas::moradas()['guardioes'];
        $apaga = $db->prepare("DELETE FROM castle_monsters WHERE campaign_id = ? AND ala = ? AND id = 'guardiao'");
        foreach (array_diff($antes, $novos) as $g) if (isset($morada[$g])) $apaga->execute([$id, $morada[$g]]);
        // as Sombras (sombrio-N, desafio-N) não aparecem na tela e ficam como estavam
        $s['guardioes'] = array_values(array_unique([...array_filter($antes, fn($g) => !isset($todos[$g])), ...$novos]));
        self::gravarEstado($db, $id, $s);
        self::desconectarJogo($db, $id);
        return self::lista($db);
    }

    private static function mundo(PDO $db, int $id, mixed $acao): array
    {
        $s = json_decode(self::jogo($db, $id)['state'], true) ?: [];
        $apagar = fn(string $tabela) => $db->prepare("DELETE FROM $tabela WHERE campaign_id = ?")->execute([$id]);
        switch ($acao) {
            case 'monstros': $apagar('castle_monsters'); $s['quebrados'] = []; break;
            case 'baus': $s['baus'] = []; break;
            case 'portas': $s['abertas'] = []; break;
            case 'santuarios': $s['acesos'] = []; break;
            case 'arena': // encerra o desafio em andamento na Arena
                unset($s['arena']);
                $db->prepare('DELETE FROM castle_monsters WHERE campaign_id = ? AND ala = ?')->execute([$id, Arena::ALA]);
                break;
            case 'zerar': // o mundo volta ao começo; o herói fica com nível, itens e ouro
                foreach (['castle_monsters', 'placar', 'placar2', 'fundo', 'desafio'] as $t) $apagar($t);
                $s = ['ouro' => $s['ouro'] ?? []];
                $q = $db->prepare('SELECT id, ficha FROM heroes WHERE campaign_id = ?');
                $q->execute([$id]);
                $grava = $db->prepare('UPDATE heroes SET ficha = ? WHERE id = ?');
                foreach ($q->fetchAll() as $h) $grava->execute([json_encode(array_merge(json_decode($h['ficha'], true), Campanhas::DO_MUNDO)), $h['id']]);
                $db->prepare('UPDATE heroi_mundo SET ficha = ? WHERE campaign_id = ?')->execute([json_encode(Campanhas::DO_MUNDO), $id]);
                break;
            default: throw new ApiError('Pedido inválido.');
        }
        self::gravarEstado($db, $id, $s);
        self::desconectarJogo($db, $id);
        return self::lista($db);
    }

    private static function apagarJogo(PDO $db, int $id): array
    {
        self::jogo($db, $id);
        self::desconectarJogo($db, $id);
        $db->prepare('DELETE FROM campaigns WHERE id = ?')->execute([$id]);
        return self::lista($db);
    }
}
