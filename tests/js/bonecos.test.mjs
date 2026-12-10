import test from 'node:test';
import assert from 'node:assert/strict';
import { criarBoneco } from '../../public/js/bonecos.js';
import { GOLPES } from '../../public/js/golpes.js';

const ARMA = { guerreiro: 'espada', guardiao: 'maca', arqueiro: 'arco', mago: 'cajado' };

test('cada herói é leve, usa um material só e anima sem quebrar', () => {
  for (const [classe, arma] of Object.entries(ARMA)) {
    const b = criarBoneco(classe), malhas = [];
    b.traverse((o) => { if (o.isMesh) malhas.push(o); });
    assert.ok(malhas.length <= 9, `${classe}: ${malhas.length} desenhos`);
    assert.equal(new Set(malhas.map((m) => m.material)).size, 1);
    for (let c = 0; c <= GOLPES[arma].length; c++) for (let t = 0; t < 0.5; t += 0.05) { b.anda(t, 1); b.golpe(t, c); }
    b.traverse((o) => assert.ok([o.position.y, o.rotation.x, o.rotation.y, o.rotation.z].every(Number.isFinite), classe));
    assert.equal(criarBoneco(classe).children[0].children[0].children[0].geometry, b.children[0].children[0].children[0].geometry, 'a geometria é repartida');
  }
});
