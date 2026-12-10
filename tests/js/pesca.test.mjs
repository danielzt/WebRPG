// A pescaria (marco 30): o sorteio do peixe e a hora de apertar. Lê as tabelas do servidor (Docker no ar).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sortearPeixe, criarPesca, precoPeixe } from '../../public/js/pesca.js';

const ENDERECO = process.env.TABELAS_URL || 'http://localhost:8090/webrpg/api/tabelas';
const P = (await (await fetch(ENDERECO)).json()).pesca;

test('de dia não vem peixe da noite; os tamanhos ficam na tabela', () => {
  for (let i = 0; i < 300; i++) {
    const r = [P.tralha + (1 - P.tralha) * Math.random(), Math.random(), Math.random()], v = sortearPeixe(P, false, r);
    assert.ok(!P.peixes[v.peixe].noite, v.peixe);
    const [min, max] = P.peixes[v.peixe].tamanho;
    assert.ok(v.tamanho >= min && v.tamanho <= max);
  }
  assert.ok(sortearPeixe(P, false, [0, 0.5, 0.5]).tralha in P.tralhas);
  assert.equal(precoPeixe(P, 'lambari', 10), Math.round(P.peixes.lambari.ouro[0] + P.peixes.lambari.ouro[1] * 10));
});

/** Roda a pescada a 60 quadros por segundo; apertar(o) diz se Atacar está apertado. */
const rodar = (o, apertar) => { for (let t = 0; t < 60; t += 1 / 60) { const fim = o.passo(1 / 60, apertar(o)); if (fim) return fim; } return null; };

test('não apertar depois do "!" deixa o peixe escapar', () => {
  assert.equal(rodar(criarPesca(P, false, () => 0.5), () => false), 'escapou');
});

test('apertar na hora certa pega o peixe, por Atacar ou por Usar', () => {
  const o = criarPesca(P, false, () => 0.5);
  assert.equal(rodar(o, (p) => p.estado === 'fisgou'), 'pegou');
  assert.ok(o.vem.peixe);
  const u = criarPesca(P, false, () => 0.5);
  assert.equal(u.fisgar(), false);
  while (u.estado === 'espera') u.passo(1 / 60, false);
  assert.ok(u.fisgar() && u.vem);
});

test('apertar antes da hora assusta e a espera recomeça', () => {
  const o = criarPesca(P, false, () => 0.5);
  o.passo(1 / 60, false); o.passo(0.5, true);
  assert.equal(o.estado, 'espera'); assert.ok(o.cedo > 0);
});
