// Os desenhos de public/js/arte.js: linhas da mesma largura e toda letra com cor na paleta.
// E toda decoração, morador ou resto usado nas alas e nas tabelas tem desenho.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { SPRITES } from '../../public/js/arte.js';

test('cada desenho tem linhas iguais e cores conhecidas', () => {
  for (const [nome, d] of Object.entries(SPRITES)) {
    assert.ok(d.rows.length > 0, nome);
    assert.equal(new Set(d.rows.map((r) => r.length)).size, 1, `${nome}: linhas de larguras diferentes`);
    const faltam = [...new Set(d.rows.join('').replace(/\./g, ''))].filter((c) => !d.pal[c]);
    assert.deepEqual(faltam, [], `${nome}: letras sem cor`);
  }
});

test('moradores, móveis da vila e restos do que quebra têm desenho', () => {
  for (const n of ['mercador', 'ferreira', 'curandeira', 'dora', 'pipo', 'mural', 'fonte', 'barraca', 'bigorna', 'caldeirao', 'destrocos', 'cacos', 'toco', 'escombros']) {
    assert.ok(SPRITES[n], `falta o desenho ${n}`);
  }
});

test('todo npc das alas tem desenho', () => {
  const pasta = new URL('../../src/mundo/', import.meta.url);
  for (const arq of readdirSync(pasta).filter((a) => /^ala\d\.txt$/.test(a))) {
    for (const [, nome] of readFileSync(new URL(arq, pasta), 'utf8').matchAll(/^npc\s+(\S+)/gm)) assert.ok(SPRITES[nome], `${arq}: npc ${nome} sem desenho`);
  }
});
