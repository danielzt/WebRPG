// Todo inimigo, Guardião e pet tem o 3D detalhado (inimigos3d.js): leve, só com cores do desenho 2D, e que anima sem quebrar.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MODELOS, criarMonstro3d } from '../../public/js/monstros3d.js';
import { INIMIGOS } from '../../public/js/inimigos3d.js';

test('todo modelo tem o 3D detalhado', () => {
  assert.deepEqual(Object.keys(MODELOS).filter((n) => !INIMIGOS[n]), []);
});

test('cada inimigo detalhado é leve, anima, pisca e não tem número quebrado', () => {
  for (const nome of Object.keys(INIMIGOS)) {
    const g = criarMonstro3d(nome); // letra fora da paleta estoura aqui
    for (let t = 0; t < 20; t += 0.17) g.mexer(t * 6, t);
    let malhas = 0, triangulos = 0;
    g.traverse((o) => {
      assert.ok([...o.position.toArray(), ...o.scale.toArray(), o.rotation.x, o.rotation.y, o.rotation.z].every(Number.isFinite), nome);
      if (!o.isMesh) return;
      malhas++; triangulos += o.geometry.attributes.position.count / 3;
      assert.ok(o.geometry.attributes.position.array.every(Number.isFinite), nome);
    });
    assert.ok(malhas <= 20, `${nome}: ${malhas} desenhos`);
    assert.ok(triangulos < 6000, `${nome}: ${triangulos} triângulos`);
    g.piscar(true); g.piscar(false); g.opacidade(0.4); g.tingir(1.4, 0.8, 0.8);
  }
  const a = criarMonstro3d('gosma', '#B07CFF'), b = criarMonstro3d('gosma', '#B07CFF');
  a.trocar('golem'); b.mexer(1, 1);
});
