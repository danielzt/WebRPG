// A ficha das Sombras (Catacumbas e Desafio da Semana) feita no celular tem de bater com a do servidor (Campanhas::guardiao,
// conferida em tests/alas.php com os mesmos números).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defGuardiao } from '../../public/js/combate.js';

const ENDERECO = process.env.TABELAS_URL || 'http://localhost:8090/webrpg/api/tabelas';
const T = await (await fetch(ENDERECO)).json();

test('a Sombra do andar 10 e a do desafio saem com os números do servidor', () => {
  const s = defGuardiao(T, 'sombrio-10');
  assert.equal(s.nome, 'Sombra do Kraken de Cristal');
  assert.equal(s.roteiro, 'kraken-cristal');
  assert.equal(s.vida, 2064); assert.equal(s.dano, 18.7); assert.equal(s.nivel, 28);
  assert.equal(s.final, undefined); assert.equal(s.fimAto2, undefined);
  const d = defGuardiao(T, 'desafio-202650');
  assert.equal(d.roteiro, 'carvalho-anciao'); assert.equal(d.nivel, 30); assert.equal(d.vida, 2242); assert.ok(d.desafio);
  assert.equal(defGuardiao(T, 'rei-gosmas'), T.guardioes['rei-gosmas'], 'os das tabelas vêm como estão');
  assert.equal(defGuardiao(T, 'qualquer'), null);
});
