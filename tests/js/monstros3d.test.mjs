// Todo monstro tem as duas versões (docs/visual.md): o desenho 2D (arte.SPRITES, o modo simples) e o modelo 3D
// (monstros3d.js), e o 3D só usa as cores da paleta do 2D, para a cor da ala pintar os dois.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SPRITES } from '../../public/js/arte.js';
import { MODELOS } from '../../public/js/monstros3d.js';

const ENDERECO = process.env.TABELAS_URL || 'http://localhost:8090/webrpg/api/tabelas';
const T = await (await fetch(ENDERECO)).json();

test('todo monstro e Guardião das tabelas tem desenho 2D e modelo 3D', () => {
  // o espelho é o Malvar que se divide; a armadura, a viva antes de acordar
  for (const nome of [...Object.keys(T.monstros), ...Object.keys(T.guardioes), 'espelho-malvar', 'armadura']) {
    assert.ok(SPRITES[nome], `falta o desenho 2D de ${nome}`);
    assert.ok(MODELOS[nome], `falta o modelo 3D de ${nome} em monstros3d.js`);
  }
});

test('os modelos 3D só usam cores da paleta do desenho 2D e animam sem erro', () => {
  for (const [nome, montar] of Object.entries(MODELOS)) {
    const letras = new Set(), peca = () => ({ rotation: {}, position: {} });
    const o = {
      b: (pai, letra) => { letras.add(letra); return peca(); },
      rosto: (pai, rows) => { for (const c of rows.join('').replace(/\./g, '')) letras.add(c); return peca(); },
      piv: peca,
    };
    const anima = montar(o, peca()) || {};
    anima.anda?.(1); anima.sempre?.(1);
    const faltam = [...letras].filter((l) => !SPRITES[nome]?.pal[l]);
    assert.deepEqual(faltam, [], `${nome}: cores fora da paleta do desenho 2D`);
  }
});

test('todo pet tem desenho 2D e modelo 3D, e a Tratadora tem desenho', () => {
  for (const nome of Object.keys(T.pets)) {
    assert.ok(SPRITES[nome], `falta o desenho 2D do pet ${nome}`);
    assert.ok(MODELOS[nome], `falta o modelo 3D do pet ${nome}`);
  }
  assert.ok(SPRITES.tratadora);
});
