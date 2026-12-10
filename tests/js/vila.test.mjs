// A silhueta da Vila (vila3d.js): os retângulos de telhado, torre e telheiro escritos na [ala].
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { retangulos, dentroDe } from '../../public/js/vila3d.js';

const texto = readFileSync(new URL('../../src/mundo/ala0.txt', import.meta.url), 'utf8').split(/\r?\n/);
const grade = texto.slice(texto.indexOf('[mapa]') + 1, texto.indexOf('[salas]')).filter((l) => l);
const chave = (k) => texto.find((l) => l.startsWith(k + ' ='));

test('retângulos lidos da linha e o que está dentro deles', () => {
  const r = retangulos('1,2,3x4 10,0,1x1');
  assert.deepEqual(r[0], { x: 1, z: 2, l: 3, a: 4 });
  assert.equal(r.length, 2);
  assert.deepEqual(retangulos('3,25,9x11x3.2#4A6A9E')[0], { x: 3, z: 25, l: 9, a: 11, h: 3.2, cor: '#4A6A9E' });
  assert.ok(dentroDe(r, 3, 5));
  assert.ok(!dentroDe(r, 4, 5));
});

test('as torres do Pátio ficam em cima das muralhas dos portões', () => {
  const t = readFileSync(new URL('../../src/mundo/ala1.txt', import.meta.url), 'utf8').split(/\r?\n/);
  const mapa = t.slice(t.indexOf('[mapa]') + 1, t.indexOf('[salas]')).filter((l) => l);
  const torres = retangulos(t.find((l) => l.startsWith('torres =')));
  assert.equal(torres.length, 4);
  for (const { x, z, l, a } of torres) for (let j = z; j < z + a; j++) for (let i = x; i < x + l; i++) assert.ok('TB'.includes(mapa[j][i]), `torre em ${i},${j}`);
});

test('os telhados e as torres da Vila ficam dentro do mapa, sem cobrir rua', () => {
  for (const k of ['telhados', 'torres']) {
    const rets = retangulos(chave(k));
    assert.ok(rets.length, k);
    for (const { x, z, l, a } of rets) for (let j = z; j < z + a; j++) for (let i = x; i < x + l; i++) {
      assert.ok(grade[j]?.[i], `${k}: ${i},${j} fora do mapa`);
      if (k === 'torres') assert.ok('TB'.includes(grade[j][i]), `torre em ${i},${j}`);
    }
  }
});
