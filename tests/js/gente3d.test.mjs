// Todo morador (GENTE_NOMES) tem o 3D detalhado (gente3d.js), leve, e que anima e troca sem quebrar.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GENTE_NOMES } from '../../public/js/objetos3d.js';
import { GENTE_DETALHADA, criarGente3d } from '../../public/js/gente3d.js';

test('todo morador tem o 3D detalhado', () => {
  assert.deepEqual(Object.keys(GENTE_NOMES).filter((n) => !GENTE_DETALHADA.includes(n)), []);
});

test('cada morador detalhado é leve, anima e não tem cor faltando', () => {
  for (const nome of GENTE_DETALHADA) {
    const g = criarGente3d(nome), malhas = [];
    for (let t = 0; t < 30; t += 0.13) g.mexer(0, t);
    g.traverse((o) => {
      assert.ok([...o.position.toArray(), o.rotation.x, o.rotation.y, o.rotation.z].every(Number.isFinite), nome);
      if (o.isMesh) malhas.push(o);
    });
    assert.equal(malhas.length, 4, `${nome}: ${malhas.length} desenhos`);
    for (const m of malhas) assert.ok(m.geometry.attributes.color.array.every((c) => c >= 0), nome);
    assert.ok(g.altura > 0 && g.altura < g.scale.y, `${nome}: altura do nome ${g.altura}`);
  }
  const g = criarGente3d('morador', '#B07CFF'), antes = g.children[0].children[0].children[0].geometry;
  g.trocar('rei');
  assert.notEqual(g.children[0].children[0].children[0].geometry, antes);
});
