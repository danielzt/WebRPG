// Os monstros em 3D: blocos com pixel art, como os bonecos dos heróis, nas mesmas cores do desenho 2D (arte.SPRITES),
// então a cor da ala (cor=) pinta os dois. Todo monstro tem as duas versões: o 2D é o modo simples (menu ou fps baixo).
// criarMonstro3d(nome, cor) devolve um THREE.Group de altura 1 e centro no meio (como o sprite, que o combate escala),
// com a mesma interface do sprite em combate.js: tingir, piscar, trocar, opacidade e mexer. Sem modelo, devolve null.
import * as THREE from '../vendor/three-0.187.0/three.module.min.js';
import { SPRITES } from './arte.js';
import { pix } from './bonecos.js';

/** Modo simples: monstros em 2D. Em localStorage 'lume.simples': '1' ligado, '0' 3D escolhido no menu, nada: o jogo decide pelos fps. */
export const modo = { simples: !!globalThis.document && localStorage.getItem('lume.simples') === '1' };

/** A paleta do desenho 2D, com a cor da ala na cor-base (a mesma conta de spriteTex em mundo3d.js). */
function paleta(nome, cor) {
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
const ARMADURA = (viva) => (o, p) => {
  const pe = [-1, 1].map((s) => { const v = o.piv(p, [s * 1.1, 4, 0]); o.b(v, 'W', [1.8, 4, 1.8], [0, -2, 0]); return v; });
  o.b(p, 'W', [5, 4, 3], [0, 6, 0]); o.rosto(p, ['..Y..', '..Y..', '.....', 'wwwww'], 5, 4, [0, 6, 1.51]);
  const br = [-1, 1].map((s) => { const v = o.piv(p, [s * 3.3, 7.6, 0]); o.b(v, 'w', [1.6, 4, 1.6], [0, -2, 0]); return v; });
  o.b(p, 'W', [4, 3.5, 3.5], [0, 9.75, 0]); o.rosto(p, ['.....', viva ? '.vkv.' : '.kkk.', '.....', '.....'], 4, 3.5, [0, 9.75, 1.76]);
  o.b(p, 'r', [0.8, 2, 2.5], [0, 12.5, -0.3]); // o penacho
  if (viva) o.b(br[0], 'W', [0.6, 0.6, 6], [0, -4, 2.5]); // a espada para a frente, na mão direita (-x, como nos bonecos)
  return balanca([[pe[0], 1], [pe[1], -1], [br[0], 0.3], [br[1], -0.6]]);
};
export const MODELOS = {
  gosma: (o, p) => {
    o.b(p, 'L', [15, 2, 13], [0, 1, 0]);
    o.b(p, 'l', [14, 5, 12], [0, 4.5, 0]); o.rosto(p, ['..............', '...kk....kk...', '...kk....kk...', '......dd......', '..............'], 14, 5, [0, 4.5, 6.01]);
    o.b(p, 'l', [11, 2.5, 9], [0, 8.25, 0]);
    o.b(p, 'l', [6, 1.5, 5], [0, 10.25, 0]);
    o.b(p, 'w', [2, 1, 2], [-3, 9.6, 2.5]); // o brilho
  },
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
  livro: (o, p) => {
    o.b(p, 'w', [6, 7, 2], [0, 4.5, 0]); o.rosto(p, ['......', '......', '.k..k.', '......', '......', '......', '......'], 6, 7, [0, 4.5, 1.01]);
    o.b(p, 'p', [6, 7.4, 0.6], [0, 4.5, -1.3]); // a lombada
    const capas = [-1, 1].map((s) => { const v = o.piv(p, [s * 3, 4.5, -1.3]); o.b(v, 'P', [6, 8, 0.6], [s * 3, 0, 0]); return v; });
    o.b(p, 'y', [1, 2.5, 0.3], [0, 0.25, 1.1]); // a fita
    return { sempre: (t) => { const a = 0.7 + Math.sin(t * 8) * 0.4; capas[0].rotation.y = a; capas[1].rotation.y = -a; } };
  },
  sombra: (o, p) => {
    o.b(p, 'K', [6, 7, 4.5], [0, 6.5, 0]);
    o.b(p, 'K', [5, 3, 4], [0, 11.5, 0]); o.rosto(p, ['.....', '.V.V.', '.v.v.'], 5, 3, [0, 11.5, 2.01]);
    const fiapos = [[-2, 1], [1.8, -1], [0.2, 1.6]].map(([x, z]) => { const v = o.piv(p, [x, 3, z]); o.b(v, 'k', [1.5, 3, 1.5], [0, -1.5, 0]); return v; });
    return { sempre: (t) => fiapos.forEach((v, i) => { v.rotation.z = Math.sin(t * 3 + i * 2) * 0.3; }) };
  },
  aranha: (o, p) => {
    o.b(p, 'A', [6, 4, 5], [0, 4, 1.5]); o.rosto(p, ['........', '.wk..wk.', '.ww..ww.', '...yy...'], 6, 4, [0, 4, 4.01]);
    o.b(p, 'a', [7, 5, 6], [0, 4.5, -4]);
    const pernas = [];
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
      const v = o.piv(p, [s * 3, 4, 3 - i * 1.8]); o.b(v, 'k', [5, 0.8, 0.8], [s * 2.5, 0, 0]); v.rotation.z = -s * 0.93; pernas.push(v);
    }
    return { anda: (f) => pernas.forEach((v, i) => { v.rotation.y = Math.sin(f + i * 1.6) * 0.3; }) };
  },
  armadura: ARMADURA(false), // a de enfeite, antes de acordar
  'armadura-viva': ARMADURA(true),
  goblin: (o, p) => {
    const pe = [-1, 1].map((s) => { const v = o.piv(p, [s * 1.2, 3.5, 0]); o.b(v, 'G', [1.6, 2.5, 1.6], [0, -1.25, 0]); o.b(v, 'B', [2, 1, 2.4], [0, -3, 0.3]); return v; });
    o.b(p, 'b', [5, 3.5, 3], [0, 5.25, 0]); o.b(p, 'r', [5.2, 0.8, 3.2], [0, 4.4, 0]);
    o.b(p, 'g', [5, 4, 4], [0, 9, 0.2]); o.rosto(p, ['........', '.wk..kw.', '........', '..dddd..'], 5, 4, [0, 9, 2.21]);
    for (const s of [-1, 1]) o.b(p, 'G', [2.5, 1, 0.6], [s * 3.5, 9.5, 0], [0, 0, s * 0.3]);
    const br = [-1, 1].map((s) => { const v = o.piv(p, [s * 3, 6.5, 0]); o.b(v, 'g', [1.4, 3.5, 1.4], [0, -1.75, 0]); return v; });
    o.b(br[0], 's', [0.5, 10, 0.5], [0, -2.5, 1]); o.b(br[0], 'm', [1, 1.5, 1], [0, 3.25, 1]); // a lança, na mão direita (-x)
    return balanca([[pe[0], 1], [pe[1], -1], [br[1], -0.6]]);
  },
};

export function criarMonstro3d(nome, cor) {
  if (!MODELOS[nome] || !SPRITES[nome]) return null;
  const corpo = new THREE.Group();
  let parte = null, mats = [], anima = {}, branco = false, rgb = [1, 1, 1], opac = 1;
  const aplicar = () => {
    for (const m of mats) {
      m.map = branco ? null : m.userData.map; m.color.setRGB(...(branco ? [1, 1, 1] : rgb));
      m.transparent = opac < 1; m.opacity = opac; m.needsUpdate = true;
    }
  };
  const montar = (n) => {
    parte?.removeFromParent();
    const o = oficina(paleta(n, cor));
    parte = new THREE.Group(); anima = MODELOS[n](o, parte) || {}; mats = [...o.mats.values()];
    const caixa = new THREE.Box3().setFromObject(parte), alto = caixa.max.y - caixa.min.y;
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
