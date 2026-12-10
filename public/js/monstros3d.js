// Os monstros em 3D: blocos com pixel art, como os bonecos dos heróis, nas mesmas cores do desenho 2D (arte.SPRITES),
// então a cor da ala (cor=) pinta os dois. Todo monstro tem as duas versões: o 2D é o modo simples (menu ou fps baixo).
// criarMonstro3d(nome, cor) devolve um THREE.Group de altura 1 e centro no meio (como o sprite, que o combate escala),
// com a mesma interface do sprite em combate.js: tingir, piscar, trocar, opacidade e mexer. Sem modelo, devolve null.
import * as THREE from '../vendor/three-0.187.0/three.module.min.js';
import { SPRITES } from './arte.js';
import { pix, assar } from './bonecos.js';
import { CONTORNO } from './pecas.js';
import { INIMIGOS, oficinaDetalhada } from './inimigos3d.js';

/**
 * Os três jeitos de desenhar (menu "Desenho"): 2D (simples), 3D e 3D detalhado (moradores em gente3d.js, inimigos e
 * pets em inimigos3d.js; sem escolha, é este). Em localStorage 'lume.simples' ('1' = 2D) e 'lume.detalhado' ('0' = 3D comum); sem nada, o jogo decide pelos fps.
 */
export const modo = {
  simples: !!globalThis.document && localStorage.getItem('lume.simples') === '1',
  detalhado: !globalThis.document || localStorage.getItem('lume.detalhado') !== '0',
};

/** A paleta do desenho 2D, com a cor da ala na cor-base (a mesma conta de spriteTex em mundo3d.js). */
export function paleta(nome, cor) {
  const def = SPRITES[nome];
  if (!cor || !def.cor) return def.pal;
  const tom = (alvo) => '#' + new THREE.Color(cor).lerp(new THREE.Color(alvo), 0.35).getHexString();
  const tons = [cor, tom('#FFFFFF'), tom('#000000')];
  return { ...def.pal, ...Object.fromEntries([...def.cor].map((l, i) => [l, tons[i]])) };
}

const geos = new Map();
const geo = (chave, fazer) => { if (!geos.has(chave)) geos.set(chave, fazer()); return geos.get(chave); };

/** Peças de um monstro: b (caixa de uma cor), rosto (plano na frente com pixel art) e piv (ponto de giro). */
function oficina(pal) {
  const mats = new Map();
  const mat = (rows) => {
    const chave = rows.join('|');
    if (!mats.has(chave)) { const m = new THREE.MeshBasicMaterial({ map: pix(rows, pal), alphaTest: 0.5 }); m.userData.map = m.map; mats.set(chave, m); }
    return mats.get(chave);
  };
  const por = (m, pai, [x, y, z], rot) => { m.position.set(x, y, z); if (rot) m.rotation.set(...rot); pai.add(m); return m; };
  return {
    mats,
    b: (pai, letra, [l, a, p], pos, rot) => por(new THREE.Mesh(geo(`b${l},${a},${p}`, () => new THREE.BoxGeometry(l, a, p)), mat([letra])), pai, pos, rot),
    rosto: (pai, rows, l, a, pos) => por(new THREE.Mesh(geo(`r${l},${a}`, () => new THREE.PlaneGeometry(l, a)), mat(rows)), pai, pos),
    piv: (pai, pos) => por(new THREE.Group(), pai, pos),
  };
}

// Cada modelo monta as peças em `p` (unidades de pixel do desenho, pés em y=0, frente em +z, direita em -x), só com letras da paleta
// do desenho 2D de mesmo nome, e devolve o que anima: anda(fase) (cresce enquanto anda) e sempre(t) (segundos).
const balanca = (pares) => ({ anda: (f) => { for (const [piv, k] of pares) piv.rotation.x = Math.sin(f) * 0.7 * k; } });
/** Coroa de ouro (base, quatro pontas e uma joia na frente) com a base em (x, y, z) e largura l. */
const COROA = (o, p, [x, y, z], l, ouro, joia) => {
  o.b(p, ouro, [l, 1, l], [x, y + 0.5, z]);
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) o.b(p, ouro, [1, 1.3, 1], [x + dx * (l / 2 - 0.5), y + 1.65, z + dz * (l / 2 - 0.5)]);
  o.b(p, joia, [1, 0.8, 0.3], [x, y + 0.5, z + l / 2 + 0.1]);
};
/** Armadura: W o metal, w os braços, pluma o penacho; viva acende os olhos; espada: [lâmina, guarda] na mão direita. */
const ARMADURA = ({ viva = false, W = 'W', w = 'w', pluma = 'r', espada = null }) => (o, p) => {
  const pe = [-1, 1].map((s) => { const v = o.piv(p, [s * 1.1, 4, 0]); o.b(v, W, [1.8, 4, 1.8], [0, -2, 0]); return v; });
  o.b(p, W, [5, 4, 3], [0, 6, 0]); o.rosto(p, ['..Y..', '..Y..', '.....', w.repeat(5)], 5, 4, [0, 6, 1.51]);
  const br = [-1, 1].map((s) => { const v = o.piv(p, [s * 3.3, 7.6, 0]); o.b(v, w, [1.6, 4, 1.6], [0, -2, 0]); return v; });
  o.b(p, W, [4, 3.5, 3.5], [0, 9.75, 0]); o.rosto(p, ['.....', viva ? '.vkv.' : '.kkk.', '.....', '.....'], 4, 3.5, [0, 9.75, 1.76]);
  o.b(p, pluma, [0.8, 2, 2.5], [0, 12.5, -0.3]); // o penacho
  if (espada) { // para a frente, na mão direita (-x, como nos bonecos)
    o.b(br[0], espada[0], [0.6, 0.6, 6], [0, -4, 3]);
    if (espada[1]) o.b(br[0], espada[1], [2.2, 0.6, 0.6], [0, -4, 0.6]);
  }
  return balanca([[pe[0], 1], [pe[1], -1], [br[0], 0.3], [br[1], -0.6]]);
};
const GOSMA = (o, p) => {
  o.b(p, 'L', [15, 2, 13], [0, 1, 0]);
  o.b(p, 'l', [14, 5, 12], [0, 4.5, 0]); o.rosto(p, ['..............', '...kk....kk...', '...kk....kk...', '......dd......', '..............'], 14, 5, [0, 4.5, 6.01]);
  o.b(p, 'l', [11, 2.5, 9], [0, 8.25, 0]);
  o.b(p, 'l', [6, 1.5, 5], [0, 10.25, 0]);
  o.b(p, 'w', [2, 1, 2], [-3, 9.6, 2.5]); // o brilho
};
/** Aranha: corpo com o rosto, abdômen atrás e 8 pernas que andam. */
const ARANHA = (rosto) => (o, p) => {
  o.b(p, 'A', [6, 4, 5], [0, 4, 1.5]); o.rosto(p, rosto, 6, 4, [0, 4, 4.01]);
  o.b(p, 'a', [7, 5, 6], [0, 4.5, -4]);
  const pernas = [];
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
    const v = o.piv(p, [s * 3, 4, 3 - i * 1.8]); o.b(v, 'k', [5, 0.8, 0.8], [s * 2.5, 0, 0]); v.rotation.z = -s * 0.93; pernas.push(v);
  }
  return { anda: (f) => pernas.forEach((v, i) => { v.rotation.y = Math.sin(f + i * 1.6) * 0.3; }) };
};
/** Livro voador: páginas com o rosto, lombada e as capas batendo como asas. */
const LIVRO = ({ l, a, rosto, fita }) => (o, p) => {
  o.b(p, 'w', [l, a, 2], [0, a / 2 + 1, 0]); o.rosto(p, rosto, l, a, [0, a / 2 + 1, 1.01]);
  o.b(p, 'p', [l, a + 0.4, 0.6], [0, a / 2 + 1, -1.3]); // a lombada
  const capas = [-1, 1].map((s) => { const v = o.piv(p, [s * l / 2, a / 2 + 1, -1.3]); o.b(v, 'P', [l, a + 1, 0.6], [s * l / 2, 0, 0]); return v; });
  o.b(p, fita, [1, 2.5, 0.3], [0, 0.25, 1.1]); // a fita
  return { sempre: (t) => { const k = 0.7 + Math.sin(t * 8) * 0.4; capas[0].rotation.y = k; capas[1].rotation.y = -k; } };
};
/** Inseto: cabeça, tórax e abdômen, seis pernas que andam e antenas; com mandíbulas, chifre, asas e coroa se pedir. */
const INSETO = ({ C = 'R', c = 'r', k = 'k', mandibula = null, chifre = null, asas = null, coroa = null, largo = 1 }) => (o, p) => {
  o.b(p, c, [5 * largo, 4, 7], [0, 3.5, -4]);                      // o abdômen
  o.b(p, C, [3.5 * largo, 3, 3.5], [0, 3.5, 0.5]);                // o tórax
  o.b(p, C, [4 * largo, 3.5, 3.5], [0, 4.5, 3.8]); o.rosto(p, ['k..k', '....'], 4 * largo, 2, [0, 5, 5.56]);
  for (const s of [-1, 1]) o.b(p, k, [0.4, 3, 0.4], [s * 1, 7, 4.8], [0.5, 0, s * 0.4]); // as antenas
  if (mandibula) for (const s of [-1, 1]) o.b(p, mandibula, [0.8, 0.8, 2.5], [s * 1.2, 3.6, 6.2], [0, s * 0.4, 0]);
  if (chifre) o.b(p, chifre, [0.9, 3, 0.9], [0, 7, 4.5], [0.5, 0, 0]);
  if (coroa) COROA(o, p, [0, 6.3, 3.8], 3, coroa, 'k');
  const asa = asas && [-1, 1].map((s) => { const v = o.piv(p, [s * 1.5, 5.5, -1]); o.b(v, asas, [4, 0.3, 6], [s * 2, 0, -2]); return v; });
  const pernas = [-1, 1].flatMap((s) => [-1.5, 0.5, 2.5].map((z) => { const v = o.piv(p, [s * 1.6 * largo, 3, z]); o.b(v, k, [3, 0.5, 0.5], [s * 1.4, -1.2, 0], [0, 0, s * -0.8]); return v; }));
  return { anda: (f) => pernas.forEach((v, i) => { v.rotation.y = Math.sin(f + i * 1.3) * 0.35; }), sempre: (t) => asa?.forEach((v, i) => { v.rotation.z = (i ? 1 : -1) * (0.3 + Math.sin(t * 6) * 0.2); }) };
};
export const MODELOS = {
  // ---- Ato 2 · Torre dos Espelhos (ala 1005) ----
  reflexo: (o, p) => {
    const pe = [-1, 1].map((s) => { const v = o.piv(p, [s * 1, 4, 0]); o.b(v, 'v', [1.6, 4, 1.6], [0, -2, 0]); return v; });
    o.b(p, 'V', [4.5, 5, 2.5], [0, 6.5, 0]); o.b(p, 'V', [3.5, 3.5, 3], [0, 10.7, 0]); o.rosto(p, ['.....', '.w.w.', '.....'], 3.5, 2, [0, 11, 1.51]);
    const br = [-1, 1].map((s) => { const v = o.piv(p, [s * 3, 8.5, 0]); o.b(v, 'v', [1.2, 4.5, 1.2], [0, -2.2, 0]); return v; });
    return { ...balanca([[pe[0], 1], [pe[1], -1], [br[0], -0.5], [br[1], 0.5]]), sempre: (t) => { p.position.x = Math.sin(t * 9) * 0.15; } }; // treme como um reflexo
  },
  gargula: (o, p) => {
    o.b(p, 'S', [4.5, 5, 4], [0, 4.5, 0]); o.rosto(p, ['.....', '.y.y.', '.....', '.kkk.'], 4.5, 4, [0, 5, 2.01]);
    for (const s of [-1, 1]) o.b(p, 's', [0.8, 2, 0.8], [s * 1.5, 7.8, 0], [0, 0, s * 0.3]); // os chifrinhos
    o.b(p, 's', [1, 1, 4], [0, 3, -3], [0.4, 0, 0]); // o rabo de pedra
    const asas = [-1, 1].map((s) => { const v = o.piv(p, [s * 2.2, 6, -0.5]); o.b(v, 's', [6, 0.5, 4], [s * 3, 0, 0]); return v; });
    return { sempre: (t) => { const a = Math.sin(t * 10) * 0.45; asas[0].rotation.z = -a; asas[1].rotation.z = a; } };
  },
  'armadura-espelhada': ARMADURA({ viva: true, W: 'W', w: 'w', pluma: 'r', espada: ['W', 'Y'] }),
  // ---- Ato 2 · Picos Gelados (ala 1004) ----
  cabra: (o, p) => {
    o.b(p, 'W', [4, 4, 8], [0, 5, 0]); o.b(p, 'W', [3, 3.5, 4], [0, 7.5, 5]); o.rosto(p, ['k..k', '.ww.'], 3, 2, [0, 7.8, 7.01]);
    for (const s of [-1, 1]) o.b(p, 'h', [0.8, 3, 0.8], [s * 1, 10, 4], [-0.6, 0, s * 0.3]); // os chifres
    o.b(p, 'w', [1.4, 2, 1], [0, 5.5, 5.8]); // a barbicha
    const patas = [[-1.4, 3], [1.4, 3], [-1.4, -3], [1.4, -3]].map(([x, z]) => { const v = o.piv(p, [x, 3, z]); o.b(v, 'w', [1, 3, 1], [0, -1.5, 0]); return v; });
    return balanca(patas.map((v, i) => [v, i === 0 || i === 3 ? 1 : -1]));
  },
  'morcego-cristal': (o, p) => {
    o.b(p, 'k', [4, 4, 3.5], [0, 4, 0]); o.rosto(p, ['....', 'w..w', '....', '....'], 4, 4, [0, 4, 1.76]);
    for (const s of [-1, 1]) o.b(p, 'k', [1, 1.5, 1], [s * 1.3, 6.75, 0]);
    const asas = [-1, 1].map((s) => { const v = o.piv(p, [s * 2, 5, 0]); o.b(v, 'W', [7, 0.5, 4], [s * 3.5, 0, 0]); return v; });
    return { sempre: (t) => { const a = Math.sin(t * 12) * 0.5; asas[0].rotation.z = -a; asas[1].rotation.z = a; } };
  },
  'urso-gelo': (o, p) => {
    o.b(p, 'W', [7, 5.5, 10], [0, 5.5, 0]); o.b(p, 'W', [5, 4.5, 4.5], [0, 8, 6]); o.rosto(p, ['k...k', '.....', '.bkb.'], 5, 3, [0, 8, 8.26]);
    for (const s of [-1, 1]) o.b(p, 'W', [1.2, 1.2, 1], [s * 2, 10.6, 5.5]);
    const patas = [[-2.3, 3.5], [2.3, 3.5], [-2.3, -3.5], [2.3, -3.5]].map(([x, z]) => { const v = o.piv(p, [x, 3, z]); o.b(v, 'w', [2, 3, 2], [0, -1.5, 0]); return v; });
    return balanca(patas.map((v, i) => [v, (i === 0 || i === 3 ? 1 : -1) * 0.6]));
  },
  'dragao-inverno': (o, p) => {
    o.b(p, 'B', [8, 6, 11], [0, 7, 0]); o.b(p, 'b', [5, 1, 8], [0, 3.8, 0.5]);
    o.b(p, 'B', [3, 5, 3], [0, 11, 5.5], [0.5, 0, 0]);                        // o pescoço
    o.b(p, 'B', [5, 4, 6], [0, 14, 8]); o.rosto(p, ['k...k', '.....', '.www.'], 5, 3, [0, 14.5, 11.01]);
    for (const s of [-1, 1]) o.b(p, 'w', [0.8, 3, 0.8], [s * 1.6, 17, 6.8], [-0.5, 0, s * 0.3]);   // os chifres
    o.b(p, 'b', [2.5, 2.5, 9], [0, 6, -9], [0.3, 0, 0]);                         // o rabo
    const asas = [-1, 1].map((s) => { const v = o.piv(p, [s * 4, 10, 0]); o.b(v, 'w', [11, 0.6, 7], [s * 5.5, 0, 0]); return v; });
    const patas = [[-3, 3.5], [3, 3.5], [-3, -3.5], [3, -3.5]].map(([x, z]) => { const v = o.piv(p, [x, 4, z]); o.b(v, 'b', [2, 4, 2], [0, -2, 0]); return v; });
    return { ...balanca(patas.map((v, i) => [v, (i === 0 || i === 3 ? 1 : -1) * 0.5])), sempre: (t) => { const a = Math.sin(t * 3) * 0.35; asas[0].rotation.z = -a; asas[1].rotation.z = a; } };
  },
  // ---- Ato 2 · Formigueiro Real (ala 1003) ----
  formiga: INSETO({}),
  'formiga-soldado': INSETO({ mandibula: 'y', largo: 1.2 }),
  besouro: INSETO({ C: 'B', c: 'B', chifre: 'b', largo: 1.5 }),
  'imperatriz-formigas': INSETO({ mandibula: 'y', asas: 'w', coroa: 'Y', largo: 1.3 }),
  gosma: GOSMA,
  rato: (o, p) => {
    o.b(p, 'G', [6, 4, 9], [0, 3, 0]);
    o.b(p, 'G', [5, 4, 4], [0, 3.5, 6.5]); o.rosto(p, ['.....', 'k...k', '.....', '..p..'], 5, 4, [0, 3.5, 8.51]);
    for (const s of [-1, 1]) o.b(p, 'p', [1.5, 1.5, 0.6], [s * 1.8, 6.2, 5.5]);
    o.b(p, 'p', [0.8, 0.8, 6], [0, 2.5, -7], [-0.3, 0, 0]); // o rabo
    const patas = [[-2, 3], [2, 3], [-2, -3], [2, -3]].map(([x, z]) => { const v = o.piv(p, [x, 1, z]); o.b(v, 'g', [1, 1, 1], [0, -0.5, 0]); return v; });
    return balanca(patas.map((v, i) => [v, i === 0 || i === 3 ? 1 : -1]));
  },
  morcego: (o, p) => {
    o.b(p, 'k', [4, 4, 3.5], [0, 4, 0]); o.rosto(p, ['....', 'w..w', '....', '....'], 4, 4, [0, 4, 1.76]);
    for (const s of [-1, 1]) o.b(p, 'k', [1, 1.5, 1], [s * 1.3, 6.75, 0]);
    o.b(p, 'k', [1, 1, 1], [0, 1.5, 0]);
    const asas = [-1, 1].map((s) => { const v = o.piv(p, [s * 2, 5, 0]); o.b(v, 'W', [7, 0.5, 4], [s * 3.5, 0, 0]); return v; });
    return { sempre: (t) => { const a = Math.sin(t * 12) * 0.5; asas[0].rotation.z = -a; asas[1].rotation.z = a; } };
  },
  golem: (o, p) => {
    const pe = [-1, 1].map((s) => { const v = o.piv(p, [s * 1.8, 4, 0]); o.b(v, 's', [2.5, 4, 2.5], [0, -2, 0]); return v; });
    o.b(p, 'S', [8, 5, 5], [0, 6.5, 0]); o.b(p, 's', [3, 1.5, 0.4], [1, 7, 2.6]);
    o.b(p, 'S', [4.5, 3.5, 4], [0, 10.75, 0.3]); o.rosto(p, ['.....', '.y.y.', '.....', '.kkk.'], 4.5, 3.5, [0, 10.75, 2.31]);
    const br = [-1, 1].map((s) => { const v = o.piv(p, [s * 5.2, 8.5, 0]); o.b(v, 'S', [2.5, 5, 2.5], [0, -2.5, 0]); o.b(v, 's', [3, 2, 3], [0, -6, 0]); return v; });
    return balanca([[pe[0], 0.6], [pe[1], -0.6], [br[0], -0.5], [br[1], 0.5]]);
  },
  livro: LIVRO({ l: 6, a: 7, rosto: ['......', '......', '.k..k.', '......', '......', '......', '......'], fita: 'y' }),
  sombra: (o, p) => {
    o.b(p, 'K', [6, 7, 4.5], [0, 6.5, 0]);
    o.b(p, 'K', [5, 3, 4], [0, 11.5, 0]); o.rosto(p, ['.....', '.V.V.', '.v.v.'], 5, 3, [0, 11.5, 2.01]);
    const fiapos = [[-2, 1], [1.8, -1], [0.2, 1.6]].map(([x, z]) => { const v = o.piv(p, [x, 3, z]); o.b(v, 'k', [1.5, 3, 1.5], [0, -1.5, 0]); return v; });
    return { sempre: (t) => fiapos.forEach((v, i) => { v.rotation.z = Math.sin(t * 3 + i * 2) * 0.3; }) };
  },
  aranha: ARANHA(['........', '.wk..wk.', '.ww..ww.', '...yy...']),
  armadura: ARMADURA({}), // a de enfeite, antes de acordar
  'armadura-viva': ARMADURA({ viva: true, espada: ['W'] }),
  goblin: (o, p) => {
    const pe = [-1, 1].map((s) => { const v = o.piv(p, [s * 1.2, 3.5, 0]); o.b(v, 'G', [1.6, 2.5, 1.6], [0, -1.25, 0]); o.b(v, 'B', [2, 1, 2.4], [0, -3, 0.3]); return v; });
    o.b(p, 'b', [5, 3.5, 3], [0, 5.25, 0]); o.b(p, 'r', [5.2, 0.8, 3.2], [0, 4.4, 0]);
    o.b(p, 'g', [5, 4, 4], [0, 9, 0.2]); o.rosto(p, ['........', '.wk..kw.', '........', '..dddd..'], 5, 4, [0, 9, 2.21]);
    for (const s of [-1, 1]) o.b(p, 'G', [2.5, 1, 0.6], [s * 3.5, 9.5, 0], [0, 0, s * 0.3]);
    const br = [-1, 1].map((s) => { const v = o.piv(p, [s * 3, 6.5, 0]); o.b(v, 'g', [1.4, 3.5, 1.4], [0, -1.75, 0]); return v; });
    o.b(br[0], 's', [0.5, 10, 0.5], [0, -2.5, 1]); o.b(br[0], 'm', [1, 1.5, 1], [0, 3.25, 1]); // a lança, na mão direita (-x)
    return balanca([[pe[0], 1], [pe[1], -1], [br[1], -0.6]]);
  },

  // ---------- os Guardiões (e o espelho do Malvar) ----------
  'rei-gosmas': (o, p) => { GOSMA(o, p); COROA(o, p, [0, 11, 0], 5, 'Y', 'r'); },
  'cozinheiro-pedra': (o, p) => { // um golem de avental e chapéu de cozinheiro
    const pe = [-1, 1].map((s) => { const v = o.piv(p, [s * 1.8, 4, 0]); o.b(v, 'S', [2.5, 3, 2.5], [0, -1.5, 0]); o.b(v, 's', [3, 1, 3.4], [0, -3.5, 0.3]); return v; });
    o.b(p, 'S', [8, 5, 5], [0, 6.5, 0]); o.rosto(p, ['wwwwww', 'wWwwWw', 'wwwwww', 'wwwwww', 'wwwwww'], 6, 5, [0, 6.5, 2.51]); // o avental
    const br = [-1, 1].map((s) => { const v = o.piv(p, [s * 5.2, 8.5, 0]); o.b(v, 'S', [2.5, 4.5, 2.5], [0, -2.25, 0]); o.b(v, 's', [2.8, 1.8, 2.8], [0, -5.2, 0]); return v; });
    o.b(p, 'S', [5, 3.5, 4.5], [0, 10.75, 0]); o.rosto(p, ['......', '.ykky.', '......', '.rrrr.'], 5, 3.5, [0, 10.75, 2.26]);
    o.b(p, 'W', [5.4, 1, 4.9], [0, 13, 0]); o.b(p, 'w', [6, 3, 5.5], [0, 15, 0]); o.b(p, 'w', [4, 1.2, 4], [0, 17.1, 0]); // o chapéu
    return balanca([[pe[0], 0.6], [pe[1], -0.6], [br[0], -0.5], [br[1], 0.5]]);
  },
  grimorio: LIVRO({ l: 12, a: 11, fita: 'r', rosto: [
    '............', '............', '..W......W..', '.kk......kk.', '.vk......vk.', '............',
    '.kkkkkkkkkk.', '.kwkwkwkwkk.', '.krrrrrrrrk.', '.kkwkwkwkkk.', '............'] }),
  'rainha-aranha': (o, p) => {
    const anima = ARANHA(['........', '.wk..wk.', '.ww..ww.', '...rr...'])(o, p);
    o.b(p, 'v', [2, 0.3, 3], [0, 7.1, -4]); // a marca nas costas
    COROA(o, p, [0, 6, 1.5], 3, 'y', 'r');
    return anima;
  },
  'cavaleiro-onix': ARMADURA({ viva: true, W: 'K', w: 'w', pluma: 'R', espada: ['s', 'Y'] }),
  malvar: (o, p) => { // vaidoso: capa, bigodão, coroa e cetro
    const pe = [-1, 1].map((s) => { const v = o.piv(p, [s * 1, 3, 0]); o.b(v, 'P', [1.6, 3, 1.6], [0, -1.5, 0]); o.b(v, 'k', [1.8, 1, 2.2], [0, -3, 0.2]); return v; });
    o.b(p, 'P', [9, 7, 1], [0, 5.5, -2]); o.b(p, 'P', [10.5, 2.5, 1.4], [0, 2.25, -2]); // a capa
    o.b(p, 'p', [6.5, 5, 3.5], [0, 5.5, 0]); o.rosto(p, ['..www..', '..www..', '..www..', '..rrr..', '..rrr..'], 6.5, 5, [0, 5.5, 1.76]);
    const br = [-1, 1].map((s) => { const v = o.piv(p, [s * 4, 7.5, 0]); o.b(v, 'p', [1.4, 4, 1.4], [0, -2, 0]); o.b(v, 's', [1.2, 1, 1.2], [0, -4.3, 0]); return v; });
    o.b(br[0], 'y', [0.5, 7, 0.5], [0, -3, 1]); o.b(br[0], 'g', [1.2, 1.2, 1.2], [0, 1, 1]); // o cetro
    o.b(p, 's', [4.6, 4.4, 4.4], [0, 10.2, 0]); o.rosto(p, ['......', '.k..k.', '......', 'bbssbb', 'b....b'], 4.6, 4.4, [0, 10.2, 2.21]);
    COROA(o, p, [0, 12.4, 0], 4, 'y', 'r');
    return balanca([[pe[0], 1], [pe[1], -1], [br[0], 0.3], [br[1], -0.6]]);
  },
  'espelho-malvar': (o, p) => { // a moldura em pé, com o vidro e o Malvar desenhados na frente
    o.b(p, 'S', [8.5, 11, 0.8], [0, 7.5, -0.2]);
    o.rosto(p, SPRITES['espelho-malvar'].rows, 9, 12, [0, 7, 0.21]);
  },
  // ---- Ato 2 · Floresta (ala 1001) ----
  cogumelo: (o, p) => {
    const pe = [-1, 1].map((s) => { const v = o.piv(p, [s * 1.5, 2, 0]); o.b(v, 'w', [1.6, 2, 1.6], [0, -1, 0]); return v; });
    o.b(p, 'w', [6, 5, 5], [0, 4.5, 0]); o.rosto(p, ['......', '.k..k.', '..pp..', '......'], 6, 4, [0, 4.5, 2.51]);
    o.b(p, 'R', [11, 3.5, 10], [0, 8.75, 0]); o.b(p, 'r', [8, 1.5, 7], [0, 11.2, 0]);
    for (const [x, z] of [[-3, 3], [3, -2], [1, 4]]) o.b(p, 'w', [1.6, 0.6, 1.6], [x, 10.6, z]); // as pintas
    return balanca([[pe[0], 1], [pe[1], -1]]);
  },
  lobinho: (o, p) => {
    o.b(p, 'G', [4, 3.5, 7.5], [0, 3.5, 0]);
    o.b(p, 'G', [4, 3.5, 3.5], [0, 5.2, 4.8]); o.rosto(p, ['y..y', '....', '.kk.', '.ww.'], 4, 3.5, [0, 5.2, 6.56]);
    for (const s of [-1, 1]) o.b(p, 'g', [1, 1.8, 0.8], [s * 1.4, 7.8, 4.4]); // as orelhas de folha
    o.b(p, 'g', [2.2, 2.2, 4], [0, 4.5, -5.5], [0.6, 0, 0]); // o rabo de folha
    const patas = [[-1.4, 2.5], [1.4, 2.5], [-1.4, -2.5], [1.4, -2.5]].map(([x, z]) => { const v = o.piv(p, [x, 2, z]); o.b(v, 'g', [1, 2, 1], [0, -1, 0]); return v; });
    return balanca(patas.map((v, i) => [v, i === 0 || i === 3 ? 1 : -1]));
  },
  abelha: (o, p) => {
    o.b(p, 'Y', [5.5, 5, 6.5], [0, 4, 0]); o.rosto(p, ['......', 'k....k', '.r..r.', '......'], 5.5, 4, [0, 4.5, 3.26]);
    for (const z of [-0.8, -2.6]) o.b(p, 'k', [5.7, 5.2, 0.8], [0, 4, z]); // as listras
    o.b(p, 'k', [1, 1, 1.6], [0, 3, -3.8]); // o ferrão
    const asas = [-1, 1].map((s) => { const v = o.piv(p, [s * 2, 6.5, 0]); o.b(v, 'w', [4, 0.4, 3], [s * 2, 0, 0]); return v; });
    return { sempre: (t) => { const a = Math.sin(t * 22) * 0.6; asas[0].rotation.z = -a; asas[1].rotation.z = a; } };
  },
  'carvalho-anciao': (o, p) => {
    const pe = [-1, 1].map((s) => { const v = o.piv(p, [s * 2, 5, 0]); o.b(v, 'b', [2.5, 5, 2.5], [0, -2.5, 0]); o.b(v, 'b', [3.5, 1, 4], [0, -4.6, 0.6]); return v; });
    o.b(p, 'B', [8, 9, 6], [0, 9.5, 0]);
    o.rosto(p, ['........', '.k....k.', '........', '..wwww..', '.wwwwww.', '..wwww..', '........'], 8, 7, [0, 10, 3.01]);
    const br = [-1, 1].map((s) => { const v = o.piv(p, [s * 4, 12, 0]); o.b(v, 'B', [1.6, 6, 1.6], [s * 1.5, -2, 0], [0, 0, s * 0.5]); o.b(v, 'L', [3, 3, 3], [s * 3, -4.5, 0]); return v; });
    o.b(p, 'L', [16, 7, 13], [0, 17.5, 0]); o.b(p, 'l', [10, 3, 9], [0, 22, 0]);
    for (const [x, z] of [[-5, 4], [4, 5], [6, -3], [-6, -4]]) o.b(p, 'l', [3, 2, 3], [x, 19, z]);
    return { ...balanca([[pe[0], 0.5], [pe[1], -0.5]]), sempre: (t) => { br[0].rotation.x = Math.sin(t * 1.5) * 0.2; br[1].rotation.x = -Math.sin(t * 1.5) * 0.2; } };
  },
  // ---- Ato 2 · Lago Espelhado (ala 1002) ----
  caranguejo: (o, p) => {
    o.b(p, 'R', [8, 3, 6], [0, 3, 0]); o.rosto(p, ['..w....w..', '..k....k..'], 8, 2, [0, 3.5, 3.01]);
    for (const s of [-1, 1]) { o.b(p, 'R', [0.8, 2.2, 0.8], [s * 1.6, 5.2, 1.5]); o.b(p, 'w', [1, 1, 1], [s * 1.6, 6.6, 1.5]); } // os olhos em haste
    const garras = [-1, 1].map((s) => { const v = o.piv(p, [s * 4, 3.5, 2]); o.b(v, 'r', [2.5, 2, 3], [s * 1, 0, 1.5]); return v; });
    const patas = [-1, 1].flatMap((s) => [-1.5, 0, 1.5].map((z) => { const v = o.piv(p, [s * 4, 2, z]); o.b(v, 'R', [2.5, 0.6, 0.6], [s * 1.2, -0.8, 0], [0, 0, s * -0.6]); return v; }));
    return { anda: (f) => patas.forEach((v, i) => { v.rotation.y = Math.sin(f + i) * 0.3; }), sempre: (t) => garras.forEach((v, i) => { v.rotation.x = Math.sin(t * 4 + i * 2) * 0.3; }) };
  },
  sapo: (o, p) => {
    o.b(p, 'G', [6, 3.5, 6], [0, 2.5, 0]); o.rosto(p, ['......', 'pppppp'], 6, 1.5, [0, 2.2, 3.01]);
    for (const s of [-1, 1]) { o.b(p, 'y', [1.8, 1.8, 1.8], [s * 2, 5, 2]); o.b(p, 'k', [0.8, 0.8, 0.4], [s * 2, 5.1, 2.95]); }
    const pernas = [-1, 1].map((s) => { const v = o.piv(p, [s * 3, 1.5, -2]); o.b(v, 'g', [1.4, 1.2, 4], [0, -0.6, 0.5]); return v; });
    return balanca([[pernas[0], 1], [pernas[1], 1]]);
  },
  peixe: (o, p) => {
    o.b(p, 'B', [3, 4, 8], [0, 4, 0]); o.rosto(p, ['k..k', '....'], 3, 2, [0, 4.5, 4.01]);
    o.b(p, 'b', [0.6, 3, 2.5], [0, 4, -5]); // o rabo
    const asas = [-1, 1].map((s) => { const v = o.piv(p, [s * 1.5, 5, 1]); o.b(v, 'w', [4, 0.3, 3], [s * 2, 0, 0]); return v; });
    return { sempre: (t) => { const a = Math.sin(t * 14) * 0.5; asas[0].rotation.z = -a; asas[1].rotation.z = a; } };
  },
  tentaculo: (o, p) => {
    const partes = [0, 1, 2, 3].map((i) => o.piv(p, [0, i * 3, 0]));
    partes.forEach((v, i) => o.b(v, i % 2 ? 'c' : 'C', [2.6 - i * 0.4, 3, 2.6 - i * 0.4], [0, 1.5, 0]));
    o.b(partes[3], 'w', [1, 1, 1], [0, 3.2, 0.6]);
    return { sempre: (t) => partes.forEach((v, i) => { v.rotation.z = Math.sin(t * 2 + i) * 0.18 * i; }) };
  },
  'kraken-cristal': (o, p) => {
    o.b(p, 'C', [10, 9, 9], [0, 10, 0]); o.b(p, 'w', [6, 3, 6], [0, 15.5, 0]);
    o.rosto(p, ['..........', '.yk....ky.', '..........', '...cccc...'], 10, 4, [0, 9.5, 4.51]);
    const bracos = [0, 1, 2, 3, 4, 5].map((i) => { const a = i / 6 * Math.PI * 2, v = o.piv(p, [Math.cos(a) * 4, 5.5, Math.sin(a) * 4]); o.b(v, i % 2 ? 'c' : 'C', [1.8, 6, 1.8], [0, -3, 0]); return v; });
    return { sempre: (t) => bracos.forEach((v, i) => { v.rotation.x = Math.sin(t * 2 + i) * 0.4; v.rotation.z = Math.cos(t * 1.7 + i) * 0.3; }) };
  },
  // pets novos (2026-12-09)
  pintinho: (o, p) => {
    o.b(p, 'Y', [4, 3.5, 4.5], [0, 2.8, 0]); o.b(p, 'Y', [3, 3, 3], [0, 5.6, 1]); o.rosto(p, ['k.k', '...'], 3, 2, [0, 6, 2.51]);
    o.b(p, 'o', [1, 0.8, 1.2], [0, 5.2, 3]); o.b(p, 'y', [0.6, 2, 3], [-2.3, 3, 0]); o.b(p, 'y', [0.6, 2, 3], [2.3, 3, 0]); // o bico e as asinhas
    const pes = [-1, 1].map((s) => { const v = o.piv(p, [s * 1, 1, 0]); o.b(v, 'o', [0.6, 1, 1.2], [0, -0.5, 0.2]); return v; });
    return balanca([[pes[0], 1], [pes[1], -1]]);
  },
  gatinho: (o, p) => {
    o.b(p, 'C', [3.5, 3, 6.5], [0, 3, 0]); o.b(p, 'C', [3.5, 3, 3], [0, 4.6, 4]); o.rosto(p, ['k..k', '.pp.', 'w..w'], 3.5, 3, [0, 4.6, 5.51]);
    for (const s of [-1, 1]) o.b(p, 'c', [1, 1.4, 0.8], [s * 1.2, 6.6, 3.8]);
    o.b(p, 'c', [1, 1, 5], [0, 5, -4.5], [-0.7, 0, 0]); // o rabo em pé
    const patas = [[-1.2, 2.2], [1.2, 2.2], [-1.2, -2.2], [1.2, -2.2]].map(([x, z]) => { const v = o.piv(p, [x, 1.6, z]); o.b(v, 'c', [0.9, 1.6, 0.9], [0, -0.8, 0]); return v; });
    return balanca(patas.map((v, i) => [v, i === 0 || i === 3 ? 1 : -1]));
  },
  coelho: (o, p) => {
    o.b(p, 'W', [4, 3.5, 5], [0, 2.8, 0]); o.b(p, 'W', [3.2, 3, 3], [0, 5.5, 2]); o.rosto(p, ['k..k', '.pp.'], 3.2, 2, [0, 5.6, 3.51]);
    for (const s of [-1, 1]) o.b(p, 'W', [0.9, 4, 0.8], [s * 0.9, 8.8, 1.6]); // as orelhas compridas
    o.b(p, 'w', [1.6, 1.6, 1.4], [0, 2.8, -3]);
    const pes = [-1, 1].map((s) => { const v = o.piv(p, [s * 1.3, 1, -1]); o.b(v, 'w', [1.2, 1, 2.6], [0, -0.5, 0.6]); return v; });
    return balanca([[pes[0], 1], [pes[1], 1]]);
  },
  tartaruga: (o, p) => {
    o.b(p, 'B', [6.5, 3, 7], [0, 3, 0]); o.b(p, 'b', [4, 0.6, 4], [0, 4.7, 0]);
    o.b(p, 'G', [2.4, 2.2, 2.4], [0, 2.8, 4.5]); o.rosto(p, ['k.k', '...'], 2.4, 2, [0, 3, 5.71]);
    const patas = [[-3, 2.5], [3, 2.5], [-3, -2.5], [3, -2.5]].map(([x, z]) => { const v = o.piv(p, [x, 1.6, z]); o.b(v, 'G', [1.4, 1.6, 1.4], [0, -0.8, 0]); return v; });
    return balanca(patas.map((v, i) => [v, (i === 0 || i === 3 ? 1 : -1) * 0.5]));
  },
  fenix: (o, p) => {
    o.b(p, 'R', [3.5, 4, 5], [0, 4, 0]); o.b(p, 'R', [3, 3, 3], [0, 7, 2]); o.rosto(p, ['k..k', '.YY.'], 3, 2, [0, 7.2, 3.51]);
    o.b(p, 'Y', [1, 2, 1], [0, 9.5, 1.5]); o.b(p, 'O', [2, 1.2, 5], [0, 3.5, -4.5], [0.5, 0, 0]); // a crista e a cauda
    const asas = [-1, 1].map((s) => { const v = o.piv(p, [s * 1.8, 5.5, 0]); o.b(v, 'O', [5.5, 0.5, 3.5], [s * 2.8, 0, 0]); return v; });
    return { sempre: (t) => { const a = Math.sin(t * 8) * 0.55; asas[0].rotation.z = -a; asas[1].rotation.z = a; } };
  },
  esquilo: (o, p) => {
    o.b(p, 'O', [3.5, 3.5, 5], [0, 3, 0]); o.b(p, 'O', [3.5, 3, 3], [0, 5, 3]); o.rosto(p, ['k..k', '.ww.', '....'], 3.5, 3, [0, 5, 4.51]);
    for (const s of [-1, 1]) o.b(p, 'O', [0.8, 1.4, 0.8], [s * 1.2, 7.2, 2.8]);
    o.b(p, 'O', [3, 6, 2.5], [0, 6, -4], [-0.3, 0, 0]); o.b(p, 'o', [2.6, 2, 2], [0, 9, -5]); // o rabo enorme
    const patas = [[-1, 1.5], [1, 1.5], [-1, -1.5], [1, -1.5]].map(([x, z]) => { const v = o.piv(p, [x, 1.4, z]); o.b(v, 'o', [0.8, 1.4, 0.8], [0, -0.7, 0]); return v; });
    return balanca(patas.map((v, i) => [v, i === 0 || i === 3 ? 1 : -1]));
  },
  // os pets (marco 14): pequenos e fofos; seguem o herói
  vagalume: (o, p) => {
    o.b(p, 'k', [2, 2, 2], [0, 4, 1]); o.rosto(p, ['w.w', '...'], 2, 2, [0, 4, 2.01]);
    o.b(p, 'Y', [2.6, 2.6, 3], [0, 3, -1.4]); o.b(p, 'y', [1.6, 1.6, 1], [0, 3, -3.2]); // o rabinho que acende
    const asas = [-1, 1].map((s) => { const v = o.piv(p, [s, 5, 0]); o.b(v, 'w', [3, 0.3, 2], [s * 1.5, 0, 0]); return v; });
    return { sempre: (t) => { const a = Math.sin(t * 20) * 0.6; asas[0].rotation.z = -a; asas[1].rotation.z = a; } };
  },
  raposa: (o, p) => {
    o.b(p, 'O', [4, 3, 7], [0, 3.5, 0]);
    o.b(p, 'O', [4, 3.5, 3.5], [0, 5, 4.5]); o.rosto(p, ['k..k', '....', '.ww.', '.wk.'], 4, 3.5, [0, 5, 6.26]);
    for (const s of [-1, 1]) o.b(p, 'O', [1, 1.6, 0.8], [s * 1.4, 7.5, 4]);
    o.b(p, 'O', [2, 2, 4.5], [0, 4.5, -5.5], [0.5, 0, 0]); o.b(p, 'w', [1.6, 1.6, 1.4], [0, 6, -7.6]); // o rabo com a ponta branca
    const patas = [[-1.4, 2.5], [1.4, 2.5], [-1.4, -2.5], [1.4, -2.5]].map(([x, z]) => { const v = o.piv(p, [x, 2, z]); o.b(v, 'o', [1, 2, 1], [0, -1, 0]); return v; });
    return balanca(patas.map((v, i) => [v, i === 0 || i === 3 ? 1 : -1]));
  },
  coruja: (o, p) => {
    o.b(p, 'B', [5, 7, 4], [0, 4.5, 0]); o.rosto(p, ['YY.YY', 'Yk.kY', '..o..', '.ccc.', 'ccccc', 'cBcBc', '.ccc.'], 5, 7, [0, 4.5, 2.01]);
    for (const s of [-1, 1]) o.b(p, 'b', [1, 1.5, 1], [s * 2, 8.6, 0]); // as orelhas de pena
    const asas = [-1, 1].map((s) => { const v = o.piv(p, [s * 2.5, 6.5, 0]); o.b(v, 'b', [0.8, 4.5, 3], [s * 0.4, -2.2, 0]); return v; });
    o.b(p, 'o', [3.5, 0.6, 1.5], [0, 0.5, 0.5]); // os pés
    return { sempre: (t) => { const a = Math.sin(t * 6) * 0.35 + 0.2; asas[0].rotation.z = -a; asas[1].rotation.z = a; } };
  },
  dragao: (o, p) => {
    o.b(p, 'G', [5, 4.5, 6], [0, 4, 0]); o.b(p, 'r', [3.6, 3, 0.4], [0, 3.6, 3.1]); // a barriga
    o.b(p, 'G', [4.5, 4, 4], [0, 8, 2]); o.rosto(p, ['k..k', '....', '.ww.', '....'], 4.5, 4, [0, 8, 4.01]);
    for (const s of [-1, 1]) o.b(p, 'Y', [0.8, 1.6, 0.8], [s * 1.4, 10.6, 1.5]); // os chifrinhos
    o.b(p, 'g', [1.6, 1.6, 5], [0, 2.5, -5], [0.4, 0, 0]); // o rabo
    const pe = [-1, 1].map((s) => { const v = o.piv(p, [s * 1.6, 2, 0.5]); o.b(v, 'g', [1.4, 2, 1.6], [0, -1, 0]); return v; });
    const asas = [-1, 1].map((s) => { const v = o.piv(p, [s * 2.4, 6, -0.5]); o.b(v, 'r', [5, 0.4, 3.5], [s * 2.5, 0, 0]); return v; });
    return { anda: (f) => { pe[0].rotation.x = Math.sin(f) * 0.6; pe[1].rotation.x = -Math.sin(f) * 0.6; }, sempre: (t) => { const a = Math.sin(t * 9) * 0.5; asas[0].rotation.z = -a; asas[1].rotation.z = a; } };
  },
};
MODELOS['malvar-magnifico'] = MODELOS.malvar;
MODELOS.malvarzinho = MODELOS.malvar; // o mesmo Malvar: o combate o faz gigante (Ato 2)

// as malhas detalhadas de cada monstro (por cor) são fundidas uma vez e repartidas
const fundidas = new Map();
/** Cada junta do modelo detalhado vira uma malha só, com o contorno (traco) e a sombra nos vértices. */
function fundir(raiz, chave, traco, material) {
  const juntas = [];
  raiz.traverse((g) => { if (g.isGroup) juntas.push(g); });
  if (!fundidas.has(chave)) fundidas.set(chave, juntas.map((g) => {
    const solto = new THREE.Group(), pecas = g.children.filter((f) => f.isMesh);
    if (!pecas.length) return null;
    solto.add(...pecas); assar(solto, CONTORNO, traco);
    return solto.children[0].geometry;
  }));
  fundidas.get(chave).forEach((geometria, i) => {
    const g = juntas[i], filhas = g.children.filter((f) => f.isGroup);
    g.clear(); if (filhas.length) g.add(...filhas);
    if (geometria) g.add(new THREE.Mesh(geometria, material));
  });
}

export function criarMonstro3d(nome, cor) {
  if (!MODELOS[nome] || !SPRITES[nome]) return null;
  const corpo = new THREE.Group();
  let parte = null, mats = [], anima = {}, branco = false, rgb = [1, 1, 1], opac = 1;
  const aplicar = () => {
    for (const m of mats) {
      if (m.userData.fundida) m.vertexColors = !branco; else m.map = branco ? null : m.userData.map;
      m.color.setRGB(...(branco ? [1, 1, 1] : rgb));
      m.transparent = opac < 1; m.opacity = opac; m.needsUpdate = true;
    }
  };
  const montar = (n) => {
    parte?.removeFromParent();
    const detalhado = modo.detalhado && INIMIGOS[n];
    const o = detalhado ? oficinaDetalhada(paleta(n, cor)) : oficina(paleta(n, cor));
    const dentro = new THREE.Group(); // o modelo pode se mexer nele (flutuar, respirar) sem sair da escala
    parte = new THREE.Group(); parte.add(dentro); anima = (detalhado || MODELOS[n])(o, dentro) || {};
    const caixa = new THREE.Box3().setFromObject(parte), alto = caixa.max.y - caixa.min.y;
    if (detalhado) {
      const material = new THREE.MeshBasicMaterial({ vertexColors: true });
      material.userData.fundida = true; mats = [material];
      // contorno de uns 0,018 no mundo (nos bichinhos, no máximo 3,5% da altura)
      fundir(parte, n + (cor || ''), alto * Math.min(0.018 / SPRITES[n].altura, 0.035), material);
    } else mats = [...o.mats.values()];
    parte.scale.setScalar(1 / alto); parte.position.y = -0.5 - caixa.min.y / alto; // altura 1, centro no meio
    corpo.add(parte); aplicar();
  };
  montar(nome);
  corpo.tingir = (r, g, b) => { rgb = [r, g, b]; if (!branco) for (const m of mats) m.color.setRGB(r, g, b); };
  corpo.piscar = (sim) => { if (sim !== branco) { branco = sim; aplicar(); } };
  corpo.trocar = (n) => { if (MODELOS[n] && SPRITES[n]) montar(n); };
  corpo.opacidade = (v) => { if (v !== opac) { opac = v; aplicar(); } };
  corpo.mexer = (fase, t) => { anima.anda?.(fase); anima.sempre?.(t); };
  return corpo;
}
