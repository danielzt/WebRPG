// Todo morador e toda coisa do cenário das alas tem modelo 3D (objetos3d.js), só com as cores do desenho 2D.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { SPRITES } from '../../public/js/arte.js';
import { MODELOS } from '../../public/js/monstros3d.js';
import { OBJETOS, voxels } from '../../public/js/objetos3d.js';

// chapados de propósito: continuam 2D
const CHAPADOS = new Set(['teia', 'poca', 'borboleta']);

test('os modelos usam só a paleta do desenho 2D e não saem vazios', () => {
  for (const nome of Object.keys(OBJETOS)) {
    const letras = new Set(voxels(nome).values());
    assert.ok(letras.size, `${nome}: vazio`);
    assert.deepEqual([...letras].filter((l) => !SPRITES[nome].pal[l]), [], `${nome}: cores fora da paleta`);
  }
});

test('todo morador e decoração das alas tem modelo 3D', () => {
  const dir = new URL('../../src/mundo/', import.meta.url);
  for (const arquivo of readdirSync(dir).filter((f) => /^ala\d+\.txt$/.test(f))) {
    for (const [, nome] of readFileSync(new URL(arquivo, dir), 'utf8').matchAll(/(?:^(?:npc|decor|brinquedo) |desenho=)(\S+)/gm)) {
      if (SPRITES[nome] && !CHAPADOS.has(nome)) assert.ok(OBJETOS[nome] || MODELOS[nome], `${arquivo}: falta o 3D de ${nome}`);
    }
  }
});
