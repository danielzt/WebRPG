// Os inimigos, Guardiões e pets em "3D detalhado": olhos em relevo, dentes, garras, apetrechos, contorno escuro e um jeito de
// se mexer de cada um. No "3D" continuam os de monstros3d.js (que usa estes quando o menu pede o detalhado).
// Cada modelo monta em `p` (unidades de pixel, pés em y=0, frente em +z, direita em -x) e devolve anda(fase) e sempre(t).
// A cor é uma letra da paleta do desenho 2D (a cor da ala pinta junto) ou um '#hex' fixo.
import * as THREE from '../vendor/three-0.187.0/three.module.min.js';
import { caixa, peca } from './pecas.js';
import { fino } from './bonecos.js';

const BRANCO = '#F7F4EC', PRETO = '#1B1830';

/** As ferramentas dos modelos: b (bloco), d (detalhe sem contorno), luz (brilha), ponta (pirâmide) e piv (junta). */
export function oficinaDetalhada(pal) {
  const cor = (c) => { const v = c[0] === '#' ? c : pal[c]; if (!v) throw new Error(`cor fora da paleta: ${c}`); return v; };
  const o = {
    b: (pai, c, tam, pos, rot) => caixa(pai, cor(c), tam, pos, rot),
    d: (pai, c, tam, pos, rot) => fino(caixa(pai, cor(c), tam, pos, rot)),
    luz: (pai, c, tam, pos, rot) => fino(caixa(pai, cor(c), tam, pos, rot, true)),
    ponta: (pai, c, r, alt, pos, rot, brilha) => peca(pai, new THREE.ConeGeometry(r, alt, 4).rotateY(Math.PI / 4), cor(c), pos, rot, brilha),
    cristal: (pai, c, r, alt, pos, rot) => peca(pai, new THREE.OctahedronGeometry(r).scale(1, alt / r / 2, 1), cor(c), pos, rot, true),
    piv: (pai, pos, rot) => { const g = new THREE.Group(); g.position.set(...pos); if (rot) g.rotation.set(...rot); pai.add(g); return g; },
  };
  return o;
}

// ---------- o que se repete ----------
/** Dois olhos em relevo na frente (z), a `sep` do meio: branco, íris e o brilho. brava: a cor da sobrancelha franzida. */
const olhos = (o, p, { y, z, sep, t = 1.2, iris = PRETO, fundo = BRANCO, brava = null }) => {
  for (const s of [-1, 1]) {
    o.d(p, fundo, [t, t * 1.05, 0.3], [s * sep, y, z]);
    o.d(p, iris, [t * 0.6, t * 0.7, 0.3], [s * (sep - t * 0.1), y - t * 0.08, z + 0.16]);
    o.d(p, '#FFFFFF', [t * 0.22, t * 0.22, 0.2], [s * (sep - t * 0.1) - t * 0.12, y + t * 0.15, z + 0.32]);
    if (brava) o.d(p, brava, [t * 1.45, t * 0.35, 0.5], [s * sep, y + t * 0.75, z + 0.2], [0, 0, s * 0.32]);
  }
};
/** Dois olhos que brilham (golem, armadura, sombra), numa fenda escura. */
const brasas = (o, p, cor, { y, z, sep, t = 1, fenda = PRETO }) => {
  if (fenda) o.d(p, fenda, [sep * 2 + t * 1.8, t * 1.3, 0.3], [0, y, z]);
  for (const s of [-1, 1]) { o.luz(p, cor, [t, t * 0.65, 0.3], [s * sep, y, z + 0.2]); o.luz(p, '#FFFFFF', [t * 0.3, t * 0.3, 0.2], [s * sep, y, z + 0.4]); }
};
/** Boca com dentes: de cima (e de baixo, se pedir). */
const boca = (o, p, { y, z, l, a = 1, cor = PRETO, dentes = 3, embaixo = false }) => {
  o.d(p, cor, [l, a, 0.3], [0, y, z]);
  for (let i = 0; i < dentes; i++) {
    const x = (i - (dentes - 1) / 2) * (l / dentes);
    o.d(p, BRANCO, [l / dentes * 0.55, a * 0.45, 0.2], [x, y + a * 0.28, z + 0.2]);
    if (embaixo && i < dentes - 1) o.d(p, BRANCO, [l / dentes * 0.55, a * 0.4, 0.2], [x + l / dentes / 2, y - a * 0.3, z + 0.2]);
  }
};
const balanca = (pares) => (f) => { for (const [piv, k] of pares) piv.rotation.x = Math.sin(f) * 0.7 * k; };
/** Quatro patas com dedos; devolve o anda. */
const quatro = (o, p, c, { x, y, z, l = 1.2, pe = c, garra = null, k = 1 }) => {
  const patas = [[-x, z], [x, z], [-x, -z], [x, -z]].map(([px, pz]) => {
    const v = o.piv(p, [px, y, pz]);
    o.b(v, c, [l, y * 0.8, l], [0, -y * 0.4, 0]);
    o.b(v, pe, [l * 1.25, y * 0.25, l * 1.45], [0, -y * 0.875, l * 0.2]);
    if (garra) for (const s of [-1, 0, 1]) o.d(v, garra, [l * 0.22, y * 0.12, l * 0.3], [s * l * 0.38, -y * 0.94, l * 0.98]);
    return v;
  });
  return balanca(patas.map((v, i) => [v, (i === 0 || i === 3 ? 1 : -1) * k]));
};
/** Duas asas em juntas; monta(v, s) desenha cada uma. Devolve bate(t, vel, amp). */
const asas = (o, p, [x, y, z], monta) => {
  const a = [-1, 1].map((s) => { const v = o.piv(p, [s * x, y, z]); monta(v, s); return v; });
  return (t, vel, amp, base = 0) => { const k = base + Math.sin(t * vel) * amp; a[0].rotation.z = -k; a[1].rotation.z = k; };
};
const coroa = (o, p, [x, y, z], l, ouro, joia) => {
  o.b(p, ouro, [l, l * 0.22, l], [x, y + l * 0.11, z]);
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 1], [0, -1]]) {
    const alto = dx ? 0.34 : 0.46;
    o.b(p, ouro, [l * 0.18, l * alto, l * 0.18], [x + dx * l * 0.4, y + l * (0.22 + alto / 2), z + dz * l * 0.4]);
  }
  o.cristal(p, joia, l * 0.12, l * 0.28, [x, y + l * 0.12, z + l * 0.53]);
};
const respira = (g, t, vel = 2, amp = 0.025) => { const k = Math.sin(t * vel) * amp; g.scale.set(1 - k * 0.5, 1 + k, 1 - k * 0.5); };
const pulsa = (t, cada, dura) => { const k = t % cada; return k < dura ? Math.sin(k / dura * Math.PI) : 0; };

// ---------- as famílias ----------
const ARMADURA = ({ W = 'W', w = 'w', pluma = 'r', olho = null, espada = null, escudo = false, chifres = false, capa = null, parada = false }) => (o, p) => {
  const pe = [-1, 1].map((s) => {
    const v = o.piv(p, [s * 1.2, 4.4, 0]);
    o.b(v, W, [1.7, 2, 1.7], [0, -1, 0]); o.b(v, w, [2, 0.9, 2], [0, -2.2, 0.1]); o.b(v, W, [1.6, 1.6, 1.6], [0, -3.1, 0]);
    o.b(v, w, [2.1, 0.9, 2.9], [0, -3.95, 0.4]);
    return v;
  });
  o.b(p, w, [4.4, 1.2, 2.8], [0, 4.7, 0]); for (const s of [-1, 0, 1]) o.b(p, W, [1.3, 1.6, 0.4], [s * 1.45, 4, 1.5]); // o saiote
  o.b(p, W, [5.2, 3.4, 3.2], [0, 6.9, 0]); o.b(p, w, [5.4, 0.5, 3.4], [0, 5.4, 0]);
  o.b(p, W, [3.8, 2.2, 0.6], [0, 7.2, 1.7]); o.cristal(p, 'Y', 0.65, 1.8, [0, 7.2, 2.15]);
  for (const x of [-1.5, 1.5]) for (const y of [6.4, 8]) o.d(p, 'Y', [0.3, 0.3, 0.2], [x, y, 2.05]); // os rebites
  const br = [-1, 1].map((s) => {
    const v = o.piv(p, [s * 3.5, 8, 0]);
    o.b(v, W, [2.4, 1.6, 2.8], [s * 0.2, 0.3, 0]); o.b(v, w, [2.6, 0.45, 3], [s * 0.2, -0.45, 0]);
    o.d(v, 'Y', [0.45, 0.45, 0.45], [s * 0.4, 1.25, 0]);
    o.b(v, w, [1.4, 2, 1.4], [0, -1.7, 0]); o.b(v, W, [1.7, 1.5, 1.7], [0, -3.2, 0]); o.b(v, w, [1.4, 1, 1.4], [0, -4.4, 0]);
    return v;
  });
  const cab = o.piv(p, [0, 8.6, 0]);
  o.b(cab, W, [3.8, 3.2, 3.6], [0, 1.8, 0]); o.b(cab, w, [4, 0.5, 3.8], [0, 0.45, 0]); o.b(cab, W, [2.6, 0.7, 2.6], [0, 3.7, 0]);
  o.d(cab, PRETO, [2.8, 0.8, 0.3], [0, 2.2, 1.85]); o.d(cab, PRETO, [0.5, 1.4, 0.3], [0, 1.4, 1.85]); // a viseira
  if (olho) brasas(o, cab, olho, { y: 2.2, z: 1.9, sep: 0.75, t: 0.6, fenda: null });
  for (const x of [-1.1, -0.7, 0.7, 1.1]) o.d(cab, w, [0.2, 0.9, 0.2], [x, 1.1, 1.85]);
  if (chifres) for (const s of [-1, 1]) { o.b(cab, w, [1.2, 0.7, 0.7], [s * 2.4, 2.9, 0]); o.ponta(cab, 'Y', 0.45, 1.6, [s * 3, 3.8, 0]); }
  const penas = o.piv(cab, [0, 4, 0]);
  o.b(penas, pluma, [0.8, 1.8, 1.6], [0, 0.8, 0.1]); o.b(penas, pluma, [0.8, 1.2, 1.4], [0, 1.2, -1.2]); o.b(penas, pluma, [0.7, 1.6, 0.9], [0, 0.3, -2.1], [-0.35, 0, 0]);
  if (capa) { o.b(p, capa, [5, 5.6, 0.5], [0, 5.9, -2], [0.12, 0, 0]); o.b(p, capa, [5.8, 2, 0.5], [0, 2.6, -2.4], [0.12, 0, 0]); }
  if (espada) { // para a frente, na mão direita (-x)
    o.b(br[0], COURO_, [0.55, 0.55, 1.6], [0, -4.4, 0.7]); o.b(br[0], 'Y', [2.6, 0.7, 0.6], [0, -4.4, 1.6]);
    o.b(br[0], espada, [0.5, 1.2, 5.2], [0, -4.4, 4.4]); o.luz(br[0], '#FFFFFF', [0.55, 0.25, 4.8], [0, -4.4, 4.3]);
    o.ponta(br[0], espada, 0.8, 1.4, [0, -4.4, 7.6], [Math.PI / 2, 0, 0]);
  }
  if (escudo) { const e = o.piv(br[1], [0.9, -3, 1.2], [0, -0.25, 0]); o.b(e, w, [3.4, 4.2, 0.6], [0, 0, 0]); o.b(e, W, [2.6, 3.2, 0.3], [0, 0.1, 0.4]); o.cristal(e, pluma, 0.7, 1.9, [0, 0.2, 0.7]); }
  const anda = balanca([[pe[0], 0.9], [pe[1], -0.9], [br[0], 0.25], [br[1], -0.4]]);
  if (parada) return { anda }; // a de enfeite não pode se mexer parada
  return { anda, sempre: (t) => { cab.rotation.y = Math.sin(t * 0.9) * 0.18; penas.rotation.x = Math.sin(t * 3) * 0.12; br[0].rotation.z = -pulsa(t, 5, 1.2) * 0.5; } };
};
const COURO_ = '#4A2E1C';

const GOSMA = (o, p) => {
  const g = o.piv(p, [0, 0, 0]);
  o.b(g, 'd', [16, 1.4, 14], [0, 0.7, 0]); for (const [x, z, l] of [[-8, 3, 2.4], [7.6, -2, 3], [3, 7.4, 2]]) o.b(g, 'L', [l, 1, l], [x, 0.5, z]); // a poça
  o.b(g, 'L', [14.4, 2.6, 12.4], [0, 2.4, 0]);
  o.b(g, 'l', [13.6, 4.6, 11.6], [0, 5.8, 0]);
  o.b(g, 'l', [11.4, 2.4, 9.6], [0, 9.2, 0]);
  o.b(g, 'l', [7.4, 1.6, 6.2], [0, 11, 0]);
  const topo = o.piv(g, [0, 11.8, 0]); o.b(topo, 'l', [3, 1.6, 2.8], [0, 0.6, 0]); o.b(topo, 'l', [1.4, 1.4, 1.4], [0.6, 1.9, 0], [0, 0, -0.4]); // a gotinha
  olhos(o, g, { y: 6.6, z: 5.85, sep: 2.8, t: 2.4, iris: 'k' });
  o.d(g, 'd', [3.6, 1.4, 0.3], [0, 3.9, 6.25]); o.d(g, 'k', [2.6, 0.7, 0.2], [0, 4.1, 6.45]); o.d(g, '#E8707A', [1.2, 0.5, 0.2], [0.2, 3.5, 6.5]); // a língua
  for (const s of [-1, 1]) o.d(g, '#F28CA6', [1.6, 0.8, 0.2], [s * 5, 4.8, 5.9]);
  o.luz(g, 'w', [2.2, 1.4, 0.3], [-3.8, 9.4, 4.85]); o.luz(g, 'w', [0.8, 0.8, 0.3], [-1.8, 9.3, 4.85]);
  for (const [x, y, z] of [[4.6, 8, 4.9], [5.2, 5, 5.9], [-6.9, 5.5, 1]]) o.d(g, 'w', [0.7, 0.7, 0.4], [x, y, z]); // bolhas
  return { g, topo, anda: (f) => { const k = Math.abs(Math.sin(f)); g.position.y = k * 1.6; g.scale.set(1 + (1 - k) * 0.07, 0.93 + k * 0.1, 1 + (1 - k) * 0.07); }, sempre: (t) => { respira(g, t, 3, 0.05); topo.rotation.z = Math.sin(t * 3.4) * 0.3; } };
};

const ARANHA = ({ marca = 'w', presa = BRANCO, olhinhos = 'y' }) => (o, p) => {
  const corpo = o.piv(p, [0, 0, 0]);
  o.b(corpo, 'A', [5.6, 3.8, 4.6], [0, 4.2, 1.5]); o.b(corpo, 'a', [4.4, 0.8, 3.8], [0, 6.4, 1.2]);
  o.b(corpo, 'a', [7.2, 5.4, 6], [0, 4.9, -4.2]); o.b(corpo, 'A', [5.4, 1, 4.6], [0, 7.9, -4.2]); o.b(corpo, 'A', [2.2, 2.2, 1.4], [0, 4.2, -7.6]);
  for (const [x, z, l] of [[0, -2.8, 1.4], [0, -4.4, 2.4], [0, -6, 1.2]]) o.d(corpo, marca, [l, 0.3, 1.3], [x, 8.5, z]);
  olhos(o, corpo, { y: 4.8, z: 3.85, sep: 1.35, t: 1.7, iris: 'k' });
  for (const [x, y] of [[-2.4, 5.5], [-0.5, 6], [0.5, 6], [2.4, 5.5]]) o.luz(corpo, olhinhos, [0.6, 0.6, 0.3], [x, y, 3.9]);
  const presas = [-1, 1].map((s) => { const v = o.piv(corpo, [s * 1, 3, 3.9]); o.b(v, 'a', [1, 1.2, 1], [0, -0.3, 0]); o.ponta(v, presa, 0.4, 1.4, [0, -1.5, 0.2], [Math.PI, 0, 0]); return v; });
  const pernas = [];
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
    const v = o.piv(p, [s * 2.8, 4.2, 2.8 - i * 1.7], [0, s * (i - 1.5) * 0.28, 0]);
    o.b(v, 'a', [3.4, 1, 1], [s * 1.6, 1.1, 0], [0, 0, s * 0.62]);      // coxa para cima
    o.b(v, 'k', [1.1, 1.1, 1.1], [s * 3.1, 2.2, 0]);                    // joelho
    o.b(v, 'k', [0.8, 6.4, 0.8], [s * 4.2, -0.9, 0], [0, 0, s * 0.36]); // canela até o chão
    pernas.push({ v, base: v.rotation.y });
  }
  return {
    corpo, anda: (f) => pernas.forEach(({ v, base }, i) => { v.rotation.y = base + Math.sin(f + i * 1.6) * 0.3; v.rotation.z = Math.max(0, Math.sin(f + i * 1.6)) * (i < 4 ? -0.12 : 0.12); }),
    sempre: (t) => { respira(corpo, t, 2.4); presas[0].rotation.z = -pulsa(t, 3, 0.7) * 0.5; presas[1].rotation.z = pulsa(t, 3, 0.7) * 0.5; },
  };
};

/** Livro vivo: as páginas com a cara, a lombada atrás e as capas batendo como asas, com cantoneiras. */
const LIVRO = ({ l, a, fita, grande = false }) => (o, p) => {
  const g = o.piv(p, [0, 0, 0]), m = a / 2 + 2, e = grande ? 3 : 2.2;
  o.b(g, 'w', [l, a, e], [0, m, 0]);
  for (let i = 1; i < 4; i++) for (const s of [-1, 1]) o.d(g, grande ? 'W' : '#C9B890', [0.2, a - 0.8, 0.15], [s * (l / 2 - i * 0.35), m, e / 2 + 0.05]);
  o.b(g, 'p', [l * 0.5, a + 0.6, 0.8], [0, m, -e / 2 - 0.4]);
  for (const y of [-0.3, 0, 0.3]) o.d(g, 'y', [l * 0.52, 0.35, 0.2], [0, m + y * a, -e / 2 - 0.85]);
  const z = e / 2 + 0.1;
  olhos(o, g, { y: m + a * 0.2, z, sep: l * 0.19, t: l * 0.2, iris: grande ? 'v' : 'k', brava: 'p' });
  boca(o, g, { y: m - a * 0.17, z, l: l * 0.62, a: a * 0.22, cor: PRETO, dentes: 4, embaixo: true });
  const lingua = o.piv(g, [0, m - a * 0.25, z + 0.3]); o.b(lingua, grande ? 'r' : '#E8707A', [l * 0.18, a * 0.28, 0.3], [0, -a * 0.1, 0]);
  const capas = [-1, 1].map((s) => {
    const v = o.piv(g, [s * l / 2, m, -e / 2 - 0.2]);
    o.b(v, 'P', [l * 0.9, a + 1.2, 0.8], [s * l * 0.45, 0, 0]);
    for (const y of [-1, 1]) o.b(v, 'y', [l * 0.2, a * 0.15, 1], [s * l * 0.78, y * (a * 0.47), 0]);
    o.cristal(v, grande ? 'v' : 'y', l * 0.13, a * 0.3, [s * l * 0.45, 0, 0.7]);
    return v;
  });
  o.b(g, fita, [l * 0.14, a * 0.4, 0.3], [l * 0.22, m - a * 0.6, z - 0.2]);
  return { sempre: (t) => { const k = 0.6 + Math.sin(t * 8) * 0.4; capas[0].rotation.y = k; capas[1].rotation.y = -k; g.position.y = Math.sin(t * 2.5) * 0.5; lingua.rotation.x = -Math.max(0, Math.sin(t * 3)) * 0.4; } };
};

/** Inseto: abdômen em gomos, tórax, cabeça com antenas dobradas e seis pernas de duas partes. */
const INSETO = ({ C = 'R', c = 'r', mandibula = 'k', asa = null, ouro = null, largo = 1, casco = false, chifre = null }) => (o, p) => {
  const abd = o.piv(p, [0, 4, -1.5]), L = 5 * largo;
  if (casco) { // o besouro: casco em duas bandas, com brilho
    o.b(abd, C, [L + 1.4, 3.6, 7], [0, 0.4, -2.8]); o.b(abd, C, [L, 1.4, 5.6], [0, 2.8, -2.8]);
    o.d(abd, PRETO, [0.35, 0.3, 5.8], [0, 3.6, -2.8]); for (const s of [-1, 1]) { o.d(abd, c, [1, 0.3, 3], [s * L * 0.28, 3.6, -2.2]); o.d(abd, c, [0.8, 0.3, 0.8], [s * L * 0.33, 3.6, -4.6]); }
  } else {
    o.b(abd, C, [L * 0.7, 3, 2], [0, 0, -0.8]); o.b(abd, c, [L, 4.4, 3.4], [0, 0.3, -3.2]); o.b(abd, C, [L * 0.82, 3.4, 1.8], [0, 0.2, -5.6]); o.ponta(abd, C, L * 0.22, 1.4, [0, 0, -7], [-Math.PI / 2, 0, 0]);
    for (const z of [-2.2, -4]) o.d(abd, C, [L + 0.15, 4.55, 0.4], [0, 0.3, z]);
  }
  o.b(p, C, [3.4 * largo, 3, 3], [0, 3.8, 0.5]);
  const cab = o.piv(p, [0, 4.8, 2.4]);
  o.b(cab, C, [4.2 * largo, 3.6, 3.4], [0, 0.3, 1.4]); o.b(cab, c, [3 * largo, 0.7, 2.4], [0, 2.3, 1.2]);
  olhos(o, cab, { y: 0.8, z: 3.15, sep: 1.15 * largo, t: 1.3, iris: 'k', brava: ouro ? null : PRETO });
  const mand = [-1, 1].map((s) => { const v = o.piv(cab, [s * 1.3 * largo, -0.9, 3]); o.b(v, mandibula, [0.8, 0.8, 1.8], [s * 0.3, 0, 0.7], [0, s * 0.35, 0]); o.ponta(v, mandibula, 0.45, 1.4, [s * 0.1, 0, 2], [Math.PI / 2, 0, s * 0.9]); return v; });
  const antenas = [-1, 1].map((s) => { const v = o.piv(cab, [s * 1.1, 2.4, 2]); o.b(v, 'k', [0.45, 2.4, 0.45], [s * 0.4, 1, 0], [0, 0, -s * 0.35]); o.b(v, 'k', [0.4, 0.4, 2], [s * 0.85, 2.2, 0.9], [0.25, 0, 0]); o.b(v, c, [0.7, 0.7, 0.7], [s * 0.85, 1.95, 2]); return v; });
  if (chifre) { o.b(cab, chifre, [1, 2.4, 1], [0, 3.2, 2.6], [0.45, 0, 0]); o.ponta(cab, chifre, 0.8, 1.8, [0, 4.8, 3.8], [0.9, 0, 0]); }
  if (ouro) coroa(o, cab, [0, 2.6, 0.8], 3.2, ouro, '#E0455A');
  const bate = asa && asas(o, p, [1.4, 5.8, -0.5], (v, s) => { o.b(v, asa, [4.4, 0.3, 3], [s * 2.2, 0.4, -1.2], [0, s * 0.45, 0]); o.b(v, asa, [3.4, 0.3, 2.2], [s * 1.8, 0, -3], [0, s * 0.8, 0]); });
  const pernas = [-1, 1].flatMap((s) => [-0.8, 0.8, 2.2].map((z, i) => {
    const v = o.piv(p, [s * 1.7 * largo, 3.2, z], [0, -s * (i - 1) * 0.5, 0]);
    o.b(v, 'k', [2.4, 0.65, 0.65], [s * 1.1, 0.4, 0], [0, 0, s * 0.35]); o.b(v, 'k', [0.6, 3.8, 0.6], [s * 2.5, -1, 0], [0, 0, s * 0.18]); o.d(v, 'k', [1, 0.4, 0.7], [s * 3, -2.9, 0]);
    return { v, base: v.rotation.y };
  }));
  return {
    anda: (f) => pernas.forEach(({ v, base }, i) => { v.rotation.y = base + Math.sin(f + i * 2.1) * 0.35; }),
    sempre: (t) => { abd.rotation.x = Math.sin(t * 3) * 0.05; antenas.forEach((v, i) => { v.rotation.x = Math.sin(t * 4 + i * 2) * 0.2; }); const m = pulsa(t, 2.5, 0.6) * 0.4; mand[0].rotation.y = -m; mand[1].rotation.y = m; bate?.(t, 9, 0.25, 0.25); },
  };
};

const MORCEGO = ({ cristais = false }) => (o, p) => {
  const g = o.piv(p, [0, 0, 0]);
  o.b(g, 'k', [4.2, 4, 3.6], [0, 4, 0]); o.b(g, 'k', [3, 1.4, 2.8], [0, 1.4, 0]);
  o.d(g, cristais ? 'w' : '#8A74B0', [2.4, 1.6, 0.3], [0, 2.4, 1.85]);
  for (const s of [-1, 1]) { o.ponta(g, 'k', 0.9, 2.6, [s * 1.5, 7.1, 0], [0, 0, -s * 0.3]); o.d(g, cristais ? 'w' : '#F28CA6', [0.5, 1.2, 0.2], [s * 1.45, 6.7, 0.55], [0, 0, -s * 0.3]); }
  olhos(o, g, { y: 4.7, z: 1.85, sep: 1, t: 1.4, iris: PRETO, fundo: cristais ? BRANCO : 'w' });
  o.d(g, PRETO, [1.8, 0.5, 0.2], [0, 3.35, 1.95]); for (const s of [-1, 1]) o.ponta(g, BRANCO, 0.25, 0.8, [s * 0.55, 2.9, 2.05], [Math.PI, 0, 0]);
  for (const s of [-1, 1]) o.d(g, 'k', [0.5, 0.9, 0.5], [s * 0.8, 0.3, 0]);
  const bate = asas(o, g, [1.9, 5, -0.4], (v, s) => {
    o.b(v, 'k', [3.8, 0.7, 0.7], [s * 1.9, 0.5, 0.8], [0, 0, s * 0.25]); o.b(v, 'k', [4, 0.6, 0.6], [s * 5.4, 0.6, 0.8], [0, 0, -s * 0.2]);
    o.b(v, 'W', [3.6, 0.35, 3.4], [s * 1.9, 0.2, -0.8]); o.b(v, 'W', [3, 0.35, 2.6], [s * 5, 0.5, -0.5]); o.b(v, 'W', [1.4, 0.35, 1.4], [s * 7, 0.4, 0]);
    for (const x of [1.2, 3, 5]) o.ponta(v, 'W', 0.6, 1.4, [s * x, 0.2, x < 4 ? -3 : -2.3], [-Math.PI / 2, 0, 0]);
  });
  if (cristais) { for (const [x, y, z, a] of [[0, 6.8, -0.6, 2.4], [-1.6, 5.8, -1.8, 1.8], [1.6, 5.8, -1.8, 1.8], [0, 3.5, -2.2, 2]]) o.cristal(g, x ? 'W' : 'w', 0.55, a, [x, y, z], [-0.3, 0, -x * 0.2]); }
  return { sempre: (t) => { bate(t, 12, 0.55); g.position.y = Math.sin(t * 6) * 0.5; } };
};

/** Corpo de pedra (golem e Cozinheiro): pernas, tronco com fendas e braços pesados com punhos. */
const PEDRA = (o, p) => {
  const pe = [-1, 1].map((s) => { const v = o.piv(p, [s * 2, 4.4, 0]); o.b(v, 'S', [2.4, 2.2, 2.4], [0, -1.1, 0]); o.b(v, 's', [2.8, 1.4, 2.8], [0, -2.6, 0.1]); o.b(v, 'S', [3.2, 1.4, 3.8], [0, -3.7, 0.5]); return v; });
  const tronco = o.piv(p, [0, 0, 0]);
  o.b(tronco, 's', [5.4, 1.8, 3.8], [0, 4.8, 0]);
  o.b(tronco, 'S', [8.4, 4.4, 5.2], [0, 7.6, 0]);
  o.b(tronco, 's', [9, 1.2, 4.2], [0, 9.8, -0.4]);
  for (const [x, y, z, l] of [[-3.4, 10.7, -0.6, 2.2], [3.6, 10.6, -1.2, 1.8], [0, 10.8, -2, 2.6]]) o.b(tronco, 'S', [l, l * 0.7, l], [x, y, z], [0, 0.6, 0.15]); // as pedras dos ombros
  const br = [-1, 1].map((s) => {
    const v = o.piv(p, [s * 5.4, 9, 0]);
    o.b(v, 'S', [3.2, 2.4, 3.4], [s * 0.2, 0.2, 0]); o.b(v, 's', [2, 2.2, 2], [0, -2, 0]); o.b(v, 'S', [3, 2.8, 3], [s * 0.2, -4.4, 0]);
    o.b(v, 's', [3.4, 2, 3.6], [s * 0.2, -6.6, 0.2]); for (const x of [-1, 0, 1]) o.d(v, 'S', [0.9, 1, 0.5], [s * 0.2 + x * 1.1, -6.9, 2.15]);
    return v;
  });
  return { pe, tronco, br, anda: balanca([[pe[0], 0.55], [pe[1], -0.55], [br[0], -0.45], [br[1], 0.45]]) };
};

// ---------- os inimigos ----------
export const INIMIGOS = {
  // Ato 1
  gosma: (o, p) => GOSMA(o, p),
  rato: (o, p) => {
    o.b(p, 'G', [6, 4.2, 7], [0, 3.4, -0.8]); o.b(p, 'G', [5, 3, 3], [0, 3.8, -4.6]); o.d(p, 'g', [3, 0.4, 5], [0, 5.65, -1.2]);
    const cab = o.piv(p, [0, 3.8, 2.8]);
    o.b(cab, 'G', [5, 4.2, 3.8], [0, 0.3, 1.8]); o.b(cab, 'G', [2.8, 2.4, 2], [0, -0.4, 4.4]); o.b(cab, 'p', [1.2, 1, 0.8], [0, 0.2, 5.6]);
    olhos(o, cab, { y: 1.1, z: 3.75, sep: 1.4, t: 1.3, brava: 'g' });
    for (const s of [-1, 1]) { o.b(cab, 'G', [2.4, 2.4, 0.8], [s * 2.2, 3.2, 0.8]); o.d(cab, 'p', [1.4, 1.4, 0.3], [s * 2.2, 3.2, 1.3]); o.d(cab, BRANCO, [0.55, 1, 0.3], [s * 0.35, -1.9, 5.3]); for (const y of [-0.2, -0.9]) o.d(cab, BRANCO, [2.4, 0.15, 0.15], [s * 2.4, y, 4.9], [0, 0, s * y * -0.25]); }
    const rabo = [0, 1, 2].reduce((lista, i) => { const v = o.piv(i ? lista[i - 1] : p, i ? [0, 0, -2.4] : [0, 3, -6]); o.b(v, 'p', [1 - i * 0.2, 1 - i * 0.2, 2.6], [0, 0, -1.2]); lista.push(v); return lista; }, []);
    const anda = quatro(o, p, 'g', { x: 2.2, y: 1.8, z: 2.6, l: 1.2, pe: 'p' });
    return { anda, sempre: (t) => { rabo.forEach((v, i) => { v.rotation.y = Math.sin(t * 3 - i) * 0.35; v.rotation.x = 0.15; }); cab.rotation.x = Math.sin(t * 11) * 0.04; cab.rotation.y = Math.sin(t * 1.3) * 0.25; } };
  },
  morcego: MORCEGO({}),
  golem: (o, p) => {
    const { tronco, br, anda } = PEDRA(o, p);
    const cab = o.piv(p, [0, 10.6, 0.6]);
    o.b(cab, 'S', [4.8, 3.4, 4], [0, 1.4, 0.2]); o.b(cab, 's', [5.4, 1, 4.4], [0, 3.2, 0.1]); o.b(cab, 's', [3.8, 1, 1.4], [0, -0.1, 1.9]);
    brasas(o, cab, 'y', { y: 1.8, z: 2.25, sep: 1.05, t: 1.2, fenda: 'k' }); for (const x of [-0.9, 0, 0.9]) o.d(cab, 'k', [0.45, 0.8, 0.2], [x, 0.4, 2.7]);
    o.cristal(tronco, 'y', 1.3, 3.2, [0, 7.8, 2.9]); // o coração de brasa
    for (const [x, y, a] of [[-2.6, 8.6, 0.7], [2.4, 6.8, -0.5], [-2, 6.2, -0.9]]) o.d(tronco, 'k', [2, 0.25, 0.2], [x, y, 2.65], [0, 0, a]);
    for (const [x, y] of [[3, 9.4], [-3.4, 5.9]]) o.d(tronco, '#5F8A3E', [1.6, 0.7, 0.4], [x, y, 2.7]); // musgo
    return { anda, sempre: (t) => { respira(tronco, t, 1.6, 0.012); cab.rotation.y = Math.sin(t * 0.8) * 0.25; const k = pulsa(t, 6, 1.4); br[0].rotation.z = -k * 0.5; br[1].rotation.z = k * 0.5; } };
  },
  livro: LIVRO({ l: 6, a: 7.4, fita: 'y' }),
  sombra: (o, p) => {
    const g = o.piv(p, [0, 0, 0]);
    o.b(g, 'K', [6.4, 5, 4.6], [0, 6, 0]); o.b(g, 'K', [5, 2, 3.8], [0, 3, 0]);
    o.b(g, 'k', [7, 1.4, 5], [0, 8.8, 0]);
    o.b(g, 'K', [5.6, 4, 4.4], [0, 11.2, 0]); o.b(g, 'k', [6, 1, 4.8], [0, 13.5, -0.2]);
    for (const s of [-1, 1]) { o.b(g, 'k', [0.8, 3.4, 4.8], [s * 3, 11.4, -0.2]); o.ponta(g, 'k', 0.9, 2.6, [s * 2.2, 15, -0.5], [0, 0, -s * 0.5]); }
    o.d(g, 'k', [4.6, 2.8, 0.3], [0, 11.2, 2.3]);
    for (const s of [-1, 1]) { o.luz(g, 'v', [1.3, 1.1, 0.3], [s * 1.15, 11.5, 2.5], [0, 0, s * 0.3]); o.luz(g, 'V', [0.6, 0.45, 0.3], [s * 1.15, 11.4, 2.7]); }
    for (const x of [-1, 0, 1]) o.luz(g, 'v', [0.5, 0.35, 0.2], [x * 0.7, 10.15 - Math.abs(x) * -0.25, 2.5]);
    o.cristal(g, 'v', 0.8, 2.2, [0, 7, 2.6]);
    const maos = [-1, 1].map((s) => { const v = o.piv(g, [s * 4, 8, 0.5]); o.b(v, 'K', [1.8, 3, 1.8], [s * 0.6, -1, 0], [0, 0, s * 0.35]); o.b(v, 'k', [1.8, 1.4, 1.8], [s * 1.3, -3, 0.2]); for (const x of [-0.6, 0, 0.6]) o.ponta(v, 'v', 0.25, 1.2, [s * 1.3 + x, -4.2, 0.6], [Math.PI, 0, 0], true); return v; });
    const fiapos = [[-2, 1], [1.8, -1], [0.2, 1.6], [-1, -1.6], [2.2, 1]].map(([x, z], i) => { const v = o.piv(g, [x, 2.4, z]); o.b(v, i % 2 ? 'K' : 'k', [1.5, 2.4, 1.5], [0, -1, 0]); o.ponta(v, 'k', 0.8, 1.8, [0, -3, 0], [Math.PI, 0, 0]); return v; });
    return { sempre: (t) => { g.position.y = Math.sin(t * 2.2) * 0.6; fiapos.forEach((v, i) => { v.rotation.z = Math.sin(t * 3 + i * 2) * 0.35; }); maos.forEach((v, i) => { v.rotation.x = -0.3 + Math.sin(t * 2.5 + i * 3) * 0.35; }); } };
  },
  aranha: (o, p) => ARANHA({})(o, p),
  armadura: ARMADURA({ parada: true }),
  'armadura-viva': ARMADURA({ olho: 'v', espada: 'W' }),
  goblin: (o, p) => {
    const pe = [-1, 1].map((s) => { const v = o.piv(p, [s * 1.3, 4, 0]); o.b(v, 'G', [1.5, 2, 1.5], [0, -1.2, 0]); o.b(v, 'B', [2, 1.4, 2], [0, -2.8, 0]); o.b(v, 'B', [2.1, 0.8, 3], [0, -3.6, 0.5]); return v; });
    o.b(p, 'b', [5, 3.8, 3], [0, 5.8, 0]); o.b(p, 'B', [5.2, 1.4, 3.2], [0, 4.4, 0]); o.b(p, 'r', [5.3, 0.8, 3.3], [0, 5.2, 0]); o.d(p, '#E8B84A', [1.2, 1.1, 0.3], [0, 5.2, 1.75]);
    o.d(p, 'B', [0.8, 3.8, 0.2], [0, 6.4, 1.6], [0, 0, 0.75]); o.b(p, 'B', [2, 2, 1.2], [1.8, 4, -1.9]); // o saco de tesouros
    const cab = o.piv(p, [0, 7.7, 0]);
    o.b(cab, 'g', [5.4, 4.2, 4.2], [0, 2.1, 0.2]); o.b(cab, 'G', [3.6, 0.8, 3.4], [0, 4.5, 0]);
    olhos(o, cab, { y: 2.6, z: 2.45, sep: 1.35, t: 1.4, fundo: 'w', iris: 'k', brava: 'd' });
    o.b(cab, 'G', [1.1, 1.3, 1.3], [0, 1.6, 2.8]);
    boca(o, cab, { y: 0.6, z: 2.4, l: 3.2, a: 0.9, cor: 'd', dentes: 0 }); for (const s of [-1, 1]) o.ponta(cab, 'w', 0.35, 1, [s * 1.1, 1, 2.65]);
    const orelhas = [-1, 1].map((s) => { const v = o.piv(cab, [s * 2.7, 2.4, 0]); o.b(v, 'g', [2.2, 1.6, 0.6], [s * 1.1, 0.2, 0], [0, 0, s * 0.25]); o.ponta(v, 'g', 0.8, 2, [s * 3, 0.9, 0], [0, 0, -s * 1.25]); o.d(v, 'G', [1.8, 0.6, 0.2], [s * 1.2, 0.2, 0.4], [0, 0, s * 0.25]); return v; });
    o.d(orelhas[1], '#E8B84A', [0.5, 0.8, 0.5], [1.4, -0.8, 0.1]); // o brinco
    const br = [-1, 1].map((s) => { const v = o.piv(p, [s * 3.1, 7.2, 0]); o.b(v, 'b', [1.7, 1.6, 1.7], [0, -0.4, 0]); o.b(v, 'g', [1.3, 2.2, 1.3], [0, -2.2, 0]); o.b(v, 'B', [1.6, 0.8, 1.6], [0, -2.9, 0]); o.b(v, 'g', [1.5, 1.3, 1.5], [0, -3.9, 0.1]); return v; });
    o.b(br[0], 's', [0.6, 11, 0.6], [0, -2, 1.2]); o.b(br[0], 'r', [1, 0.7, 1], [0, 3.2, 1.2]); o.ponta(br[0], 'm', 1, 2.4, [0, 4.7, 1.2]); // a lança
    return { anda: balanca([[pe[0], 1], [pe[1], -1], [br[1], -0.6]]), sempre: (t) => { cab.rotation.z = Math.sin(t * 1.7) * 0.08; cab.rotation.y = Math.sin(t * 0.9) * 0.2; orelhas.forEach((v, i) => { v.rotation.z = (i ? 1 : -1) * pulsa(t + i, 3, 0.4) * 0.35; }); br[0].rotation.x = -pulsa(t, 4.5, 0.9) * 0.45; } };
  },
  // os Guardiões do Ato 1
  'rei-gosmas': (o, p) => {
    const a = GOSMA(o, p), c = o.piv(a.g, [1.4, 11.2, 0], [0, 0, -0.18]);
    a.topo.removeFromParent();
    coroa(o, c, [0, 0, 0], 6.4, 'Y', 'r');
    for (const s of [-1, 1]) { o.d(a.g, 'd', [3, 0.7, 0.4], [s * 2.8, 8.6, 6], [0, 0, s * 0.2]); } // sobrancelhas de rei
    return { anda: a.anda, sempre: (t) => { respira(a.g, t, 2, 0.05); c.position.y = 11.2 + Math.abs(Math.sin(t * 2)) * 0.5; c.rotation.z = -0.18 + Math.sin(t * 2) * 0.07; } };
  },
  'cozinheiro-pedra': (o, p) => {
    const { tronco, br, anda } = PEDRA(o, p);
    o.b(tronco, 'w', [5.4, 6.2, 0.5], [0, 6.6, 2.9]); o.b(tronco, 'W', [3.2, 1.8, 0.3], [0, 4.8, 3.3]); for (const s of [-1, 1]) o.d(tronco, 'W', [0.6, 2.4, 0.4], [s * 2.2, 10.2, 2.4], [-0.5, 0, 0]);
    o.d(tronco, '#C0392B', [1.4, 0.9, 0.2], [-1.2, 7.6, 3.2], [0, 0, 0.5]); o.d(tronco, '#E8943A', [0.9, 0.9, 0.2], [1.4, 6.4, 3.2]); // as manchas de molho
    const cab = o.piv(p, [0, 10.6, 0.4]);
    o.b(cab, 'S', [5.2, 3.8, 4.4], [0, 1.7, 0]);
    brasas(o, cab, 'y', { y: 2.3, z: 2.25, sep: 1.15, t: 1.1, fenda: 'k' });
    boca(o, cab, { y: 0.6, z: 2.25, l: 3, a: 1, cor: 'r', dentes: 3 });
    for (const s of [-1, 1]) { o.b(cab, 'w', [2.4, 0.8, 0.8], [s * 1.2, 1.35, 2.6], [0, 0, -s * 0.3]); o.b(cab, 'w', [0.8, 0.8, 0.8], [s * 2.5, 1.5, 2.6]); } // o bigode
    o.b(cab, 'W', [5.6, 1.2, 4.8], [0, 4.2, 0]); const chapeu = o.piv(cab, [0, 4.8, 0]); o.b(chapeu, 'w', [6.4, 2.6, 5.6], [0, 1.2, 0]); o.b(chapeu, 'w', [4.6, 1.4, 4], [0.5, 3.1, 0]); for (const x of [-1.6, 0, 1.6]) o.d(chapeu, 'W', [0.3, 2.2, 0.2], [x, 1.2, 2.85]);
    o.b(br[0], '#7A5232', [0.8, 4, 0.8], [0, -6.8, 2], [1.2, 0, 0]); o.b(br[0], '#9A6A3E', [2.6, 0.9, 3], [0, -6, 4.4], [-0.3, 0, 0]); // a colher
    o.b(br[1], '#6E7282', [4.4, 0.8, 4.4], [0.3, -7.2, 2.6]); o.b(br[1], '#4A4E5A', [3.4, 0.4, 3.4], [0.3, -6.7, 2.6]); // a frigideira
    return { anda, sempre: (t) => { respira(tronco, t, 1.8, 0.012); cab.rotation.z = Math.sin(t * 1.4) * 0.07; chapeu.rotation.z = Math.sin(t * 2.8) * 0.06; br[0].rotation.x = -0.3 - pulsa(t, 3.5, 1) * 1.1; br[1].rotation.x = -0.35 + Math.sin(t * 2) * 0.1; } };
  },
  grimorio: (o, p) => {
    const a = LIVRO({ l: 12, a: 11.5, fita: 'r', grande: true })(o, p);
    const runas = o.piv(p, [0, 7.75, 0]);
    for (let i = 0; i < 6; i++) { const k = i / 6 * Math.PI * 2; o.cristal(runas, 'v', 0.7, 2, [Math.cos(k) * 12, Math.sin(k * 2) * 2.4, Math.sin(k) * 6]); }
    return { sempre: (t) => { a.sempre(t); runas.rotation.y = t * 0.9; } };
  },
  'rainha-aranha': (o, p) => {
    const a = ARANHA({ marca: 'v', olhinhos: 'Y' })(o, p);
    coroa(o, a.corpo, [0, 6.8, 2], 3.4, 'y', 'r');
    for (const s of [-1, 1]) { o.d(a.corpo, 'r', [1, 0.6, 0.2], [s * 2.2, 3.8, 3.9]); for (const x of [0.35, 0.75, 1.15]) o.d(a.corpo, 'k', [0.2, 0.7, 0.2], [s * (x + 0.6), 6, 3.95], [0, 0, -s * 0.4]); } // bochechas e cílios
    o.d(a.corpo, 'r', [1.4, 0.4, 0.2], [0, 3.4, 3.95]);
    for (const s of [-1, 1]) o.b(a.corpo, 'y', [0.3, 1.8, 3], [s * 3.7, 4.9, -4.2]);
    return a;
  },
  'cavaleiro-onix': ARMADURA({ W: 'K', w: 'w', pluma: 'R', olho: 'v', espada: 's', escudo: true, chifres: true, capa: 'r' }),
  malvar: (o, p) => {
    const pe = [-1, 1].map((s) => { const v = o.piv(p, [s * 1.2, 3.4, 0]); o.b(v, 'P', [1.5, 2.2, 1.5], [0, -1.1, 0]); o.b(v, 'k', [1.9, 1, 2.6], [0, -2.7, 0.4]); o.b(v, 'k', [1, 0.8, 1], [0, -2.4, 2.1]); o.d(v, 'y', [1, 0.5, 0.2], [0, -2.5, 1.75]); return v; });
    const capa = o.piv(p, [0, 9, -2]);
    o.b(capa, 'P', [7.4, 3.6, 0.8], [0, -1.6, 0]); o.b(capa, 'P', [9.2, 2.8, 0.8], [0, -4.6, -0.3]); o.b(capa, 'P', [11, 1.8, 0.8], [0, -6.8, -0.6]); o.b(capa, 'r', [9, 6, 0.3], [0, -4, 0.5]);
    o.b(p, 'p', [6, 4.6, 3.4], [0, 6, 0]); o.b(p, 'p', [6.8, 1.6, 3.8], [0, 3.8, 0]); o.b(p, 'y', [6.9, 0.5, 3.9], [0, 3.1, 0]);
    o.b(p, 'w', [2.2, 2.4, 0.4], [0, 7, 1.8]); for (const y of [7.6, 6.8, 6]) o.d(p, 'w', [2.8 - (8 - y) * 0.5, 0.5, 0.4], [0, y, 2.05]); // os babados
    o.b(p, 'r', [2.6, 1.8, 0.4], [0, 4.6, 1.85]); o.cristal(p, 'g', 0.7, 1.8, [0, 8.2, 2.3]);
    for (const s of [-1, 1]) { o.b(p, 'P', [2.2, 4, 0.8], [s * 2.6, 9.8, -1.8], [0, 0, -s * 0.35]); o.b(p, 'y', [2.6, 0.9, 3], [s * 3.4, 8.2, 0]); for (const x of [-0.8, 0, 0.8]) o.d(p, 'Y', [0.3, 0.8, 0.3], [s * 3.4 + x, 7.5, 1.4]); } // gola alta e ombreiras
    const br = [-1, 1].map((s) => { const v = o.piv(p, [s * 4, 7.8, 0]); o.b(v, 'p', [1.5, 3, 1.5], [s * 0.2, -1.6, 0]); o.b(v, 'w', [1.9, 0.8, 1.9], [s * 0.2, -3.2, 0]); o.b(v, 's', [1.3, 1.3, 1.3], [s * 0.2, -4.1, 0.1]); o.d(v, 'g', [0.5, 0.5, 0.3], [s * 0.2, -4.2, 0.8]); return v; });
    o.b(br[0], 'y', [0.6, 8, 0.6], [-0.2, -3, 1.2]); o.b(br[0], 'Y', [1.6, 0.7, 1.6], [-0.2, 1.2, 1.2]); o.cristal(br[0], 'g', 1.1, 2.8, [-0.2, 3, 1.2]); // o cetro
    const cab = o.piv(p, [0, 8.8, 0]);
    o.b(cab, 's', [4.4, 4.2, 4], [0, 2.4, 0.1]); o.b(cab, 'b', [4.8, 1, 4.4], [0, 4.7, -0.1]); o.b(cab, 'b', [4.8, 3, 0.8], [0, 3.2, -2.1]); o.b(cab, 'b', [1.6, 1.4, 1.2], [0.6, 5, 2], [0, 0, -0.3]); // o topete
    for (const s of [-1, 1]) { o.d(cab, '#FFFFFF', [1.1, 0.8, 0.2], [s * 1, 3, 2.15]); o.d(cab, 'k', [0.55, 0.65, 0.2], [s * 0.95, 2.95, 2.3]); o.d(cab, 's', [1.3, 0.4, 0.3], [s * 1, 3.4, 2.35]); o.d(cab, 'b', [1.4, 0.35, 0.4], [s * 1.1, 3.9 + (s > 0 ? 0.35 : 0), 2.25], [0, 0, s * 0.3]); } // pálpebra de quem se acha
    o.b(cab, 's', [0.9, 1.5, 1.2], [0, 2.2, 2.5]);
    const bigode = [-1, 1].map((s) => { const v = o.piv(cab, [0, 1.35, 2.4]); o.b(v, 'b', [2.4, 0.7, 0.6], [s * 1.3, 0, 0], [0, 0, -s * 0.12]); o.b(v, 'b', [0.7, 1.6, 0.6], [s * 2.8, 0.4, 0], [0, 0, -s * 0.5]); o.b(v, 'b', [0.9, 0.6, 0.6], [s * 3.4, 1.2, 0]); return v; });
    o.d(cab, 'r', [1.5, 0.35, 0.2], [0.2, 0.7, 2.15], [0, 0, 0.18]); o.b(cab, 'b', [1, 1.2, 0.5], [0, 0, 1.9]); // sorrisinho e cavanhaque
    coroa(o, cab, [0, 5.2, -0.2], 3.6, 'y', 'r');
    return { anda: balanca([[pe[0], 1], [pe[1], -1], [br[0], 0.3], [br[1], -0.6]]), sempre: (t) => { const k = pulsa(t, 6, 2.2); br[1].rotation.set(-k * 2.2, 0, -k * 0.35); cab.rotation.z = -k * 0.16 + Math.sin(t * 1.1) * 0.04; cab.rotation.y = Math.sin(t * 0.7) * 0.2; capa.rotation.x = 0.1 + Math.sin(t * 2) * 0.08; bigode[0].rotation.z = Math.sin(t * 5) * 0.06 * k; bigode[1].rotation.z = -Math.sin(t * 5) * 0.06 * k; } }; // alisa o topete
  },
  'espelho-malvar': (o, p) => { // a moldura em pé, com o reflexo vaidoso dentro
    for (const s of [-1, 1]) { o.b(p, 'S', [1, 1.4, 3.4], [s * 3, 0.7, 0]); o.b(p, 's', [1.3, 10.4, 1.4], [s * 4, 6.4, 0]); for (const y of [3, 6.4, 9.8]) o.cristal(p, 'p', 0.55, 1.4, [s * 4, y, 0.9]); }
    o.b(p, 's', [9.4, 1.3, 1.4], [0, 1.6, 0]); o.b(p, 's', [9.4, 1.3, 1.4], [0, 11.4, 0]); o.b(p, 'S', [6.8, 1.2, 1.2], [0, 12.4, 0]);
    coroa(o, p, [0, 13, 0], 3.2, 'y', 'p');
    o.b(p, 'e', [6.8, 8.6, 0.6], [0, 6.5, -0.2]);
    const g = o.piv(p, [0, 0, 0]);
    o.d(g, 'P', [4.6, 2.6, 0.2], [0, 3.6, 0.2]); o.d(g, 'p', [3, 3, 0.2], [0, 5.4, 0.25]); o.d(g, 'p', [2.4, 2.2, 0.2], [0, 7.9, 0.3]); coroa(o, g, [0, 9, 0], 1.8, 'y', 'p');
    for (const s of [-1, 1]) { o.luz(g, '#FFFFFF', [0.55, 0.45, 0.2], [s * 0.55, 8.2, 0.45]); o.d(g, 'k', [1.2, 0.35, 0.2], [s * 0.7, 7.3, 0.5], [0, 0, s * 0.4]); }
    const brilho = o.piv(p, [0, 6.5, 0.6]); o.luz(brilho, '#FFFFFF', [0.35, 5, 0.1], [0, 0, 0], [0, 0, -0.5]); o.luz(brilho, '#FFFFFF', [0.2, 2.6, 0.1], [0.9, -0.4, 0], [0, 0, -0.5]);
    return { sempre: (t) => { brilho.position.x = -2 + (t * 1.2 % 4); g.position.x = Math.sin(t * 1.3) * 0.4; } };
  },
  // Ato 2 · Floresta
  cogumelo: (o, p) => {
    const pe = [-1, 1].map((s) => { const v = o.piv(p, [s * 1.6, 2, 0]); o.b(v, 'w', [1.7, 1.6, 1.7], [0, -0.8, 0]); o.b(v, 'w', [2.1, 0.8, 2.6], [0, -1.6, 0.4]); return v; });
    o.b(p, 'w', [6, 4.8, 5], [0, 4.4, 0]); o.b(p, 'w', [6.8, 1.6, 5.8], [0, 2.8, 0]);
    olhos(o, p, { y: 5, z: 2.65, sep: 1.35, t: 1.5, iris: 'k' });
    o.d(p, 'k', [1.4, 0.45, 0.2], [0, 3.8, 2.65]); for (const s of [-1, 1]) o.d(p, 'p', [1.1, 0.7, 0.2], [s * 2.3, 3.9, 2.65]);
    const br = [-1, 1].map((s) => { const v = o.piv(p, [s * 3.1, 4.4, 0]); o.b(v, 'w', [1.1, 2.2, 1.1], [s * 0.5, -0.8, 0], [0, 0, s * 0.5]); return v; });
    const chapeu = o.piv(p, [0, 6.6, 0]);
    o.d(chapeu, '#C9B890', [9, 0.5, 8], [0, 0.2, 0]); o.b(chapeu, 'R', [11.4, 2.4, 10.4], [0, 1.6, 0]); o.b(chapeu, 'R', [9, 2, 8], [0, 3.6, 0]); o.b(chapeu, 'r', [5.6, 1.2, 5], [0, 5, 0]);
    for (const [x, y, z, l] of [[-3.4, 1.8, 5.25, 1.8], [2.8, 3.7, 4.05, 1.5], [4.4, 1.4, 5.25, 1]]) o.d(chapeu, 'w', [l, l * 0.8, 0.3], [x, y, z]);
    for (const [x, z] of [[-2, 1], [2.2, -1.6], [0.4, 0.4]]) o.d(chapeu, 'w', [1.4, 0.4, 1.4], [x, 5.7, z]);
    for (const s of [-1, 1]) o.d(chapeu, 'w', [0.3, 1.2, 1.6], [s * 5.75, 1.7, s * 1.5]);
    return { anda: balanca([[pe[0], 1], [pe[1], -1], [br[0], -0.6], [br[1], 0.6]]), sempre: (t) => { respira(chapeu, t, 3, 0.05); chapeu.rotation.z = Math.sin(t * 2) * 0.07; } };
  },
  lobinho: (o, p) => {
    o.b(p, 'G', [4.2, 3.8, 6], [0, 4, -0.6]); o.b(p, 'G', [4.6, 4.2, 2.8], [0, 4.4, 1.8]); o.d(p, 'g', [3, 2, 0.3], [0, 3.4, 3.25]);
    for (const [x, z] of [[-1.2, 0], [0.8, -1.6], [-0.4, -2.8]]) o.b(p, 'g', [1.6, 0.8, 1.2], [x, 6.1, z], [0.3, x, 0]); // as folhas no lombo
    const cab = o.piv(p, [0, 5.8, 2.6]);
    o.b(cab, 'G', [4.2, 3.6, 3.4], [0, 0.6, 1.4]); o.b(cab, 'G', [2.2, 1.8, 2.2], [0, -0.3, 3.8]); o.b(cab, 'k', [1, 0.8, 0.6], [0, 0.4, 5]);
    olhos(o, cab, { y: 1.3, z: 3.15, sep: 1.1, t: 1.2, fundo: 'y', iris: 'k', brava: 'g' });
    o.d(cab, 'k', [1.8, 0.4, 0.2], [0, -0.7, 4.95]); for (const s of [-1, 1]) o.ponta(cab, 'w', 0.25, 0.7, [s * 0.6, -1.1, 4.9], [Math.PI, 0, 0]);
    const orelhas = [-1, 1].map((s) => { const v = o.piv(cab, [s * 1.4, 2.2, 0.8]); o.ponta(v, 'g', 1, 2.8, [s * 0.3, 1.2, 0], [0, 0, -s * 0.25]); o.d(v, 'G', [0.3, 1.8, 0.2], [s * 0.3, 1, 0.6], [0, 0, -s * 0.25]); return v; });
    const rabo = o.piv(p, [0, 4.8, -3.6]); o.b(rabo, 'G', [1.6, 1.6, 2.4], [0, 0.4, -0.8], [0.4, 0, 0]); o.b(rabo, 'g', [2.6, 1, 3], [0, 1.6, -2.8], [0.6, 0, 0]); o.ponta(rabo, 'g', 1.1, 2, [0, 2.8, -4.6], [-1, 0, 0]);
    const anda = quatro(o, p, 'G', { x: 1.5, y: 2.6, z: 2.3, l: 1.2, pe: 'g', garra: 'w' });
    return { anda, sempre: (t) => { rabo.rotation.y = Math.sin(t * 7) * 0.4; cab.rotation.z = Math.sin(t * 1.2) * 0.12; orelhas[0].rotation.x = -pulsa(t, 3.3, 0.35) * 0.4; orelhas[1].rotation.x = -pulsa(t + 1.4, 3.3, 0.35) * 0.4; } };
  },
  abelha: (o, p) => {
    const g = o.piv(p, [0, 0, 0]);
    o.b(g, 'Y', [5.4, 5, 3], [0, 4.2, 1.8]); o.b(g, 'k', [5.8, 5.4, 1.2], [0, 4.2, -0.2]); o.b(g, 'Y', [5.4, 5, 1.2], [0, 4.2, -1.4]); o.b(g, 'k', [4.8, 4.4, 1.2], [0, 4, -2.6]); o.b(g, 'Y', [3.4, 3, 1], [0, 3.8, -3.6]);
    o.ponta(g, 'k', 0.8, 2.2, [0, 3.6, -5], [-Math.PI / 2, 0, 0]);
    olhos(o, g, { y: 5, z: 3.45, sep: 1.35, t: 1.7, iris: 'k', brava: 'k' });
    o.d(g, 'k', [1.4, 0.45, 0.2], [0, 3.1, 3.45]); for (const s of [-1, 1]) o.d(g, 'r', [1, 0.7, 0.2], [s * 2.1, 3.5, 3.45]);
    for (const s of [-1, 1]) { o.b(g, 'k', [0.4, 2, 0.4], [s * 1.2, 7.6, 2.6], [0.3, 0, -s * 0.35]); o.b(g, 'k', [0.9, 0.9, 0.9], [s * 1.7, 8.8, 2.9]); o.b(g, 'k', [0.6, 1.4, 0.6], [s * 1.6, 1.2, 0.8], [0.3, 0, 0]); }
    const bate = asas(o, g, [1.8, 6.8, -0.2], (v, s) => { o.b(v, 'w', [3.4, 0.3, 2.8], [s * 2.4, 1, -0.4], [0, s * 0.35, s * 0.3]); o.b(v, 'w', [2, 0.3, 1.8], [s * 1.6, 0.2, -2.2], [0, s * 0.8, 0]); o.d(v, '#FFFFFF', [2, 0.1, 0.3], [s * 2.4, 1.25, -0.2], [0, s * 0.35, s * 0.3]); });
    return { sempre: (t) => { bate(t, 24, 0.55); g.position.y = Math.sin(t * 5) * 0.5; g.rotation.z = Math.sin(t * 2.3) * 0.1; } };
  },
  'carvalho-anciao': (o, p) => {
    const pe = [-1, 1].map((s) => { const v = o.piv(p, [s * 2.4, 5.4, 0]); o.b(v, 'B', [2.8, 3.8, 2.8], [0, -2, 0]); o.b(v, 'b', [3.6, 1.6, 3.8], [0, -4.4, 0.2]); for (const [x, z, a] of [[s * 2.4, 0.4, 0], [0, 3, 0], [s * 1.4, -2.2, 0]]) o.b(v, 'b', [x ? 2 : 1.2, 0.9, z > 1 || z < -1 ? 2.2 : 1.2], [x, -4.9, z], [0, a, 0]); return v; });
    o.b(p, 'B', [7.6, 9.4, 5.6], [0, 9.8, 0]); o.b(p, 'B', [8.8, 2.4, 6.6], [0, 6, 0]);
    for (const [x, y, a] of [[-3.2, 8.4, 4], [3.4, 11, 3], [-2.8, 13, 2], [2.4, 7, 2.4]]) o.b(p, 'b', [0.8, a, 0.5], [x, y, 2.9]); // a casca
    for (const s of [-1, 1]) { o.d(p, 'b', [2.4, 2, 0.3], [s * 1.7, 12, 2.95]); o.luz(p, '#FFE08A', [1.1, 0.9, 0.3], [s * 1.6, 11.9, 3.2]); o.d(p, 'k', [0.5, 0.7, 0.2], [s * 1.5, 11.8, 3.45]); o.b(p, 'w', [3, 1, 1], [s * 1.9, 13.4, 3.1], [0, 0, s * 0.28]); }
    o.b(p, 'b', [1.8, 2.4, 1.8], [0, 10.4, 3.4]);
    const barba = o.piv(p, [0, 9.2, 3]);
    for (const s of [-1, 1]) o.b(barba, 'w', [2.8, 1, 1], [s * 1.5, 0, 0.5], [0, 0, -s * 0.25]);
    o.b(barba, 'w', [5.4, 2.2, 0.8], [0, -1.6, 0.2]); o.b(barba, 'w', [3.8, 2, 0.8], [0, -3.4, 0.2]); o.b(barba, 'w', [1.8, 2, 0.8], [0, -5, 0.2]);
    const br = [-1, 1].map((s) => { const v = o.piv(p, [s * 3.8, 12.4, 0]); o.b(v, 'B', [4.6, 1.8, 1.8], [s * 2, -0.8, 0], [0, 0, -s * 0.45]); o.b(v, 'B', [1.5, 4.4, 1.5], [s * 4.4, -3.6, 0.4], [-0.3, 0, 0]); for (const x of [-1, 0, 1]) o.b(v, 'b', [0.6, 2, 0.6], [s * 4.4 + x * 0.9, -6.4, 1.2 + (x ? 0 : 0.6)], [-0.3, 0, x * 0.35]); o.b(v, 'L', [2.4, 2.2, 2.4], [s * 4.2, 0.4, 0]); o.b(v, 'l', [1.4, 1.2, 1.4], [s * 4.8, 1.8, 0.4]); return v; });
    const copa = o.piv(p, [0, 14.4, 0]);
    o.b(copa, 'L', [15, 5, 12], [0, 2.6, -0.4]); o.b(copa, 'L', [11, 3.4, 10], [0, 6.4, -0.4]); o.b(copa, 'l', [7, 2.4, 6.4], [0.8, 9, -0.2]);
    for (const [x, y, z, l] of [[-8, 2, 2, 4], [7.8, 3.6, 0, 4.4], [-4.6, 6.4, 3.6, 3.6], [5, 5.8, 3.8, 3], [0, 4, 5.8, 3.4], [-6, 4.6, -4, 4]]) o.b(copa, x > 0 || y > 5 ? 'l' : 'L', [l, l * 0.75, l], [x, y, z], [0, 0.5, 0.12]);
    for (const [x, y, z] of [[-5.4, 1, 6], [4.4, 1.6, 6], [8, 0.6, 2.4], [-1, 6.2, 4.8]]) o.b(copa, '#C0392B', [1, 1, 1], [x, y, z]); // maçãzinhas
    o.b(copa, '#8A6A44', [2.4, 1.6, 1.8], [-8.4, 6, 1]); o.b(copa, '#F2C14E', [0.9, 0.6, 0.8], [-8.4, 6.4, 2.2]); // o passarinho no ninho
    return { anda: balanca([[pe[0], 0.45], [pe[1], -0.45]]), sempre: (t) => { copa.rotation.z = Math.sin(t * 0.9) * 0.04; barba.rotation.x = Math.sin(t * 1.4) * 0.06; br[0].rotation.x = Math.sin(t * 1.3) * 0.25; br[1].rotation.x = -Math.sin(t * 1.3) * 0.25; br[1].rotation.z = pulsa(t, 7, 2) * 0.3; } };
  },
  // Ato 2 · Lago Espelhado
  caranguejo: (o, p) => {
    o.b(p, 'R', [8, 2.8, 6], [0, 3.2, 0]); o.b(p, 'R', [6.4, 1.4, 4.8], [0, 5.2, -0.2]); o.b(p, 'r', [6.6, 1, 5], [0, 1.6, 0]);
    for (const [x, z, l] of [[-2, -1, 1.4], [1.8, 0.4, 1], [0.2, -2, 0.8]]) o.d(p, 'r', [l, 0.4, l], [x, 6, z]);
    for (const x of [-3, -1.5, 1.5, 3]) o.ponta(p, 'r', 0.45, 1, [x, 4.6, -3.2], [-1.2, 0, 0]);
    o.d(p, 'k', [3, 0.9, 0.2], [0, 2.8, 3.05]); o.d(p, 'w', [2, 0.35, 0.2], [0, 3.05, 3.2]);
    const hastes = [-1, 1].map((s) => { const v = o.piv(p, [s * 1.7, 4.4, 2.2]); o.b(v, 'R', [0.8, 2.2, 0.8], [0, 1, 0]); o.b(v, 'w', [1.7, 1.7, 1.4], [0, 2.7, 0]); o.d(v, 'k', [0.8, 0.9, 0.3], [-s * 0.15, 2.6, 0.8]); o.d(v, 'r', [1.8, 0.45, 1.5], [0, 3.55, 0], [0, 0, s * 0.3]); return v; });
    const garras = [-1, 1].map((s) => {
      const v = o.piv(p, [s * 4, 3.4, 2]);
      o.b(v, 'R', [2.2, 1.2, 1.2], [s * 1, 0.2, 0.6], [0, -s * 0.5, 0]); o.b(v, 'r', [3, 2.6, 2.4], [s * 2.4, 0.8, 2]);
      o.b(v, 'R', [1, 1, 2.4], [s * 3.4, 0.2, 4], [0, s * 0.15, 0]);
      const dedo = o.piv(v, [s * 1.6, 1.4, 3]); o.b(dedo, 'R', [1.1, 1, 2.6], [0, 0, 1.2], [0, -s * 0.15, 0]); o.ponta(dedo, 'w', 0.5, 1, [0, 0, 2.8], [Math.PI / 2, 0, 0]);
      return { v, dedo };
    });
    const patas = [-1, 1].flatMap((s) => [-2, -0.4, 1.2].map((z) => { const v = o.piv(p, [s * 3.9, 2.8, z]); o.b(v, 'R', [2, 0.8, 0.8], [s * 0.9, 0.2, 0], [0, 0, s * 0.2]); o.b(v, 'r', [0.7, 3, 0.7], [s * 2, -1.2, 0], [0, 0, s * 0.2]); return v; }));
    return { anda: (f) => patas.forEach((v, i) => { v.rotation.y = Math.sin(f + i) * 0.3; v.rotation.z = Math.sin(f + i * 2) * 0.1; }), sempre: (t) => { garras.forEach(({ v, dedo }, i) => { v.rotation.x = Math.sin(t * 2 + i * 2) * 0.2; dedo.rotation.x = -Math.max(0, Math.sin(t * 7 + i * 3)) * 0.6 * pulsa(t + i, 3, 1.4); }); hastes.forEach((v, i) => { v.rotation.z = Math.sin(t * 3 + i * 3) * 0.12; }); } };
  },
  sapo: (o, p) => {
    const g = o.piv(p, [0, 0, 0]);
    o.b(g, 'G', [6.4, 3.6, 5.6], [0, 2.8, 0]); o.b(g, 'G', [5, 1.6, 4], [0, 5, -0.4]); for (const [x, z, l] of [[-1.6, -1.4, 1.4], [1.4, -0.2, 1], [0.4, -2, 0.8]]) o.d(g, 'g', [l, 0.4, l], [x, 5.95, z]);
    const papo = o.piv(g, [0, 1.9, 2.6]); o.b(papo, 'p', [4.4, 1.8, 0.8], [0, 0, 0]);
    for (const s of [-1, 1]) { o.b(g, 'G', [2.4, 2.2, 2.2], [s * 2, 5.4, 1.8]); o.d(g, 'y', [1.7, 1.6, 0.3], [s * 2, 5.5, 3]); o.d(g, 'k', [0.6, 1.1, 0.3], [s * 1.9, 5.45, 3.18]); o.d(g, '#FFFFFF', [0.35, 0.35, 0.2], [s * 2.1, 5.9, 3.35]); o.d(g, 'p', [1, 0.6, 0.2], [s * 2.6, 3.4, 2.85]); }
    o.d(g, 'k', [4.2, 0.45, 0.2], [0, 3.3, 2.85]); for (const s of [-1, 1]) o.d(g, 'k', [0.45, 0.7, 0.2], [s * 2.2, 3.55, 2.85]);
    const frente = [-1, 1].map((s) => { const v = o.piv(g, [s * 2.8, 2.4, 2]); o.b(v, 'g', [1.1, 2, 1.1], [s * 0.3, -1, 0]); o.b(v, 'G', [2, 0.5, 1.8], [s * 0.4, -2.1, 0.7]); return v; });
    const tras = [-1, 1].map((s) => { const v = o.piv(g, [s * 3.2, 2.2, -1.4]); o.b(v, 'g', [1.8, 2.2, 3.4], [s * 0.3, 0.2, 0]); o.b(v, 'G', [2.2, 0.6, 3.2], [s * 0.6, -1.9, 1.4]); return v; });
    return { anda: (f) => { g.position.y = Math.abs(Math.sin(f * 0.6)) * 2; balanca([[tras[0], 0.6], [tras[1], 0.6], [frente[0], -0.5], [frente[1], -0.5]])(f * 0.6); }, sempre: (t) => { const k = pulsa(t, 3.2, 1.2); papo.scale.set(1 + k * 0.2, 1 + k * 0.5, 1 + k * 1.4); respira(g, t, 2, 0.03); } };
  },
  peixe: (o, p) => {
    const g = o.piv(p, [0, 0, 0]);
    o.b(g, 'B', [3.4, 4.4, 5], [0, 4, 0.6]); o.b(g, 'B', [2.6, 3.2, 2.4], [0, 4, -2.8]); o.b(g, 'w', [2.8, 1.4, 4.2], [0, 2.1, 0.8]);
    for (const s of [-1, 1]) { o.d(g, BRANCO, [0.3, 1.6, 1.6], [s * 1.75, 4.8, 2]); o.d(g, 'k', [0.3, 0.9, 0.9], [s * 1.95, 4.7, 2.2]); o.d(g, '#FFFFFF', [0.2, 0.3, 0.3], [s * 2.1, 5, 2.1]); for (const [y, z] of [[4.4, -0.4], [3.4, -1.2], [4.8, -1.8]]) o.d(g, 'b', [0.2, 0.9, 0.9], [s * 1.75, y, z]); }
    olhos(o, g, { y: 4.7, z: 3.2, sep: 0.85, t: 1.2, iris: 'k', brava: 'b' });
    o.d(g, 'k', [2.2, 1, 0.3], [0, 3, 3.15]); for (const x of [-0.7, 0, 0.7]) o.ponta(g, BRANCO, 0.25, 0.6, [x, 3.3, 3.3], [Math.PI, 0, 0]);
    o.b(g, 'w', [0.4, 1.8, 2.8], [0, 6.9, 0.2]); o.b(g, 'w', [0.4, 1.2, 1.4], [0, 7.8, -0.8], [-0.4, 0, 0]);
    const rabo = o.piv(g, [0, 4, -4]); o.b(rabo, 'b', [1.4, 1.6, 1.4], [0, 0, -0.4]); for (const s of [-1, 1]) o.b(rabo, 'b', [0.5, 2.4, 2.2], [0, s * 1.4, -1.8], [s * 0.5, 0, 0]);
    const bate = asas(o, g, [1.7, 4.4, 0.6], (v, s) => { o.b(v, 'w', [3.4, 0.35, 2], [s * 1.7, 0.4, -0.2], [0, s * 0.3, 0]); o.b(v, 'w', [2, 0.35, 1.4], [s * 3.8, 0.6, -1], [0, s * 0.6, 0]); });
    return { sempre: (t) => { bate(t, 14, 0.5); rabo.rotation.y = Math.sin(t * 9) * 0.45; g.position.y = Math.sin(t * 4) * 0.6; g.rotation.y = Math.sin(t * 4.5) * 0.12; } };
  },
  tentaculo: (o, p) => {
    o.b(p, 'c', [4.2, 1, 4.2], [0, 0.5, 0]); for (const [x, z] of [[-2.4, 1.4], [2.2, -1.6], [1.4, 2.4]]) o.cristal(p, 'w', 0.6, 2, [x, 1.4, z], [0, 0, -x * 0.12]);
    const partes = [];
    for (let i = 0; i < 6; i++) {
      const v = o.piv(i ? partes[i - 1] : p, [0, i ? 2.2 : 0.8, 0]), l = 3 - i * 0.38;
      o.b(v, i % 2 ? 'c' : 'C', [l, 2.5, l], [0, 1.2, 0]);
      for (const y of [0.6, 1.8]) { o.d(v, 'w', [l * 0.36, l * 0.36, 0.3], [0, y, l / 2 + 0.1]); o.d(v, 'c', [l * 0.14, l * 0.14, 0.2], [0, y, l / 2 + 0.28]); }
      partes.push(v);
    }
    o.cristal(partes[5], 'w', 0.9, 2.6, [0, 3.4, 0]);
    return { sempre: (t) => partes.forEach((v, i) => { v.rotation.z = Math.sin(t * 2 - i * 0.8) * 0.2; v.rotation.x = Math.sin(t * 1.4 - i * 0.6) * 0.12; }) };
  },
  'kraken-cristal': (o, p) => {
    const cab = o.piv(p, [0, 0, 0]);
    o.b(cab, 'C', [10, 8, 9], [0, 10, 0]); o.b(cab, 'C', [8, 2.4, 7.4], [0, 15, -0.4]); o.b(cab, 'C', [5.4, 1.8, 5], [0, 17, -0.8]); o.b(cab, 'c', [10.4, 1.2, 9.4], [0, 6.2, 0]);
    olhos(o, cab, { y: 10.6, z: 4.65, sep: 2.5, t: 2.4, fundo: 'y', iris: 'k', brava: 'c' });
    boca(o, cab, { y: 7.8, z: 4.65, l: 3.6, a: 1.4, cor: 'k', dentes: 3, embaixo: true });
    for (const s of [-1, 1]) o.d(cab, 'w', [1.4, 0.7, 0.2], [s * 4, 8.6, 4.65]);
    for (const [x, y, z, a, r] of [[0, 19.4, -0.8, 5, 1.1], [-2.8, 17.6, -0.4, 3.6, 0.9], [2.8, 17.8, -1.4, 3.8, 0.9], [-4.6, 14.6, 1, 2.8, 0.7], [4.8, 14.4, -1, 2.6, 0.7]]) o.cristal(cab, 'w', r, a, [x, y, z], [0, 0, -x * 0.1]);
    for (const [x, y] of [[-3, 14.2], [2.4, 13.4], [0, 14.6]]) o.d(cab, 'w', [1.2, 0.6, 0.3], [x, y, 4.2]);
    const bracos = Array.from({ length: 6 }, (_, i) => {
      const a = (i + 0.5) / 6 * Math.PI * 2, base = o.piv(p, [Math.cos(a) * 4, 6.4, Math.sin(a) * 3.8], [0, Math.PI / 2 - a, 0]); // +z do braço aponta para fora
      const meio = o.piv(base, [0, 0, 0]); o.b(meio, i % 2 ? 'c' : 'C', [2.2, 4, 2.2], [0, -1.6, 0.6], [-0.35, 0, 0]);
      const ponta = o.piv(meio, [0, -3.4, 1.4]); o.b(ponta, i % 2 ? 'C' : 'c', [1.7, 2.4, 1.7], [0, -0.9, 0.5], [-0.5, 0, 0]); o.b(ponta, i % 2 ? 'c' : 'C', [1.2, 1.2, 3], [0, -2.3, 2.2]); o.cristal(ponta, 'w', 0.6, 1.6, [0, -2.1, 3.9], [0.7, 0, 0]);
      o.d(meio, 'w', [0.7, 0.7, 0.3], [0, -1.4, 1.8], [-0.35, 0, 0]);
      return { meio, ponta };
    });
    return { sempre: (t) => { cab.position.y = Math.sin(t * 1.5) * 0.5; bracos.forEach(({ meio, ponta }, i) => { meio.rotation.x = Math.sin(t * 2 + i * 1.7) * 0.25; meio.rotation.z = Math.cos(t * 1.6 + i) * 0.15; ponta.rotation.x = Math.sin(t * 2 + i * 1.7 - 1) * 0.4; }); } };
  },
  // Ato 2 · Formigueiro Real
  formiga: INSETO({}),
  'formiga-soldado': (o, p) => {
    const a = INSETO({ mandibula: 'y', largo: 1.25 })(o, p);
    o.b(p, 'y', [4.8, 0.6, 3.4], [0, 5.6, 0.5]); for (const s of [-1, 1]) o.ponta(p, 'y', 0.6, 1.8, [s * 2, 6.6, 0.5], [0, 0, -s * 0.4]); // a ombreira
    return a;
  },
  besouro: INSETO({ C: 'B', c: 'b', largo: 1.5, casco: true, chifre: 'b', mandibula: 'k' }),
  'imperatriz-formigas': (o, p) => {
    const a = INSETO({ mandibula: 'y', asa: 'w', ouro: 'Y', largo: 1.3 })(o, p);
    for (const s of [-1, 1]) { o.d(p, 'Y', [0.5, 0.6, 3.2], [s * 2.4, 5, 0.5]); o.d(p, 'k', [0.2, 0.9, 0.2], [s * 2.4, 6.6, 5.75], [0, 0, -s * 0.5]); } // joias e cílios
    o.cristal(p, '#E0455A', 0.8, 2, [0, 4, 2.3]);
    return a;
  },
  // Ato 2 · Picos Gelados
  cabra: (o, p) => {
    o.b(p, 'W', [4.6, 4.4, 7.6], [0, 5.4, -0.2]); for (const [x, y, z, l] of [[-1.6, 7.6, -1, 2.2], [1.4, 7.8, -2.4, 2], [0, 7.7, 1.4, 2.4], [0, 6, -4.4, 2.4]]) o.b(p, 'W', [l, l * 0.6, l], [x, y, z]); // a lã
    o.b(p, 'w', [1.2, 1.8, 1.2], [0, 7, -4.8], [-0.5, 0, 0]);
    const cab = o.piv(p, [0, 7, 3.2]);
    o.b(cab, 'W', [3.2, 3.6, 3], [0, 1, 1.4]); o.b(cab, 'w', [2.2, 2, 1.8], [0, 0.1, 3.4]);
    olhos(o, cab, { y: 1.8, z: 2.95, sep: 0.95, t: 1.1, iris: 'k', brava: 'w' });
    for (const s of [-1, 1]) { o.d(cab, 'k', [0.4, 0.4, 0.2], [s * 0.45, 0.4, 4.35]); o.b(cab, 'w', [2, 0.8, 1], [s * 2.4, 1.6, 0.8], [0, 0, -s * 0.35]); o.b(cab, 'h', [1.1, 2.2, 1.1], [s * 1.2, 3.6, 0.8], [-0.5, 0, -s * 0.25]); o.b(cab, 'h', [0.9, 0.9, 2.2], [s * 1.6, 4.6, -0.6]); o.ponta(cab, 'h', 0.55, 1.6, [s * 1.9, 3.9, -1.8], [-2.6, 0, 0]); }
    o.d(cab, 'k', [1.2, 0.3, 0.2], [0, -0.45, 4.35]); const barbicha = o.piv(cab, [0, -0.8, 3.4]); o.b(barbicha, 'w', [1, 1.8, 0.7], [0, -0.7, 0]); o.ponta(barbicha, 'w', 0.5, 1, [0, -2.1, 0], [Math.PI, 0, 0]);
    const anda = quatro(o, p, 'w', { x: 1.6, y: 3.4, z: 2.8, l: 1.1, pe: 'h' });
    return { anda, sempre: (t) => { const k = pulsa(t, 5, 1.6); cab.rotation.x = k * 0.5; cab.rotation.y = Math.sin(t * 0.8) * 0.2; barbicha.rotation.x = Math.sin(t * 8) * 0.2; } }; // abaixa a cabeça para dar cabeçada
  },
  'morcego-cristal': MORCEGO({ cristais: true }),
  'urso-gelo': (o, p) => {
    const corpo = o.piv(p, [0, 0, 0]);
    o.b(corpo, 'W', [7.4, 5.8, 8.4], [0, 6, -0.8]); o.b(corpo, 'W', [8, 6.4, 4.4], [0, 6.6, 2]); o.d(corpo, 'w', [4.4, 2.6, 0.3], [0, 4.8, 4.35]); o.b(corpo, 'w', [2, 2, 1.6], [0, 7, -5.4]);
    for (const [x, y, z, a] of [[-2, 10.6, 0, 3], [1.8, 10.4, -1.6, 2.4], [0, 9.6, -3.6, 2]]) o.cristal(corpo, 'b', 0.8, a, [x, y, z], [0, 0, -x * 0.15]); // o gelo nas costas
    const cab = o.piv(p, [0, 8.2, 4.4]);
    o.b(cab, 'W', [5.4, 4.8, 4], [0, 0.6, 1.6]); o.b(cab, 'w', [3, 2.4, 2], [0, -0.5, 4.2]); o.b(cab, 'k', [1.4, 1, 0.8], [0, 0.4, 5.4]);
    olhos(o, cab, { y: 1.7, z: 3.65, sep: 1.45, t: 1.2, iris: 'k', brava: 'b' });
    boca(o, cab, { y: -1.2, z: 5.25, l: 2, a: 0.7, cor: 'k', dentes: 2 });
    for (const s of [-1, 1]) { o.b(cab, 'W', [1.8, 1.8, 1.2], [s * 2.2, 3.4, 0.8]); o.d(cab, 'b', [0.9, 0.9, 0.3], [s * 2.2, 3.4, 1.55]); }
    const anda = quatro(o, p, 'W', { x: 2.7, y: 4, z: 3, l: 2.4, pe: 'w', garra: 'k', k: 0.55 });
    return { anda, sempre: (t) => { respira(corpo, t, 1.5, 0.02); const k = pulsa(t, 7, 1.8); cab.rotation.x = -k * 0.45; cab.rotation.z = Math.sin(t * 14) * 0.06 * k; } }; // ruge
  },
  'dragao-inverno': (o, p) => {
    const corpo = o.piv(p, [0, 0, 0]);
    o.b(corpo, 'B', [7.6, 6, 8], [0, 7, -0.6]); o.b(corpo, 'B', [6.8, 6.6, 3.4], [0, 7.8, 3]);
    for (const [y, z, l] of [[5.4, 4.8, 4.4], [4, 3.6, 5], [3.8, 0.6, 5], [4, -2.4, 4.4]]) o.b(corpo, 'w', [l, 1.2, 1.8], [0, y, z]); // a barriga em placas
    for (const [y, z, a] of [[11.6, 2, 2.6], [10.8, -0.6, 3], [10.6, -3.2, 2.4]]) o.cristal(corpo, 'w', 0.7, a, [0, y, z], [-0.3, 0, 0]);
    const pescoco = o.piv(p, [0, 9.4, 4]);
    o.b(pescoco, 'B', [3.4, 3.6, 3.2], [0, 1, 0.8], [0.5, 0, 0]); o.b(pescoco, 'B', [3, 3.4, 3], [0, 3.4, 2], [0.35, 0, 0]); o.b(pescoco, 'w', [2, 4.4, 0.6], [0, 2, 3], [0.45, 0, 0]);
    const cab = o.piv(pescoco, [0, 5.4, 2.8]);
    o.b(cab, 'B', [5, 3.8, 4.4], [0, 0.4, 0.6]); o.b(cab, 'B', [3.6, 2.2, 3.4], [0, -0.2, 4.2]); o.b(cab, 'b', [5.4, 1, 3], [0, 2.4, 0.4]);
    olhos(o, cab, { y: 1.1, z: 2.85, sep: 1.45, t: 1.3, fundo: '#FFE08A', iris: 'k', brava: 'b' });
    for (const s of [-1, 1]) { o.d(cab, 'k', [0.5, 0.5, 0.3], [s * 0.8, 0.5, 5.95]); o.ponta(cab, 'w', 0.8, 3.4, [s * 1.7, 3.6, -1], [-0.7, 0, -s * 0.35]); o.ponta(cab, 'w', 0.5, 1.8, [s * 2.7, 1.2, -0.8], [-0.4, 0, -s * 1.2]); }
    const queixo = o.piv(cab, [0, -1.2, 2]); o.b(queixo, 'b', [3.2, 1, 3.6], [0, -0.5, 1.8]); for (const x of [-1.2, -0.4, 0.4, 1.2]) o.ponta(queixo, BRANCO, 0.3, 0.8, [x, 0.4, 3.3]);
    const rabo = [0, 1, 2, 3].reduce((l, i) => { const v = o.piv(i ? l[i - 1] : p, i ? [0, -0.5, -3] : [0, 6.4, -4.4]), t = 3.4 - i * 0.6; o.b(v, 'B', [t, t, 3.6], [0, 0, -1.6]); if (i < 3) o.cristal(v, 'w', 0.45, 1.6, [0, t / 2 + 0.5, -1.6]); l.push(v); return l; }, []);
    o.cristal(rabo[3], 'w', 1.4, 4, [0, 0, -4.4], [-Math.PI / 2, 0, 0]);
    const bate = asas(o, p, [3.6, 10, 0.4], (v, s) => {
      o.b(v, 'b', [6, 1, 1], [s * 3, 1.2, 1.4], [0, 0, s * 0.4]); o.b(v, 'b', [6.4, 0.9, 0.9], [s * 8.6, 2.6, 1.4], [0, 0, -s * 0.1]); o.ponta(v, 'w', 0.6, 2, [s * 12.4, 2.4, 1.4], [0, 0, -s * Math.PI / 2]);
      o.b(v, 'w', [5.6, 0.4, 5], [s * 3.2, 1, -1.4], [0, 0, s * 0.35]); o.b(v, 'w', [5, 0.4, 4], [s * 8.4, 2.2, -0.8]);
      for (const [x, z, y] of [[2, -4.6, 0.6], [4.6, -4.4, 1.4], [7.4, -3.4, 2.2], [10, -3, 2.2]]) o.ponta(v, 'w', 1, 2.4, [s * x, y, z], [-Math.PI / 2, 0, 0]);
      for (const x of [4, 8]) o.d(v, 'b', [0.4, 0.5, 4], [s * x, x < 6 ? 1.5 : 2.5, -0.8]);
    });
    const anda = quatro(o, p, 'b', { x: 3.2, y: 4.4, z: 2.8, l: 2.2, pe: 'B', garra: 'w', k: 0.45 });
    return { anda, sempre: (t) => { bate(t, 2.6, 0.32, 0.08); respira(corpo, t, 1.4, 0.02); pescoco.rotation.x = Math.sin(t * 1.2) * 0.08; cab.rotation.y = Math.sin(t * 0.7) * 0.25; const k = pulsa(t, 6, 1.6); queixo.rotation.x = k * 0.6; rabo.forEach((v, i) => { v.rotation.y = Math.sin(t * 1.8 - i * 0.7) * 0.2; v.rotation.x = i ? 0 : -0.15; }); } };
  },
  // Ato 2 · Torre dos Espelhos
  reflexo: (o, p) => {
    const g = o.piv(p, [0, 0, 0]);
    const pe = [-1, 1].map((s) => { const v = o.piv(g, [s * 1.1, 4.2, 0]); o.b(v, 'v', [1.5, 2.6, 1.5], [0, -1.4, 0]); o.b(v, 'v', [1.8, 1.4, 2.4], [0, -3.4, 0.4]); return v; });
    o.b(g, 'V', [4.4, 4.6, 2.6], [0, 6.6, 0]); o.b(g, 'v', [4.6, 0.8, 2.8], [0, 4.6, 0]); o.cristal(g, 'w', 0.9, 2.8, [0, 7, 1.6]);
    for (const [x, y, z, a] of [[-2.8, 9.4, 0, 2.6], [3, 9.2, -0.4, 2], [-1.6, 8.6, -1.6, 2.4]]) o.cristal(g, 'w', 0.55, a, [x, y, z], [0, 0, -x * 0.2]);
    const cab = o.piv(g, [0, 9, 0]);
    o.b(cab, 'V', [3.8, 3.6, 3.2], [0, 1.8, 0]); o.b(cab, 'v', [4.2, 1.2, 3.6], [0, 3.8, -0.2]); for (const s of [-1, 1]) o.b(cab, 'v', [0.6, 2.4, 3], [s * 2, 2.2, -0.4]);
    brasas(o, cab, 'w', { y: 1.9, z: 1.65, sep: 0.85, t: 0.9, fenda: 'v' });
    o.d(cab, 'k', [1.4, 0.35, 0.2], [0, 0.65, 1.65]);
    const br = [-1, 1].map((s) => { const v = o.piv(g, [s * 2.9, 8.4, 0]); o.b(v, 'v', [1.2, 2.6, 1.2], [0, -1.2, 0]); o.b(v, 'V', [1.4, 1.8, 1.4], [0, -3.2, 0]); o.ponta(v, 'w', 0.55, 2.2, [0, -5, 0], [Math.PI, 0, 0], true); return v; });
    const cacos = o.piv(p, [0, 7, 0]); for (let i = 0; i < 4; i++) { const k = i / 4 * Math.PI * 2; o.luz(cacos, 'w', [0.9, 1.6, 0.15], [Math.cos(k) * 5, Math.sin(k * 3) * 2, Math.sin(k) * 3.6], [0, -k, 0.5]); }
    return { anda: balanca([[pe[0], 1], [pe[1], -1], [br[0], -0.5], [br[1], 0.5]]), sempre: (t) => { g.position.x = Math.sin(t * 9) * 0.18 * (0.3 + pulsa(t, 2.4, 0.5) * 2); cacos.rotation.y = t * 1.1; cab.rotation.z = Math.sin(t * 1.5) * 0.1; } }; // treme como um reflexo
  },
  gargula: (o, p) => {
    const g = o.piv(p, [0, 0, 0]);
    o.b(g, 'S', [4.6, 3.8, 3.6], [0, 4, 0]); o.b(g, 's', [3.2, 2.4, 0.5], [0, 3.8, 1.9]); for (const y of [4.4, 3.4]) o.d(g, 'S', [2.6, 0.2, 0.2], [0, y, 2.2]);
    const cab = o.piv(g, [0, 6, 0.6]);
    o.b(cab, 'S', [4.4, 3.4, 3.6], [0, 1.4, 0]); o.b(cab, 's', [4.8, 0.8, 1.2], [0, 2.7, 1.5]); o.b(cab, 's', [1.2, 1, 1], [0, 1.2, 2.1]);
    brasas(o, cab, 'y', { y: 2, z: 1.85, sep: 0.95, t: 0.9, fenda: 'k' });
    boca(o, cab, { y: 0.4, z: 1.85, l: 2.6, a: 0.8, cor: 'k', dentes: 2 }); for (const s of [-1, 1]) o.ponta(cab, BRANCO, 0.3, 0.8, [s * 0.9, 0.55, 2.2]);
    for (const s of [-1, 1]) { o.ponta(cab, 's', 0.7, 2.6, [s * 1.5, 4.1, -0.2], [-0.2, 0, -s * 0.35]); o.ponta(cab, 'S', 0.7, 2, [s * 2.9, 2, -0.2], [0, 0, -s * 1.25]); }
    for (const s of [-1, 1]) { o.b(g, 'S', [1.4, 2.4, 1.4], [s * 2.8, 3.6, 0.8], [-0.4, 0, 0]); o.b(g, 's', [1.7, 1.2, 1.7], [s * 2.8, 2.2, 1.4]); o.b(g, 's', [1.8, 2, 2.4], [s * 1.4, 1.4, 0.2]); for (const x of [-0.5, 0.5]) o.ponta(g, BRANCO, 0.22, 0.8, [s * 1.4 + x, 0.6, 1.6], [Math.PI / 2 + 0.4, 0, 0]); }
    const rabo = o.piv(g, [0, 2.8, -1.8]); o.b(rabo, 's', [1.1, 1.1, 3.4], [0, -0.4, -1.4], [-0.3, 0, 0]); o.b(rabo, 'S', [0.8, 0.8, 2.4], [0, -0.4, -3.8], [0.4, 0, 0]); o.ponta(rabo, 's', 0.9, 1.6, [0, 0.4, -5.4], [-1.1, 0, 0]);
    const bate = asas(o, g, [2.2, 5.8, -1], (v, s) => { o.b(v, 'S', [3.6, 0.8, 0.8], [s * 1.8, 1, 0], [0, 0, s * 0.5]); o.b(v, 'S', [4, 0.7, 0.7], [s * 5, 1.6, 0], [0, 0, -s * 0.25]); o.b(v, 's', [3.4, 3.4, 0.4], [s * 2, -0.6, -0.1], [0, 0, s * 0.45]); o.b(v, 's', [3.2, 2.8, 0.4], [s * 4.8, 0.2, -0.1], [0, 0, -s * 0.1]); for (const [x, y] of [[1.2, -2.8], [3.4, -2], [5.8, -1.6]]) o.ponta(v, 's', 0.8, 1.8, [s * x, y, -0.1], [Math.PI, 0, 0]); o.ponta(v, BRANCO, 0.3, 1, [s * 7, 1.7, 0]); });
    return { sempre: (t) => { bate(t, 9, 0.4); g.position.y = Math.sin(t * 4.5) * 0.5; cab.rotation.y = Math.sin(t * 1.1) * 0.3; rabo.rotation.y = Math.sin(t * 3) * 0.3; } };
  },
  'armadura-espelhada': (o, p) => {
    const a = ARMADURA({ olho: 'v', espada: 'W', escudo: true })(o, p);
    for (const [x, y, z] of [[-1.2, 7.8, 2.1], [1.1, 6.4, 2.1], [0.6, 10.8, 1.95]]) o.luz(p, '#FFFFFF', [0.3, 1.2, 0.15], [x, y, z], [0, 0, -0.5]); // o polimento
    return a;
  },
};
INIMIGOS['malvar-magnifico'] = INIMIGOS.malvar;
INIMIGOS.malvarzinho = INIMIGOS.malvar;

// ---------- os pets: o mesmo padrão, mas só fofura (sem sobrancelha brava) ----------
const bochechas = (o, p, { y, z, sep, cor = '#F28CA6' }) => { for (const s of [-1, 1]) o.d(p, cor, [0.8, 0.55, 0.2], [s * sep, y, z]); };
/** Bichinho de quatro patas: corpo, cabeça grande com olhos e rabo em junta. cara(cab) e cauda(rabo) fazem a diferença. */
const BICHINHO = (o, p, { c, pata, pe, corpo = [3.6, 3.2, 5], alt = 1.8, olho = {}, cara, cauda, vel = 8, amp = 0.35 }) => {
  const tronco = o.piv(p, [0, 0, 0]), [l, a, f] = corpo, meio = alt + a / 2 - 0.2;
  o.b(tronco, c, corpo, [0, meio, -0.4]);
  const cab = o.piv(p, [0, meio + a / 2 - 0.4, f / 2 - 0.8]);
  o.b(cab, c, [4.2, 3.6, 3.4], [0, 1.4, 0.8]);
  olhos(o, cab, { y: 1.9, z: 2.55, sep: 1.05, t: 1.45, ...olho });
  bochechas(o, cab, { y: 0.7, z: 2.55, sep: 1.65 });
  cara(cab, tronco);
  const rabo = o.piv(p, [0, meio + 0.4, -f / 2 - 0.2]);
  cauda(rabo);
  const anda = quatro(o, p, pata, { x: l / 2 - 0.5, y: alt, z: f / 2 - 1, l: 1.1, pe });
  return { anda, tronco, cab, rabo, sempre: (t) => { respira(tronco, t, 3, 0.025); rabo.rotation.y = Math.sin(t * vel) * amp; cab.rotation.z = pulsa(t, 4.5, 1.6) * 0.22; cab.rotation.y = Math.sin(t * 0.9) * 0.18; } };
};

Object.assign(INIMIGOS, {
  pintinho: (o, p) => {
    const g = o.piv(p, [0, 0, 0]);
    o.b(g, 'Y', [4.2, 3.6, 4.4], [0, 3, -0.2]); o.b(g, 'y', [3.4, 0.9, 3.6], [0, 1.3, -0.2]); o.ponta(g, 'Y', 1, 2, [0, 4.2, -3], [-1, 0, 0]);
    const cab = o.piv(g, [0, 4.6, 0.6]);
    o.b(cab, 'Y', [3.8, 3.4, 3.4], [0, 1.4, 0.2]);
    olhos(o, cab, { y: 1.8, z: 1.95, sep: 0.95, t: 1.2, iris: 'k' });
    o.ponta(cab, 'o', 0.8, 1.4, [0, 0.8, 2.5], [Math.PI / 2, 0, 0]); bochechas(o, cab, { y: 0.8, z: 1.95, sep: 1.5, cor: 'o' });
    for (const [x, a] of [[-0.4, 0.5], [0.4, -0.5]]) o.b(cab, 'y', [0.5, 1.4, 0.5], [x, 3.6, 0], [0, 0, a]); // o topetinho
    o.b(cab, '#F7F4EC', [1.6, 1, 1.6], [-0.9, 3.4, -0.8], [0.2, 0, 0.35]); o.d(cab, '#F7F4EC', [0.5, 0.6, 0.4], [-1.5, 4, -0.8]); // um pedaço da casca
    const bate = asas(o, g, [2.2, 4, -0.2], (v, s) => { o.b(v, 'y', [0.9, 2, 2.8], [s * 0.3, -0.6, 0]); o.d(v, 'Y', [0.3, 0.8, 1.8], [s * 0.85, -0.4, 0]); });
    const pes = [-1, 1].map((s) => { const v = o.piv(p, [s * 1.1, 1.2, 0]); o.b(v, 'o', [0.6, 1, 0.6], [0, -0.5, 0]); o.b(v, 'o', [1.4, 0.4, 1.8], [0, -1, 0.5]); return v; });
    return { anda: (f) => { balanca([[pes[0], 1], [pes[1], -1]])(f * 1.4); g.rotation.z = Math.sin(f * 1.4) * 0.12; }, sempre: (t) => { bate(t, 22, pulsa(t, 3, 0.8) * 0.8); cab.rotation.x = pulsa(t, 2.3, 0.4) * 0.45; } }; // bica o chão
  },
  gatinho: (o, p) => BICHINHO(o, p, {
    c: 'C', pata: 'C', pe: 'w', olho: { fundo: '#BFE86A', iris: 'k' }, vel: 2.5, amp: 0.5,
    cara(cab, tronco) {
      o.b(cab, 'w', [2.2, 1.3, 0.8], [0, 0.4, 2.7]); o.d(cab, 'p', [0.7, 0.45, 0.3], [0, 0.9, 3.2]); o.d(cab, 'k', [0.9, 0.25, 0.2], [0, 0.3, 3.15]);
      for (const s of [-1, 1]) { o.ponta(cab, 'C', 0.95, 2, [s * 1.4, 4, 0.6], [0, 0, -s * 0.2]); o.d(cab, 'p', [0.55, 0.9, 0.2], [s * 1.35, 3.7, 1.15]); for (const y of [0.9, 0.3]) o.d(cab, 'w', [1.8, 0.14, 0.14], [s * 2.7, y, 2.6], [0, 0, s * (y - 0.6) * 0.4]); }
      for (const x of [-0.8, 0, 0.8]) o.d(cab, 'c', [0.35, 1, 0.2], [x, 2.8, 2.55]);
      for (const z of [-1.6, 0, 1.2]) o.d(tronco, 'c', [3.7, 0.3, 0.6], [0, 4.9, z]);
      o.b(tronco, '#C0392B', [3.7, 0.55, 0.9], [0, 4.3, 1.8]); o.d(tronco, '#E8B84A', [0.7, 0.7, 0.5], [0, 3.8, 2.35]); // a coleira com guizo
    },
    cauda(r) { o.b(r, 'C', [1, 1, 2], [0, 0.2, -0.8]); o.b(r, 'C', [0.95, 3, 0.95], [0, 1.8, -1.8], [-0.2, 0, 0]); o.b(r, 'w', [1, 1.2, 1], [0, 3.7, -1.8]); },
  }),
  coelho: (o, p) => {
    const orelhas = [];
    const a = BICHINHO(o, p, {
      c: 'W', pata: 'w', pe: 'W', corpo: [4, 3.4, 4.4], alt: 1.4, olho: { iris: 'k' }, vel: 7, amp: 0.25,
      cara(cab) {
        o.b(cab, 'W', [2, 1.2, 0.6], [0, 0.5, 2.6]); o.d(cab, 'p', [0.7, 0.5, 0.3], [0, 1, 3]); for (const x of [-0.28, 0.28]) o.d(cab, '#F7F4EC', [0.45, 0.7, 0.2], [x, -0.1, 2.75]);
        for (const s of [-1, 1]) { const v = o.piv(cab, [s * 1, 3, 0.4], [0, 0, -s * 0.12]); o.b(v, 'W', [1.2, 4.4, 0.8], [0, 2, 0]); o.d(v, 'p', [0.6, 3.2, 0.2], [0, 2, 0.5]); orelhas.push(v); }
      },
      cauda(r) { o.b(r, 'w', [2, 2, 1.6], [0, -0.4, -0.5]); o.b(r, 'W', [1.2, 1.2, 0.8], [0, -0.4, -1.5]); },
    });
    return { anda: (f) => { a.anda(f); a.tronco.position.y = Math.abs(Math.sin(f)) * 0.8; a.cab.position.y = 4.4 + Math.abs(Math.sin(f)) * 0.8; }, sempre: (t) => { a.sempre(t); orelhas[0].rotation.x = -pulsa(t, 3.4, 0.7) * 0.5; orelhas[1].rotation.x = -pulsa(t + 1.7, 4.1, 0.7) * 0.5; } };
  },
  tartaruga: (o, p) => {
    o.b(p, 'b', [7, 1.2, 7.4], [0, 2.4, 0]); o.b(p, 'B', [6.2, 2.4, 6.6], [0, 4, 0]); o.b(p, 'B', [4.4, 1.4, 4.8], [0, 5.8, 0]);
    for (const [x, z] of [[0, 0], [0, -1.8], [0, 1.8], [-1.6, 0], [1.6, 0]]) o.b(p, 'b', [1.3, 0.5, 1.4], [x, 6.6, z]);
    for (const x of [-2, 0, 2]) o.d(p, 'b', [1, 1.4, 0.3], [x, 3.9, 3.45]);
    o.b(p, '#E8705A', [0.9, 0.9, 0.9], [1.4, 7, 0.8]); o.d(p, '#FFE08A', [0.35, 0.35, 0.35], [1.4, 7.6, 0.8]); // a florzinha no casco
    const cab = o.piv(p, [0, 3, 3.4]);
    o.b(cab, 'G', [1.8, 1.6, 1.8], [0, 0, 0.6]); o.b(cab, 'G', [3, 2.8, 2.6], [0, 0.8, 2.2]);
    olhos(o, cab, { y: 1.3, z: 3.55, sep: 0.75, t: 1, iris: 'k' }); o.d(cab, 'g', [1.4, 0.3, 0.2], [0, 0.1, 3.55]); bochechas(o, cab, { y: 0.4, z: 3.55, sep: 1.15 });
    o.b(p, 'G', [1, 0.9, 1.6], [0, 2.2, -4]);
    const anda = quatro(o, p, 'G', { x: 3, y: 2, z: 2.6, l: 1.5, pe: 'g', k: 0.5 });
    return { anda, sempre: (t) => { const k = pulsa(t, 6, 2); cab.position.z = 3.4 - k * 1.8; cab.rotation.y = Math.sin(t * 0.8) * 0.3 * (1 - k); } }; // encolhe a cabeça
  },
  fenix: (o, p) => {
    const g = o.piv(p, [0, 0, 0]);
    o.b(g, 'R', [3.4, 4, 3.6], [0, 4.6, 0]); o.b(g, 'O', [2.4, 2.6, 0.5], [0, 4.2, 1.9]); o.d(g, 'Y', [1.2, 1.4, 0.2], [0, 4, 2.25]);
    const cab = o.piv(g, [0, 6.6, 0.4]);
    o.b(cab, 'R', [3.4, 3, 3], [0, 1.4, 0.2]);
    olhos(o, cab, { y: 1.8, z: 1.75, sep: 0.85, t: 1.15, fundo: 'Y', iris: 'k' });
    o.ponta(cab, 'O', 0.7, 1.6, [0, 0.7, 2.4], [Math.PI / 2 + 0.2, 0, 0]);
    const crista = o.piv(cab, [0, 2.9, 0]); for (const [x, z, a, c] of [[0, 0.4, 2.4, 'Y'], [-0.8, -0.2, 1.8, 'O'], [0.8, -0.2, 1.8, 'O']]) o.ponta(crista, c, 0.55, a, [x, a / 2, z], [0, 0, -x * 0.5], true);
    const cauda = o.piv(g, [0, 3.4, -1.8]); for (const [x, c, l] of [[-1.2, 'O', 5], [0, 'R', 6.4], [1.2, 'O', 5]]) { o.b(cauda, c, [0.9, 0.7, l], [x, -0.6, -l / 2], [-0.35, x * 0.18, 0]); o.cristal(cauda, 'Y', 0.55, 1.6, [x * (1 + l * 0.1), -l * 0.33, -l * 0.98], [Math.PI / 2, 0, 0]); }
    const bate = asas(o, g, [1.7, 5.8, -0.2], (v, s) => { o.b(v, 'R', [3, 0.7, 2.6], [s * 1.5, 0, 0]); o.b(v, 'O', [2.6, 0.6, 2.2], [s * 4, 0.1, -0.3]); o.b(v, 'Y', [1.4, 0.5, 1.4], [s * 5.8, 0.1, -0.5]); for (const x of [1, 2.8, 4.6]) o.ponta(v, x > 3 ? 'Y' : 'O', 0.6, 1.8, [s * x, 0, -2], [-Math.PI / 2, 0, 0]); });
    for (const s of [-1, 1]) { o.b(g, 'O', [0.5, 1.4, 0.5], [s * 0.9, 2, 0.2]); o.b(g, 'O', [1.1, 0.4, 1.4], [s * 0.9, 1.3, 0.6]); }
    return { sempre: (t) => { bate(t, 8, 0.55); g.position.y = Math.sin(t * 4) * 0.5; cauda.rotation.y = Math.sin(t * 2.5) * 0.3; crista.rotation.z = Math.sin(t * 9) * 0.12; } };
  },
  esquilo: (o, p) => {
    let noz;
    const a = BICHINHO(o, p, {
      c: 'O', pata: 'o', pe: 'o', corpo: [3.4, 3.4, 4], olho: { iris: 'k' }, vel: 3, amp: 0.2,
      cara(cab, tronco) {
        o.b(cab, 'w', [2.6, 1.4, 0.8], [0, 0.4, 2.7]); o.d(cab, 'k', [0.7, 0.45, 0.3], [0, 1, 3.2]); for (const x of [-0.28, 0.28]) o.d(cab, '#F7F4EC', [0.45, 0.65, 0.2], [x, -0.2, 3]);
        for (const s of [-1, 1]) { o.b(cab, 'O', [1.1, 1.6, 0.8], [s * 1.5, 3.8, 0.4]); o.ponta(cab, 'o', 0.45, 1.2, [s * 1.5, 5.1, 0.4]); }
        o.d(cab, 'o', [0.9, 0.3, 3.2], [0, 3.3, 0.8]); o.d(tronco, 'w', [2, 2.2, 0.3], [0, 3, 1.75]);
        noz = o.piv(tronco, [0, 3, 2.6]); o.b(noz, '#9A6A3E', [1.6, 1.6, 1.4], [0, 0, 0]); o.b(noz, '#4A2E1C', [1.8, 0.6, 1.6], [0, 0.9, 0]); o.d(noz, '#4A2E1C', [0.35, 0.5, 0.35], [0, 1.4, 0]);
        for (const s of [-1, 1]) o.b(noz, 'o', [0.7, 0.7, 1.4], [s * 1.2, 0, -0.5]);
      },
      cauda(r) { o.b(r, 'o', [1.8, 2, 2], [0, 0, -0.8]); o.b(r, 'O', [3.2, 4, 2.6], [0, 2.6, -2.2], [-0.25, 0, 0]); o.b(r, 'O', [3.4, 2.6, 3], [0, 5.4, -1.8]); o.b(r, 'w', [2.2, 1.6, 2], [0, 6.2, -0.2], [0.5, 0, 0]); for (const y of [1.8, 3.4]) o.d(r, 'o', [3.3, 0.3, 2.7], [0, y, -2.2 + y * 0.05], [-0.25, 0, 0]); },
    });
    return { anda: a.anda, sempre: (t) => { a.sempre(t); a.rabo.rotation.x = Math.sin(t * 3) * 0.1; const k = pulsa(t, 4, 1.8); noz.position.y = 3 + k * 1.1; a.cab.rotation.x = k * (0.2 + Math.sin(t * 22) * 0.07); } }; // rói a noz
  },
  vagalume: (o, p) => {
    const g = o.piv(p, [0, 0, 0]);
    o.b(g, 'k', [2.8, 2.6, 2.4], [0, 4.4, 1.2]);
    olhos(o, g, { y: 4.7, z: 2.45, sep: 0.65, t: 1.05, iris: PRETO }); bochechas(o, g, { y: 3.7, z: 2.45, sep: 1.1 });
    for (const s of [-1, 1]) { o.b(g, 'k', [0.35, 1.8, 0.35], [s * 0.8, 6.4, 1.6], [0.25, 0, -s * 0.4]); o.luz(g, 'y', [0.7, 0.7, 0.7], [s * 1.2, 7.4, 1.8]); o.d(g, 'k', [0.35, 1.2, 0.35], [s * 0.9, 2.8, 0.6]); }
    o.b(g, 'k', [2.2, 2, 1.2], [0, 4, -0.4]);
    const luz = o.piv(g, [0, 3.6, -2.2]); o.luz(luz, 'Y', [2.8, 2.6, 2.6], [0, 0, -0.2]); o.luz(luz, 'y', [1.8, 1.6, 1], [0, -0.2, -1.8]); o.d(luz, 'k', [2.9, 2.7, 0.3], [0, 0, 0.5]);
    const bate = asas(o, g, [0.9, 5.4, 0], (v, s) => { o.b(v, 'w', [2.8, 0.25, 2], [s * 1.8, 0.4, -0.6], [0, s * 0.4, s * 0.25]); o.b(v, 'w', [1.8, 0.25, 1.4], [s * 1.2, 0, -2], [0, s * 0.8, 0]); });
    return { sempre: (t) => { bate(t, 20, 0.6); g.position.y = Math.sin(t * 3) * 0.7; g.position.x = Math.sin(t * 1.7) * 0.4; luz.scale.setScalar(1 + Math.sin(t * 4) * 0.12); } };
  },
  raposa: (o, p) => BICHINHO(o, p, {
    c: 'O', pata: 'o', pe: 'o', corpo: [3.6, 3.2, 5.6], alt: 2.2, olho: { iris: 'k' }, vel: 5, amp: 0.45,
    cara(cab, tronco) {
      o.b(cab, 'w', [4.3, 1.4, 1], [0, 0.4, 2.2]); o.b(cab, 'O', [1.8, 1.2, 2], [0, 0.8, 3.4]); o.b(cab, 'w', [1.8, 0.7, 1.8], [0, 0, 3.3]); o.b(cab, 'k', [0.9, 0.7, 0.6], [0, 1.2, 4.5]);
      for (const s of [-1, 1]) { o.ponta(cab, 'O', 1.1, 2.6, [s * 1.5, 4.3, 0.5], [0, 0, -s * 0.2]); o.d(cab, 'w', [0.55, 1.2, 0.2], [s * 1.45, 3.9, 1.15]); o.ponta(cab, 'o', 0.5, 0.9, [s * 1.85, 5.6, 0.5], [0, 0, -s * 0.2]); }
      o.d(tronco, 'w', [2.4, 2.4, 0.3], [0, 3.4, 2.55]);
    },
    cauda(r) { o.b(r, 'O', [1.8, 1.8, 2.2], [0, 0.2, -0.8], [0.35, 0, 0]); o.b(r, 'O', [2.8, 2.8, 3.4], [0, 1.4, -3], [0.5, 0, 0]); o.b(r, 'w', [2.2, 2.2, 1.8], [0, 2.9, -5.2], [0.65, 0, 0]); o.ponta(r, 'w', 1, 1.6, [0, 3.9, -6.4], [-1, 0, 0]); },
  }),
  coruja: (o, p) => {
    const g = o.piv(p, [0, 0, 0]);
    o.b(g, 'B', [5, 4.6, 3.8], [0, 3.6, 0]); o.b(g, 'c', [3.6, 3.8, 0.5], [0, 3.3, 2]);
    for (const [x, y] of [[-1, 4.4], [0.4, 4.4], [-0.3, 3.2], [1.1, 3.2], [-1, 2], [0.4, 2]]) o.d(g, 'B', [0.7, 0.4, 0.2], [x, y, 2.35]);
    const cab = o.piv(g, [0, 5.8, 0]);
    o.b(cab, 'B', [5.6, 4, 4], [0, 1.8, 0]);
    for (const s of [-1, 1]) { o.b(cab, 'c', [2.6, 2.8, 0.4], [s * 1.35, 1.9, 2.1]); o.d(cab, 'Y', [1.9, 2, 0.3], [s * 1.3, 2, 2.4]); o.d(cab, 'k', [1.1, 1.3, 0.3], [s * 1.2, 1.95, 2.6]); o.d(cab, '#FFFFFF', [0.4, 0.4, 0.2], [s * 1.05, 2.35, 2.8]); o.ponta(cab, 'b', 0.8, 2.2, [s * 2.2, 4.6, 0], [0, 0, -s * 0.45]); }
    o.ponta(cab, 'o', 0.6, 1.4, [0, 0.9, 2.7], [Math.PI * 0.8, 0, 0]);
    const palpebras = o.piv(cab, [0, 2.6, 2.75]); for (const s of [-1, 1]) o.d(palpebras, 'b', [2.1, 1.4, 0.25], [s * 1.3, 0.1, 0]);
    const bate = asas(o, g, [2.5, 5.4, 0], (v, s) => { o.b(v, 'b', [1, 3, 3], [s * 0.4, -1.4, 0]); o.b(v, 'b', [0.8, 1.8, 2.2], [s * 0.4, -3.4, -0.3]); for (const y of [-1, -2.2]) o.d(v, 'B', [0.2, 0.5, 2.4], [s * 0.95, y, 0]); });
    for (const s of [-1, 1]) for (const x of [-0.5, 0.5]) o.b(g, 'o', [0.6, 0.6, 1.6], [s * 1.3 + x, 0.9, 1]);
    o.b(g, 'b', [3, 0.7, 2], [0, 1.8, -2.4], [0.4, 0, 0]);
    return { sempre: (t) => { bate(t, 6, 0.3 + pulsa(t, 5, 1.2) * 0.4, 0.25); cab.rotation.y = Math.sin(t * 0.8) * 0.6; const k = pulsa(t, 3.7, 0.3); palpebras.position.y = 2.6 + (1 - k) * 1.3; palpebras.scale.y = Math.max(0.05, k); g.position.y = Math.sin(t * 3) * 0.4; } }; // pisca e vira a cabeça
  },
  dragao: (o, p) => {
    const g = o.piv(p, [0, 0, 0]);
    o.b(g, 'G', [4.6, 4.2, 4.6], [0, 4, 0]); for (const [y, l] of [[5, 2.8], [3.8, 3.2], [2.6, 2.8]]) o.b(g, 'r', [l, 1, 0.5], [0, y, 2.4]);
    const cab = o.piv(g, [0, 6, 0.8]);
    o.b(cab, 'G', [4.8, 3.8, 3.8], [0, 1.7, 0.4]); o.b(cab, 'G', [3, 1.8, 2], [0, 0.8, 3]);
    olhos(o, cab, { y: 2.4, z: 2.45, sep: 1.2, t: 1.6, iris: 'k' }); bochechas(o, cab, { y: 1.3, z: 2.45, sep: 2 });
    for (const s of [-1, 1]) { o.d(cab, 'g', [0.45, 0.45, 0.3], [s * 0.7, 1.3, 4.1]); o.ponta(cab, 'Y', 0.65, 2, [s * 1.4, 4.4, -0.4], [-0.35, 0, -s * 0.25]); o.b(cab, 'g', [1.4, 1.6, 0.5], [s * 2.9, 2, -0.2], [0, 0, -s * 0.5]); }
    o.d(cab, 'g', [1.8, 0.3, 0.2], [0, 0.25, 4.1]); o.ponta(cab, '#F7F4EC', 0.25, 0.6, [0.6, 0, 4.1], [Math.PI, 0, 0]);
    const fogo = o.piv(cab, [0, 0.4, 4.6]); o.cristal(fogo, 'r', 0.8, 2.4, [0, 0, 1], [Math.PI / 2, 0, 0]); o.cristal(fogo, 'Y', 0.45, 1.4, [0, 0, 0.8], [Math.PI / 2, 0, 0]);
    for (const [y, z] of [[6.4, -1.4], [5, -2.7]]) o.ponta(g, 'Y', 0.55, 1.3, [0, y, z], [-0.6, 0, 0]);
    const rabo = o.piv(g, [0, 2.8, -2.2]); o.b(rabo, 'G', [1.8, 1.8, 2.8], [0, -0.2, -1]); o.b(rabo, 'g', [1.2, 1.2, 2.4], [0, 0.2, -3.2], [0.3, 0, 0]); o.ponta(rabo, 'r', 1, 1.8, [0, 1, -4.9], [-1.2, 0, 0]);
    const bate = asas(o, g, [2.2, 5.6, -1], (v, s) => { o.b(v, 'g', [3.8, 0.7, 0.7], [s * 1.9, 1, 0], [0, 0, s * 0.4]); o.b(v, 'r', [3.4, 0.35, 2.8], [s * 1.9, 0.4, -1.2], [0, 0, s * 0.35]); o.b(v, 'r', [2, 0.35, 2], [s * 4.4, 1.4, -0.8]); for (const [x, y] of [[1.2, 0], [3, 0.7], [4.8, 1.4]]) o.ponta(v, 'r', 0.65, 1.3, [s * x, y, -2.8], [-Math.PI / 2, 0, 0]); });
    const pe = [-1, 1].map((s) => { const v = o.piv(p, [s * 1.5, 2.2, 0.4]); o.b(v, 'g', [1.5, 1.8, 1.7], [0, -0.9, 0]); o.b(v, 'g', [1.8, 0.7, 2.4], [0, -1.85, 0.5]); for (const x of [-0.5, 0.5]) o.d(v, '#F7F4EC', [0.35, 0.35, 0.4], [x, -1.95, 1.85]); return v; });
    return { anda: balanca([[pe[0], 0.8], [pe[1], -0.8]]), sempre: (t) => { bate(t, 9, 0.5); rabo.rotation.y = Math.sin(t * 3) * 0.35; g.position.y = Math.sin(t * 4.5) * 0.3; const k = pulsa(t, 5, 0.9); fogo.scale.setScalar(Math.max(0.01, k * (1 + Math.sin(t * 30) * 0.2))); cab.rotation.x = -k * 0.25; } }; // solta uma baforada
  },
});
