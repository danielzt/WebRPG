import test from 'node:test';
import assert from 'node:assert/strict';
import { ANIMA, DESCANSO, GIRO, ERGUER, curva } from '../../public/js/mao3d.js';
import { GOLPES } from '../../public/js/golpes.js';

test('toda arma tem descanso e um movimento por passo do combo', () => {
  for (const [arma, passos] of Object.entries(GOLPES)) {
    assert.equal(DESCANSO[arma].length, 6, arma);
    assert.equal(ANIMA[arma].length, passos.length, arma);
  }
});

test('a curva passa pelos quadros-chave, termina no último e não passa do ponto', () => {
  const de = DESCANSO.espada;
  for (const a of [...Object.values(ANIMA).flat(), GIRO, ERGUER]) {
    assert.deepEqual(curva(a.p, de, 0), de);
    assert.equal(a.p.at(-1)[0], 1);
    const q = [[0, ...de], ...a.p];
    for (let i = 1; i < q.length; i++) {
      curva(a.p, de, q[i][0]).forEach((v, e) => assert.ok(Math.abs(v - q[i][e + 1]) < 1e-9));
      for (let u = 0.1; u < 1; u += 0.1) curva(a.p, de, q[i - 1][0] + (q[i][0] - q[i - 1][0]) * u).forEach((v, e) => {
        const [x, y] = [q[i - 1][e + 1], q[i][e + 1]];
        assert.ok(v >= Math.min(x, y) - 1e-9 && v <= Math.max(x, y) + 1e-9, `quadro ${i}, canal ${e}: ${v} fora de ${x}..${y}`);
      });
    }
  }
});
