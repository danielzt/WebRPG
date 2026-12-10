// Os livros da casa (livros.js): todo bicho tem página e nota, e só aparece depois de descoberto.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NOTAS, folhasMonstros, folhasPets, fichaMonstro, fichaGuardiao, comoGanhar, vistoMonstro, vistoPet } from '../../public/js/livros.js';
import { OBJETOS_DETALHADOS, criarObjetoDetalhado3d } from '../../public/js/objetos-detalhados3d.js';
import { SPRITES } from '../../public/js/arte.js';

const ENDERECO = process.env.TABELAS_URL || 'http://localhost:8090/webrpg/api/tabelas';
const T = await (await fetch(ENDERECO)).json();

test('todo monstro e Guardião tem nota e uma página', () => {
  const todos = [...Object.keys(T.monstros), ...Object.keys(T.moradas.guardioes)];
  assert.deepEqual(todos.filter((t) => !NOTAS[t]), []);
  for (const porPagina of [1, 2]) {
    const folhas = folhasMonstros(T, porPagina);
    assert.deepEqual(folhas.flatMap((f) => f.bichos || f.chefe || []).sort(), todos.sort());
    assert.ok(folhas.every((f) => !f.bichos || f.bichos.length <= porPagina * 2));
    assert.deepEqual(folhasPets(T, porPagina).flatMap((f) => f.pets || []), Object.keys(T.pets));
  }
  for (const t of Object.keys(T.monstros)) assert.ok(fichaMonstro(T, t).vida > 0 && fichaMonstro(T, t).onde, t);
  for (const g of Object.keys(T.moradas.guardioes)) assert.ok(fichaGuardiao(T, g).vida > 0, g);
  for (const p of Object.keys(T.pets)) assert.ok(comoGanhar(T, p), p);
});

test('só aparece o que foi descoberto', () => {
  const novo = { contas: {}, pets: [], vencidos: [] };
  assert.equal(vistoMonstro(T, novo, 'gosma'), false);
  assert.equal(vistoMonstro(T, { ...novo, contas: { gosma: 1 } }, 'gosma'), true);
  assert.equal(vistoMonstro(T, { ...novo, vencidos: ['rei-gosmas'] }, 'gosma'), true);
  assert.equal(vistoPet(novo, 'gatinho'), false);
});

test('os objetos detalhados montam sem cor nem número faltando', () => {
  const casa = Object.values(T.casa.moveis).flatMap((m) => Object.values(m.opcoes)).filter((o) => o.desenho);
  assert.deepEqual(casa.map((o) => o.desenho).filter((d) => d !== 'armadura' && !OBJETOS_DETALHADOS.includes(d)), []);
  assert.deepEqual(casa.map((o) => o.desenho).filter((d) => !SPRITES[d]), []);
  for (const nome of OBJETOS_DETALHADOS) assert.ok(criarObjetoDetalhado3d(nome).geometry.attributes.position.array.every(Number.isFinite), nome);
});
