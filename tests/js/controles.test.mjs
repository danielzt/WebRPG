// O controle (gamepad) em public/js/controles.js: um controle de mentira passa pelo mesmo ler() do teclado.
import { test } from 'node:test';
import assert from 'node:assert/strict';

globalThis.matchMedia = () => ({ matches: true });
globalThis.addEventListener = () => {};
globalThis.document = { pointerLockElement: null };
const pad = { connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 16 }, () => ({ pressed: false })) };
Object.defineProperty(globalThis, 'navigator', { value: { getGamepads: () => [null, pad] }, configurable: true });
const { criarControles } = await import('../../public/js/controles.js');

test('controle anda, gira, ataca uma vez por aperto e liga a corrida', () => {
  const modos = [];
  const c = criarControles({ addEventListener() {} }, { aoMudarModo: (m) => modos.push(m) });

  let e = c.ler();
  assert.equal(e.frente, 0, 'parado não anda');
  assert.equal(c.modo, 'toque', 'sem uso, o modo não muda');

  pad.axes = [0.5, -1, 0.1, 0]; // analógico esquerdo para frente e um pouco à direita; o direito dentro da zona morta
  pad.buttons[0].pressed = true; // A: pular
  e = c.ler();
  assert.deepEqual([e.frente, e.lado, e.giroTecla, e.pular], [1, 0.5, 0, true]);
  assert.equal(c.modo, 'teclado', 'o controle esconde os botões de toque');
  assert.deepEqual(modos, ['teclado']);

  e = c.ler();
  assert.equal(e.pular, false, 'segurar A não pula de novo');

  pad.buttons[2].pressed = true; // X: atacar, que se segura
  pad.buttons[14].pressed = true; // esquerda: habilidade 3
  e = c.ler();
  assert.equal(e.atacar, true);
  assert.equal(e.hab, 2);
  assert.equal(c.ler().atacar, true, 'segurar X repete o ataque');

  pad.buttons[10].pressed = true; // L3: correr
  assert.equal(c.ler().correr, true);
  pad.buttons[10].pressed = false;
  assert.equal(c.ler().correr, true, 'a corrida segue com o analógico empurrado');
  pad.axes = [0, 0, -1, 0];
  e = c.ler();
  assert.equal(e.correr, false, 'soltar o analógico para a corrida');
  assert.equal(e.giroTecla, -1, 'analógico direito gira');
});

test('o direcional dá a direção uma vez por aperto, para escolher nos menus', () => {
  const c = criarControles({ addEventListener() {} });
  for (const b of pad.buttons) b.pressed = false;
  pad.axes = [0, 0, 0, 0];
  c.ler();
  assert.equal(c.temControle, true);
  pad.buttons[13].pressed = true; // baixo
  assert.equal(c.ler().direcao, 'baixo');
  assert.equal(c.ler().direcao, null, 'segurar não repete');
  pad.buttons[13].pressed = false;
  pad.buttons[12].pressed = true; // cima
  assert.equal(c.ler().direcao, 'cima');
});

test('clicar com o mouse num menu não prende o mouse; clicar na cena prende', () => {
  globalThis.document = { pointerLockElement: null };
  const ouvintes = {};
  let prendeu = 0;
  let aberta = false;
  const area = { addEventListener: (n, f) => { ouvintes[n] = f; }, requestPointerLock: () => { prendeu++; }, querySelector: () => (aberta ? {} : null) };
  criarControles(area);
  const clique = (dentroDeMenu) => ouvintes.pointerdown({ pointerType: 'mouse', button: 0, target: { closest: () => (dentroDeMenu ? {} : null) } });
  clique(true);
  assert.equal(prendeu, 0, 'o clique no item do menu é do botão');
  clique(false);
  assert.equal(prendeu, 1);
  aberta = true;
  clique(false);
  assert.equal(prendeu, 1, 'com um menu aberto, nem o clique fora dele prende o mouse');
});
