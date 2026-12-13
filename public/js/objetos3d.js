// Moradores, baús e o resto do cenário em 3D: voxels (1 voxel = 1 pixel do desenho 2D de arte.SPRITES, com as mesmas cores).
// Cada objeto vira uma malha só (um desenho por objeto, como o sprite). O modo simples continua com o 2D.
import * as THREE from '../vendor/three-0.187.0/three.module.min.js';
import { SPRITES } from './arte.js';
import { paleta } from './monstros3d.js';

// As três formas. v é a grade de voxels: v.set('x,y,z', letra), com x no centro, y=0 no chão e a frente em +z.
/** Uma caixa de uma cor: x e z são o centro, y é a base. */
const cx = (v, letra, [l, a, p], [x, y, z]) => {
  for (let i = 0; i < l; i++) for (let j = 0; j < a; j++) for (let k = 0; k < p; k++) v.set(`${Math.round(x - l / 2) + i},${y + j},${Math.round(z - p / 2) + k}`, letra);
};
/**
 * O desenho com espessura: fundo(y) é a profundidade da linha (y=0 embaixo). A camada da frente é o desenho; as de trás
 * trocam as letras de `tras` (rosto vira cabelo)
 * nas linhas a partir de `desde`; abaixo delas, as costas são lisas, na cor mais comum da linha (sem fivela nem crachá atrás).
 */
const grosso = (rows, fundo, tras = {}, desde = 0) => (v) => {
  const h = rows.length, w = rows[0].length;
  const comum = (l) => [...l].filter((c) => c !== '.').sort((a, b) => l.split(b).length - l.split(a).length)[0];
  rows.forEach((linha, i) => [...linha].forEach((c, j) => {
    if (c === '.') return;
    const y = h - 1 - i, p = typeof fundo === 'function' ? fundo(y, j, w) : fundo;
    for (let k = 0; k < p; k++) v.set(`${j - Math.floor(w / 2)},${y},${k - Math.floor(p / 2)}`, k === p - 1 ? c : y >= desde ? tras[c] ?? c : k === 0 && desde ? comum(linha) : c);
  }));
};
/** Torno: cada linha do desenho vira um disco da largura dela (barril, vaso, árvore). De frente, é igual ao desenho. */
const torno = (rows) => (v) => {
  const h = rows.length, w = rows[0].length, meio = (w - 1) / 2;
  rows.forEach((linha, i) => {
    const raio = Math.max(-1, ...[...linha].map((c, x) => (c === '.' ? -1 : Math.abs(x - meio))));
    for (let x = 0; x < w; x++) for (let z = 0; z < w; z++) {
      if (linha[x] !== '.' && Math.hypot(x - meio, z - meio) <= raio + 0.25) v.set(`${x - Math.floor(w / 2)},${h - 1 - i},${z - Math.floor(w / 2)}`, linha[x]);
    }
  });
};
const desenho = (nome) => SPRITES[nome].rows;
const redondo = (nome) => (v) => torno(desenho(nome))(v);
const solido = (nome, fundo) => (v) => grosso(desenho(nome), fundo)(v);

/** Gente: o desenho com a cabeça mais funda que o corpo; por trás é cabelo (ou capuz), não o rosto. */
const GENTE = (nome, cabelo) => (v) => {
  const rows = desenho(nome), h = rows.length;
  grosso(rows, (y) => (y >= h * 0.62 ? 5 : y >= h * 0.25 ? 3 : 2), { s: cabelo, f: cabelo, k: cabelo }, Math.ceil(h * 0.62))(v);
};
const BAU = (aberto) => (v) => {
  cx(v, 'w', [12, 5, 8], [0, 0, 0]);
  for (const x of [-6.5, 6.5]) cx(v, 'W', [1, 5, 8], [x, 0, 0]);
  for (const y of [0, 4]) cx(v, 'Y', [14, 1, 8], [0, y, 0]);
  if (aberto) {
    cx(v, 'k', [12, 1, 6], [0, 4, 0]);                       // o fundo escuro
    cx(v, 'w', [14, 6, 1], [0, 5, -4.5]); cx(v, 'Y', [14, 1, 1], [0, 8, -4.5]); // a tampa em pé, atrás
  } else {
    cx(v, 'w', [14, 2, 8], [0, 5, 0]); cx(v, 'w', [14, 1, 6], [0, 7, 0]); cx(v, 'W', [14, 1, 4], [0, 8, 0]);
    cx(v, 'Y', [2, 2, 1], [0, 4, 4.5]);                      // o fecho
  }
  cx(v, 'Y', [2, 2, 1], [0, 3, 4]); cx(v, 'k', [1, 1, 1], [0.5, 3, 4]);
};
const pernas = (v, letra, x, z, a, g = 1) => { for (const sx of [-x, x]) for (const sz of [-z, z]) cx(v, letra, [g, a, g], [sx, 0, sz]); };

/** Quem é gente (a letra do cabelo): vira para o herói. */
export const GENTE_NOMES = {
  tratadora: 'h', capitao: 'h', noturna: 'H', mercador: 'h', ferreira: 'h', curandeira: 'h', dora: 'h', pipo: 'h',
  cozinheiro: 'h', organizador: 'h', bibliotecario: 'g', carcereiro: 'b', princesa: 'h', rei: 'w', mago: 'P', morador: 'h', pescador: 'h',
};

export const OBJETOS = {
  // ---------- moradores ----------
  ...Object.fromEntries(Object.entries(GENTE_NOMES).map(([nome, cabelo]) => [nome, GENTE(nome, cabelo)])),
  urso: (v) => grosso(desenho('urso'), 3, { k: 'B', b: 'B' }, 3)(v),
  boneca: (v) => grosso(desenho('boneca'), 3, { s: 'Y', k: 'Y' }, 4)(v),
  pergaminho: (v) => desenho('pergaminho').forEach((l, i) => [...l].forEach((c, j) => { // deitado no chão, com as pontas enroladas
    if (c !== '.') for (let y = 0; y < (j === 0 || j === 9 ? 2 : 1); y++) v.set(`${j - 5},${y},${i - 2}`, c);
  })),

  // ---------- baús e móveis ----------
  portal: redondo('portal'),
  'portal-aceso': redondo('portal-aceso'),
  bau: BAU(false),
  'bau-aberto': BAU(true),
  caixa: (v) => { // a madeira em X nas quatro faces, e as maçãs por cima
    const lado = desenho('caixa').slice(1);
    cx(v, 'w', [10, 9, 10], [0, 0, 0]);
    lado.forEach((l, i) => [...l].forEach((c, j) => { for (const k of [`${j - 5},${8 - i},4`, `${j - 5},${8 - i},-5`, `4,${8 - i},${j - 5}`, `-5,${8 - i},${j - 5}`]) v.set(k, c); }));
    for (const [x, z] of [[-3, -2], [2, 2], [3, -3], [-1, 3]]) cx(v, 'r', [2, 1, 2], [x, 9, z]);
  },
  mesa: (v) => { cx(v, 'w', [16, 1, 10], [0, 5, 0]); cx(v, 'W', [16, 1, 10], [0, 4, 0]); pernas(v, 'W', 6.5, 3.5, 4); cx(v, 'c', [1, 1, 1], [-4.5, 6, 1.5]); cx(v, 'r', [2, 1, 2], [1, 6, -1]); cx(v, 'c', [3, 1, 3], [4.5, 6, 1.5]); },
  'mesa-longa': (v) => { cx(v, 'w', [12, 1, 10], [0, 4, 0]); cx(v, 'r', [12, 1, 10], [0, 3, 0]); pernas(v, 'W', 4.5, 3.5, 3); for (const x of [-4.5, 1.5]) cx(v, 'y', [1, 2, 1], [x, 5, 0.5]); },
  cama: (v) => {
    pernas(v, 'W', 7.5, 4.5, 1); cx(v, 'w', [16, 1, 10], [0, 1, 0]); cx(v, 'R', [11, 2, 10], [2.5, 2, 0]); cx(v, 'l', [4, 2, 8], [-5, 2, 0]);
    cx(v, 'W', [1, 6, 10], [-8.5, 0, 0]); cx(v, 'W', [1, 4, 10], [8.5, 0, 0]);
  },
  banco: (v) => { cx(v, 'w', [14, 1, 4], [0, 3, 0]); cx(v, 'W', [14, 1, 4], [0, 2, 0]); pernas(v, 'W', 5.5, 1.5, 2); },
  cadeira: (v) => { pernas(v, 'W', 3, 3, 3); cx(v, 'w', [7, 1, 7], [0.5, 3, 0.5]); cx(v, 'r', [5, 1, 5], [0.5, 4, 0.5]); for (const x of [-2.5, 3.5]) cx(v, 'W', [1, 5, 1], [x, 4, -2.5]); cx(v, 'w', [5, 3, 1], [0.5, 5, -2.5]); },
  poltrona: (v) => { pernas(v, 'W', 4, 3, 1); cx(v, 'c', [10, 2, 8], [0, 1, 0]); cx(v, 'C', [6, 1, 6], [0, 3, 1]); cx(v, 'C', [8, 6, 2], [0, 3, -3]); cx(v, 'l', [6, 1, 2], [0, 9, -3]); for (const x of [-4, 4]) { cx(v, 'C', [2, 3, 8], [x, 3, 0]); cx(v, 'l', [2, 1, 8], [x, 6, 0]); } },
  caminha: (v) => redondo('caminha')(v),
  armario: (v) => { // o desenho na frente, o corpo de madeira atrás
    cx(v, 'w', [10, 9, 4], [0, 1, -1]); pernas(v, 'W', 4.5, 1.5, 1);
    desenho('armario').slice(0, 9).forEach((l, i) => [...l].forEach((c, j) => v.set(`${j - 5},${9 - i},1`, c)));
    cx(v, 'W', [10, 1, 4], [0, 9, -1]);
  },
  trono: (v) => {
    cx(v, 'y', [10, 4, 7], [0, 2, 0]); cx(v, 'R', [6, 1, 6], [0, 6, 0.5]); pernas(v, 'Y', 4.5, 3, 2);
    cx(v, 'Y', [8, 9, 2], [0, 6, -3]); cx(v, 'R', [6, 7, 1], [0, 7, -1.5]); cx(v, 'Y', [6, 1, 2], [0, 15, -3]);
    for (const x of [-5, 5]) cx(v, 'Y', [2, 3, 7], [x, 6, 0]);
  },
  piano: (v) => {
    pernas(v, 'K', 5.5, 2.5, 2); cx(v, 'K', [13, 3, 7], [0.5, 2, -0.5]); cx(v, 'k', [13, 1, 7], [0.5, 6, -0.5]); cx(v, 'Y', [11, 1, 5], [-0.5, 5, -0.5]);
    for (let i = 0; i < 12; i++) cx(v, i % 2 ? 'k' : 'w', [1, 1, 2], [i - 5.5, 5, 3]);
  },
  poco: (v) => {
    for (let y = 0; y < 6; y++) { for (const z of [-6, 5]) cx(v, y % 2 ? 'S' : 's', [12, 1, 2], [0, y, z + 0.5]); for (const x of [-7, 6]) cx(v, y % 2 ? 's' : 'S', [2, 1, 10], [x, y, 0]); }
    cx(v, 'W', [12, 1, 10], [0, 3, 0]); // a água
    for (const x of [-6, 6]) cx(v, 'b', [1, 6, 1], [x + 0.5, 6, 0.5]);
    cx(v, 'k', [1, 4, 1], [0.5, 8, 0.5]); cx(v, 'w', [3, 2, 3], [0.5, 6, 0.5]);
    cx(v, 'R', [16, 1, 10], [0, 11, 0]); cx(v, 'r', [14, 1, 7], [0, 12, 0]); cx(v, 'R', [10, 1, 4], [0, 13, 0]);
  },
  barraca: (v) => {
    cx(v, 'o', [10, 3, 6], [0, 0, 0]); cx(v, 'W', [10, 1, 6], [0, 3, 0]);
    for (const [x, c] of [[-3.5, 'p'], [-0.5, 'g'], [2.5, 'o']]) cx(v, c, [2, 1, 2], [x, 4, 0]);
    pernas(v, 'P', 4.5, 3.5, 7);
    for (let i = 0; i < 12; i++) { cx(v, i % 2 ? 'w' : 'R', [1, 1, 10], [i - 5.5, 7, 0]); cx(v, i % 2 ? 'w' : 'R', [1, 1, 6], [i - 5.5, 8, 0]); cx(v, i % 2 ? 'w' : 'R', [1, 1, 3], [i - 5.5, 9, 0.5]); }
  },
  forno: (v) => {
    cx(v, 's', [10, 1, 8], [0, 0, 0]); cx(v, 'S', [10, 6, 8], [0, 1, 0]); cx(v, 'S', [8, 2, 6], [0, 7, 0]); cx(v, 'S', [6, 1, 4], [0, 9, 0]);
    desenho('forno').slice(3, 8).forEach((l, i) => [...l].forEach((c, j) => { if (c !== 'S' && c !== 's') v.set(`${j - 5},${6 - i},3`, c); }));
  },
  carrinho: (v) => {
    cx(v, 'W', [11, 1, 7], [1, 2, 0]); cx(v, 'w', [11, 3, 7], [1, 3, 0]); cx(v, 'W', [11, 1, 7], [1, 5, 0]); cx(v, 'y', [9, 1, 5], [1, 6, 0]); cx(v, 'y', [5, 1, 3], [1, 7, 0]);
    for (const z of [-4, 4]) for (const x of [-2, 3]) { cx(v, 'k', [3, 3, 1], [x + 0.5, 0, z]); cx(v, 'K', [1, 1, 1], [x + 0.5, 1, z]); }
    for (let i = 0; i < 3; i++) cx(v, 'W', [1, 1, 1], [-4.5 - i, 5 + i, 0.5]); // o cabo
  },
  feno: (v) => { desenho('feno').forEach((l, i) => cx(v, l[1], [i % 8 ? 14 : 12, 1, 9], [0, 8 - i, 0])); for (const x of [-4, -1, 2, 5]) cx(v, 'y', [1, 1, 5], [x, 8, 0]); },

  // ---------- redondos: o desenho girado ----------
  ...Object.fromEntries(['barril', 'vaso', 'jarro', 'vaso-flor', 'arbusto', 'arvore', 'pedestal', 'saco', 'saco-farinha', 'pao', 'caldeirao',
    'braseiro', 'tochao', 'vela', 'globo', 'pilha-pratos', 'fonte', 'santuario', 'toco', 'piao', 'lustre', 'boia', 'chaleira'].map((n) => [n, redondo(n)])),

  // ---------- o resto: o desenho com espessura ----------
  ...Object.fromEntries(Object.entries({
    flores: 3, bonecotreino: 3, cogumelos: 3, chave: 1, estatua: 3, 'estatua-leao': 4, 'estatua-rei': 4, armadilha: 4, cavalinho: 3,
    mural: 1, placar: 1, lampiao: 3, raiz: 3, bigorna: 4, alavanca: 2, candelabro: 1, panelas: 2, queijos: 4, lencol: 1, cristal: 3, selo: 1, atril: 3,
    'pilha-livros': 5, 'escada-biblioteca': 1, telescopio: 2, 'ovos-aranha': 3, pedras: 4, 'ossos-de-peixe': 1, picareta: 1, harpa: 2, penteadeira: 3,
    'espelho-grande': 1, 'coroa-caida': 4, destrocos: 5, cacos: 5, escombros: 5,
    // a pescaria: peixes e tralhas
    lambari: 2, tilapia: 3, baiacu: 6, truta: 3, pacu: 3, carpa: 3, traira: 3, bagre: 3, enguia: 2, 'peixe-lua': 2, dourado: 3, 'carpa-coroada': 3,
    bota: 4, 'chapeu-malvar': 4,
    'placa-venda': 2, 'livro-monstros': 3, 'livro-pets': 3, relogio: 4,
  }).map(([n, fundo]) => [n, solido(n, fundo)])),
};

/** Os voxels de um objeto (também usado no teste). */
export function voxels(nome) {
  const v = new Map();
  OBJETOS[nome](v);
  return v;
}

// as faces de um voxel (a direção e os 4 cantos) e quanto cada uma escurece: sem luz de verdade, é isso que dá o volume
const FACES = [
  [[1, 0, 0], [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]], 0.78], [[-1, 0, 0], [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]], 0.78],
  [[0, 1, 0], [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]], 1.12], [[0, -1, 0], [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], 0.6],
  [[0, 0, 1], [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], 1], [[0, 0, -1], [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]], 0.7],
];
const geos = new Map();
/** A malha de um objeto, só com as faces à mostra: altura 1, centro no meio; userData.alto é a altura em casas. */
function geometria(nome, cor) {
  const chave = nome + (cor || '');
  if (geos.has(chave)) return geos.get(chave);
  const v = voxels(nome), pal = paleta(nome, cor), pos = [], cores = [], tinta = new THREE.Color();
  for (const [k, letra] of v) {
    const p = k.split(',').map(Number);
    for (const [d, cantos, sombra] of FACES) {
      if (v.has(`${p[0] + d[0]},${p[1] + d[1]},${p[2] + d[2]}`)) continue;
      tinta.set(pal[letra]).multiplyScalar(sombra);
      for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(p[0] + cantos[i][0], p[1] + cantos[i][1], p[2] + cantos[i][2]); cores.push(tinta.r, tinta.g, tinta.b); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(cores, 3));
  g.computeBoundingBox();
  const { min, max } = g.boundingBox, alto = max.y - min.y, meio = (a) => -(min[a] + max[a]) / 2;
  g.translate(meio('x'), meio('y'), meio('z')); g.scale(1 / alto, 1 / alto, 1 / alto);
  g.userData.alto = alto * SPRITES[nome].altura / SPRITES[nome].rows.length;
  geos.set(chave, g);
  return g;
}

/** O objeto em 3D (THREE.Mesh), ou null se não tem modelo. trocar(nome, cor) muda o desenho sem tirar os pés do chão. */
export function criarObjeto3d(nome, cor = null) {
  if (!OBJETOS[nome]) return null;
  const g = geometria(nome, cor), m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: true }));
  m.scale.setScalar(g.userData.alto);
  m.trocar = (n, c = null) => {
    if (!OBJETOS[n]) return;
    const nova = geometria(n, c);
    m.position.y += (nova.userData.alto - m.scale.y) / 2;
    m.geometry = nova; m.scale.setScalar(nova.userData.alto);
  };
  return m;
}
