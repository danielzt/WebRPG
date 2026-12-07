// As habilidades das tabelas batem com o código: 5 por classe, nos níveis 1, 3, 5, 7 e 9, e cada uma tem o que fazer em combate.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const ENDERECO = process.env.TABELAS_URL || 'http://localhost:8090/webrpg/api/tabelas';
const T = await (await fetch(ENDERECO)).json();
const codigo = readFileSync(new URL('../../public/js/combate.js', import.meta.url), 'utf8');
const bloco = codigo.slice(codigo.indexOf('const HAB = {'), codigo.indexOf('const hab = (id)'));
const feitas = new Set([...bloco.matchAll(/^ {4}(\w+): \(hb\) =>/gm)].map((m) => m[1]));

test('cada classe tem 5 habilidades, nos níveis 1, 3, 5, 7 e 9', () => {
  for (const [id, c] of Object.entries(T.classes)) {
    assert.deepEqual(c.habilidades.map((h) => h.nivel), [1, 3, 5, 7, 9], id);
    assert.equal(new Set(c.habilidades.map((h) => h.id)).size, 5, `${id}: ids repetidos`);
    for (const h of c.habilidades) assert.ok(h.recarga > 0 && h.mana >= 0 && h.nome, `${id}.${h.id}`);
  }
});

test('toda habilidade tem o que fazer no combate', () => {
  for (const c of Object.values(T.classes)) for (const h of c.habilidades) assert.ok(feitas.has(h.id), `falta ${h.id} em combate.js`);
});

test('a última habilidade libera no nível que o herói alcança hoje', () => {
  for (const c of Object.values(T.classes)) assert.ok(c.habilidades.at(-1).nivel <= T.heroi.nivelAgora);
});
