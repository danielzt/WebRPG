import test from 'node:test';
import assert from 'node:assert/strict';
import { passoPet, passoMorador } from '../../public/js/passeio.js';

const P = { folga: 3.5, perto: 2, longe: 9, velocidade: 3.6, toa: [1, 2], passo: 1 };
const M = { raio: 1.2, velocidade: 0.8, toa: [1, 2], parar: 2.5 };
const livre = () => true;
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

test('o pet fica para trás, não passa à frente, e passeia sem sair da folga', () => {
  const dono = { x: 0, z: 0 }, p = { x: 0, z: 1.5 };
  for (let i = 0; i < 600; i++) { dono.z -= 3 / 60; passoPet(p, dono, [dono.x, dono.z + 2], P, 1 / 60, livre); }
  assert.ok(p.z > dono.z, 'andando para a frente, o pet vem atrás');
  for (let i = 0; i < 3600; i++) { passoPet(p, dono, [0, 0], P, 1 / 60, livre); assert.ok(dist(p, dono) <= P.folga + 0.1); }
});

test('o pet preso longe aparece atrás do dono', () => {
  const p = { x: 30, z: 30 };
  passoPet(p, { x: 0, z: 0 }, [0, 2], P, 1 / 60, livre);
  assert.ok(dist(p, { x: 0, z: 0 }) < 3);
});

test('o morador anda perto do lugar dele, não entra em parede e para com o herói perto', () => {
  const p = { x: 5, z: 5 }, longe = { x: 50, z: 50 }, semParede = (x) => x < 5.5;
  let andou = 0;
  for (let i = 0; i < 3600; i++) {
    andou += passoMorador(p, longe, M, 1 / 60, semParede);
    assert.ok(Math.hypot(p.x - 5, p.z - 5) <= M.raio + 0.01 && p.x < 5.5);
  }
  assert.ok(andou > 0);
  assert.equal(passoMorador(p, { x: p.x + 1, z: p.z }, M, 5, semParede), 0);
});
