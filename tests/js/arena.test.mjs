// A Arena dos Desafios: quem dá para desafiar e os desenhos do organizador e do Cristal de Volta.
import test from 'node:test';
import assert from 'node:assert/strict';
import { desafiaveis, defChefe } from '../../public/js/arena.js';
import { SPRITES } from '../../public/js/arte.js';
import { OBJETOS } from '../../public/js/objetos3d.js';
import { DETALHADOS, criarObjetoDetalhado3d } from '../../public/js/objetos-detalhados3d.js';

const T = await (await fetch('http://localhost:8090/webrpg/api/tabelas')).json();

test('arena: só o que o livro mostra dá para desafiar', () => {
  const o = desafiaveis(T, { contas: { 'urso-gelo': 2, tentaculo: 5, pergaminho: 3, elite: 1 }, vencidos: [] });
  assert.deepEqual(o, { monstros: ['urso-gelo'], chefes: [] });
  const rei = desafiaveis(T, { contas: {}, vencidos: ['rei-gosmas'] });
  assert.ok(rei.monstros.includes('gosma'), 'o Rei caído libera os monstros da ala dele');
  assert.deepEqual(rei.chefes, ['rei-gosmas']);
});

test('arena: o chefe de arena usa o desenho e o nome do Guardião', () => {
  for (const g of Object.keys(T.guardioes)) {
    assert.ok(SPRITES[g], `${g} sem desenho 2D`);
    assert.equal(defChefe(T, g).nome, T.guardioes[g].nome);
  }
});

test('arena: o cristal de volta tem os três desenhos', () => {
  for (const n of ['portal', 'portal-aceso']) {
    assert.ok(SPRITES[n] && OBJETOS[n] && DETALHADOS[n], `${n} sem um dos desenhos`);
    assert.ok(criarObjetoDetalhado3d(n));
    const v = new Map();
    OBJETOS[n](v);
    for (const c of v.values()) assert.ok(SPRITES[n].pal[c], `${n}: cor ${c} fora da paleta`);
  }
});
