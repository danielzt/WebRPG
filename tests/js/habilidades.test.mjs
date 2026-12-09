// As habilidades das tabelas batem com o código: 5 por classe, nos níveis 1, 3, 5, 7 e 9 (o Mago tem 7, teclas 1 a 7),
// e cada uma tem o que fazer em combate.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const ENDERECO = process.env.TABELAS_URL || 'http://localhost:8090/webrpg/api/tabelas';
const T = await (await fetch(ENDERECO)).json();
const codigo = readFileSync(new URL('../../public/js/combate.js', import.meta.url), 'utf8');
const bloco = codigo.slice(codigo.indexOf('const HAB = {'), codigo.indexOf('const hab = (id)'));
const feitas = new Set([...bloco.matchAll(/^ {4}(\w+): \(hb\) =>/gm)].map((m) => m[1]));
const NIVEIS = { mago: [1, 3, 4, 5, 7, 8, 9, 10] }; // as outras: 1, 3, 5, 7 e 9 (o Mago tem 8: a Luz do Caminho no 10)

test('cada classe tem as habilidades nos seus níveis, sem id repetido', () => {
  for (const [id, c] of Object.entries(T.classes)) {
    const niveis = NIVEIS[id] || [1, 3, 5, 7, 9];
    assert.deepEqual(c.habilidades.map((h) => h.nivel), niveis, id);
    assert.equal(new Set(c.habilidades.map((h) => h.id)).size, niveis.length, `${id}: ids repetidos`);
    for (const h of c.habilidades) assert.ok(h.recarga > 0 && h.mana >= 0 && h.nome, `${id}.${h.id}`);
  }
});

test('cada habilidade tem a sua tecla e o seu botão (1 a 8)', () => {
  const html = readFileSync(new URL('../../public/index.html', import.meta.url), 'utf8');
  const teclas = readFileSync(new URL('../../public/js/controles.js', import.meta.url), 'utf8');
  for (const [id, c] of Object.entries(T.classes)) c.habilidades.forEach((h, i) => {
    assert.ok(html.includes(`data-acao="hab${i + 1}"`), `${id}.${h.id}: falta o botão hab${i + 1}`);
    assert.ok(teclas.includes(`Digit${i + 1}: 'hab${i + 1}'`), `${id}.${h.id}: falta a tecla ${i + 1}`);
  });
});

test('toda habilidade tem o que fazer no combate', () => {
  for (const c of Object.values(T.classes)) for (const h of c.habilidades) assert.ok(feitas.has(h.id), `falta ${h.id} em combate.js`);
});

test('a última habilidade libera no nível que o herói alcança hoje', () => {
  for (const c of Object.values(T.classes)) assert.ok(c.habilidades.at(-1).nivel <= T.heroi.nivelAgora);
});
