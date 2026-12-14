import test from 'node:test';
import assert from 'node:assert/strict';
import { ROTEIROS } from '../../public/js/cena.js';

test('cenas: no máximo 60 s, falas em ordem, curtas e dentro da duração', () => {
  for (const [nome, r] of Object.entries(ROTEIROS)) {
    assert.ok(r.dur <= 60, nome);
    r.falas.forEach(([t, , texto], i) => {
      assert.ok(t < r.dur && (!i || t > r.falas[i - 1][0]), `${nome}: fala ${i}`);
      assert.ok(texto.length <= 110, `${nome}: fala ${i} comprida`);
    });
  }
});
