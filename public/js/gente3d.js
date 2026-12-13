// Os moradores em "3D detalhado": como os heróis (bonecos.js), com relevo, contorno, os apetrechos de cada um e um gesto
// próprio. No "3D" continuam os voxels de objetos3d.js e no "2D" o desenho. criarGente3d(nome, cor) devolve um Group com
// a mesma interface do objeto de objetos3d.js (scale, material.color, trocar) e mexer(fase, t); sem modelo, null.
import * as THREE from '../vendor/three-0.187.0/three.module.min.js';
import { SPRITES } from './arte.js';
import { paleta } from './monstros3d.js';
import { rosto, assar, detalhe, fino } from './bonecos.js';
import { CONTORNO, caixa, peca, cilindro, MADEIRA, MADEIRA_CLARA, COURO, ACO, ACO_CLARO, OURO, FERRO, GEMA } from './pecas.js';

const BRANCO = '#F4F4FA', PAPEL = '#EADFC4';
/** Altura (em unidades do modelo) que vale a `altura` do desenho 2D: o topo da cabeça de um adulto. Chapéus passam disso. */
const ADULTO = 1.36;

// ---------- cabelos e chapéus (a cabeça tem o centro na origem e 0,38 de lado) ----------
function cabelo(g, cor, jeito) {
  if (jeito === 'careca') { for (const s of [-1, 1]) caixa(g, cor, [0.06, 0.2, 0.26], [s * 0.2, -0.03, -0.06]); caixa(g, cor, [0.36, 0.2, 0.07], [0, -0.05, -0.19]); return; }
  caixa(g, cor, [0.42, 0.09, 0.4], [0, 0.19, -0.015]);
  caixa(g, cor, [0.4, 0.34, 0.08], [0, 0.03, -0.19]);
  for (const s of [-1, 1]) caixa(g, cor, [0.05, 0.22, 0.3], [s * 0.2, 0.07, -0.05]);
  detalhe(g, cor, [0.22, 0.06, 0.035], [-0.06, 0.145, 0.185]); // a franja de lado
  if (jeito === 'coque') { caixa(g, cor, [0.22, 0.2, 0.16], [0, 0.2, -0.24]); detalhe(g, OURO, [0.3, 0.025, 0.025], [0, 0.22, -0.27], [0, 0, 0.35]); }
  if (jeito === 'longo') { caixa(g, cor, [0.44, 0.42, 0.09], [0, -0.17, -0.2]); for (const s of [-1, 1]) caixa(g, cor, [0.07, 0.36, 0.12], [s * 0.205, -0.15, -0.06]); }
  if (jeito === 'rabo') { caixa(g, cor, [0.14, 0.14, 0.14], [0, 0.07, -0.27]); caixa(g, cor, [0.11, 0.26, 0.1], [0, -0.12, -0.31], [0.25, 0, 0]); }
}
const barba = (g, cor, comprida) => {
  caixa(g, cor, [0.34, 0.11, 0.08], [0, -0.17, 0.17]);
  if (comprida) { caixa(g, cor, [0.26, 0.12, 0.08], [0, -0.27, 0.165]); caixa(g, cor, [0.14, 0.1, 0.07], [0, -0.36, 0.16]); }
  for (const s of [-1, 1]) detalhe(g, cor, [0.12, 0.045, 0.04], [s * 0.065, -0.085, 0.205], [0, 0, -s * 0.3]);
};
const oculos = (g, cor = OURO) => {
  for (const s of [-1, 1]) { for (const y of [0.045, -0.035]) detalhe(g, cor, [0.11, 0.016, 0.016], [s * 0.09, y, 0.205]); for (const x of [0.035, 0.145]) detalhe(g, cor, [0.016, 0.09, 0.016], [s * x, 0.005, 0.205]); }
  detalhe(g, cor, [0.06, 0.016, 0.016], [0, 0.02, 0.205]);
};
const coroa = (g, y, l = 0.34) => {
  caixa(g, OURO, [l, 0.07, l], [0, y, -0.01]);
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 1]]) caixa(g, OURO, [0.055, 0.09, 0.055], [x * (l / 2 - 0.03), y + 0.07, -0.01 + z * (l / 2 - 0.03)]);
  detalhe(g, GEMA, [0.05, 0.05, 0.02], [0, y, l / 2], [0, 0, Math.PI / 4]);
};
const chapeuAba = (g, cor, faixa) => { caixa(g, cor, [0.66, 0.045, 0.64], [0, 0.18, -0.01]); caixa(g, cor, [0.38, 0.17, 0.38], [0, 0.28, -0.015]); caixa(g, faixa, [0.4, 0.05, 0.4], [0, 0.225, -0.015]); };

// ---------- o corpo ----------
const cinto = (g, cor) => { caixa(g, cor, [0.45, 0.06, 0.26], [0, 0.5, 0]); detalhe(g, OURO, [0.08, 0.07, 0.03], [0, 0.5, 0.135]); };
const avental = (g, cor, alca) => {
  caixa(g, cor, [0.27, 0.24, 0.035], [0, 0.66, 0.125]); caixa(g, cor, [0.34, 0.3, 0.035], [0, 0.37, 0.14]);
  for (const s of [-1, 1]) detalhe(g, alca, [0.035, 0.18, 0.02], [s * 0.1, 0.84, 0.122]);
  caixa(g, alca, [0.15, 0.09, 0.02], [0, 0.38, 0.163]);
};
/** Saia, vestido ou manto até o chão, em camadas que se abrem. */
const saia = (g, cor, barra, largura = 1) => {
  caixa(g, cor, [0.44 * largura, 0.16, 0.28 * largura], [0, 0.38, 0]);
  caixa(g, cor, [0.52 * largura, 0.15, 0.34 * largura], [0, 0.24, 0]);
  caixa(g, cor, [0.6 * largura, 0.14, 0.4 * largura], [0, 0.11, 0]);
  caixa(g, barra, [0.62 * largura, 0.045, 0.42 * largura], [0, 0.045, 0]);
};
function pernas(g, calca, bota) {
  for (const s of [-1, 1]) {
    caixa(g, calca, [0.165, 0.28, 0.17], [s * 0.11, 0.29, 0]);
    caixa(g, bota, [0.19, 0.15, 0.2], [s * 0.11, 0.095, 0.005]);
    caixa(g, bota, [0.19, 0.07, 0.09], [s * 0.11, 0.035, 0.13]);
  }
}
/** O braço, com o ombro na origem e a mão em y = -0.43. */
function braco(g, d, lado) {
  caixa(g, d.manga, [0.14, d.mangaCurta ? 0.16 : 0.34, 0.14], [0, d.mangaCurta ? -0.07 : -0.15, 0]);
  if (d.mangaCurta) caixa(g, d.pele, [0.12, 0.2, 0.12], [0, -0.25, 0]);
  if (d.punho) caixa(g, d.punho, [0.155, 0.05, 0.155], [0, d.mangaCurta ? -0.14 : -0.32, 0]);
  caixa(g, d.luva || d.pele, [0.12, 0.11, 0.13], [0, -0.41, 0.005]);
  detalhe(g, d.luva || d.pele, [0.042, 0.065, 0.045], [-lado * 0.065, -0.4, 0.045]);
}

// ---------- o que se segura (na mão, em y = -0.43) ----------
const haste = (g, cor, de, ate, z = 0.07) => caixa(g, cor, [0.045, ate - de, 0.045], [0, (de + ate) / 2, z]);
const frasco = (g, cor) => { caixa(g, cor, [0.13, 0.14, 0.11], [0, -0.38, 0.12]); detalhe(g, BRANCO, [0.035, 0.07, 0.02], [-0.03, -0.37, 0.185]); caixa(g, cor, [0.055, 0.06, 0.055], [0, -0.28, 0.12]); caixa(g, MADEIRA, [0.065, 0.04, 0.065], [0, -0.23, 0.12]); };
const lampiao = (g) => { detalhe(g, FERRO, [0.02, 0.1, 0.02], [0, -0.48, 0.1]); caixa(g, FERRO, [0.17, 0.035, 0.17], [0, -0.54, 0.1]); fino(caixa(g, '#FFE08A', [0.12, 0.13, 0.12], [0, -0.62, 0.1], null, true)); caixa(g, FERRO, [0.16, 0.03, 0.16], [0, -0.7, 0.1]); for (const x of [-0.065, 0.065]) for (const z of [0.035, 0.165]) detalhe(g, FERRO, [0.018, 0.14, 0.018], [x, -0.62, z]); };

// ---------- cada morador ----------
// cores (P é a paleta do desenho 2D), o que vai no corpo, na cabeça e nas mãos (D direita, E esquerda), e o gesto.
// gesto(b, t): b = { bracoD, bracoE, cabeca, tronco }; t em segundos. Braço: rotation.x negativo vai para a frente.
const ciclo = (t, dura, ativa) => { const k = t % dura; return k < ativa ? Math.sin(k / ativa * Math.PI) : 0; }; // sobe e desce de vez em quando
const acenar = (b, t, cada = 7) => { const k = ciclo(t, cada, 1.8); b.bracoD.rotation.z = -k * 2.4; b.bracoD.rotation.x = k * Math.sin(t * 11) * 0.35; };

const GENTE = {
  ferreira: (P) => ({
    pele: P.s, cabelo: P.h, manga: P.c, mangaCurta: true, luva: COURO, bota: P.b,
    corpo(g) { caixa(g, P.c, [0.44, 0.48, 0.24], [0, 0.67, 0]); pernas(g, P.C, P.b); avental(g, P.a, COURO); cinto(g, COURO); for (const x of [-0.13, 0.14]) caixa(g, ACO, [0.035, 0.14, 0.035], [x, 0.43, 0.16]); },
    cabeca(g) { cabelo(g, P.h, 'rabo'); caixa(g, '#C0392B', [0.43, 0.06, 0.41], [0, 0.145, -0.015]); caixa(g, FERRO, [0.28, 0.07, 0.04], [0, 0.205, 0.2]); for (const s of [-1, 1]) detalhe(g, '#8FE8FF', [0.08, 0.045, 0.02], [s * 0.065, 0.205, 0.228]); },
    D(g) { haste(g, MADEIRA, -0.52, -0.24, 0.09); caixa(g, FERRO, [0.13, 0.12, 0.24], [0, -0.21, 0.09]); detalhe(g, ACO_CLARO, [0.135, 0.125, 0.04], [0, -0.21, 0.215]); },
    gesto(b, t) { const k = t % 4.5; b.bracoD.rotation.x = k < 2.4 ? -0.5 - Math.max(0, Math.sin(k / 0.8 * Math.PI * 2)) * 1.3 : -0.2; b.cabeca.rotation.x = k < 2.4 ? 0.18 : 0; },
  }),
  mercador: (P) => ({
    pele: P.s, cabelo: P.h, manga: P.c, punho: P.a, bota: P.b,
    corpo(g) { caixa(g, P.c, [0.46, 0.48, 0.26], [0, 0.67, 0]); caixa(g, P.a, [0.2, 0.4, 0.04], [0, 0.67, 0.135]); for (const y of [0.78, 0.68, 0.58]) detalhe(g, OURO, [0.03, 0.03, 0.02], [0, y, 0.165]); pernas(g, P.C, P.b); cinto(g, COURO); caixa(g, MADEIRA_CLARA, [0.13, 0.13, 0.09], [0.18, 0.43, 0.15]); detalhe(g, OURO, [0.05, 0.05, 0.02], [0.18, 0.44, 0.2]);
      caixa(g, MADEIRA, [0.42, 0.46, 0.2], [0, 0.7, -0.23]); caixa(g, '#2F7A55', [0.5, 0.13, 0.16], [0, 0.99, -0.22]); for (const x of [-0.12, 0.12]) { detalhe(g, COURO, [0.04, 0.47, 0.21], [x, 0.7, -0.232]); caixa(g, ACO, [0.07, 0.09, 0.07], [x * 2, 0.55, -0.31]); } },
    cabeca(g) { cabelo(g, P.h, 'curto'); chapeuAba(g, '#7A5232', P.c); detalhe(g, '#58E07A', [0.025, 0.18, 0.07], [0.2, 0.33, -0.02], [-0.4, 0, -0.3]); for (const s of [-1, 1]) detalhe(g, P.h, [0.13, 0.04, 0.035], [s * 0.07, -0.085, 0.2], [0, 0, -s * 0.2]); },
    D(g) { frasco(g, '#E0455A'); },
    gesto(b, t) { const k = ciclo(t, 5.5, 2.4); b.bracoD.rotation.x = -0.25 - k * 1.5; b.cabeca.rotation.z = k * 0.12; },
  }),
  curandeira: (P) => ({
    pele: P.s, cabelo: P.h, manga: P.c, punho: P.a,
    corpo(g) { caixa(g, P.c, [0.4, 0.48, 0.23], [0, 0.67, 0]); saia(g, P.c, P.a); avental(g, BRANCO, P.a); cinto(g, P.a); for (const [l, a] of [[0.12, 0.035], [0.035, 0.12]]) detalhe(g, '#58C06A', [l, a, 0.02], [0, 0.68, 0.152]); caixa(g, MADEIRA_CLARA, [0.11, 0.13, 0.09], [0.22, 0.43, 0.1]); },
    cabeca(g) { cabelo(g, P.h, 'coque'); caixa(g, BRANCO, [0.44, 0.07, 0.42], [0, 0.2, -0.015]); detalhe(g, '#58C06A', [0.07, 0.07, 0.02], [0, 0.2, 0.2], [0, 0, Math.PI / 4]); },
    D(g) { haste(g, MADEIRA, -0.82, 0.14); caixa(g, '#58C06A', [0.12, 0.12, 0.12], [0, 0.2, 0.07], [0.6, 0.6, 0]); for (const s of [-1, 1]) caixa(g, '#8BE08A', [0.12, 0.035, 0.06], [s * 0.1, 0.13, 0.07], [0, 0, s * 0.6]); },
    E(g) { caixa(g, MADEIRA_CLARA, [0.18, 0.08, 0.18], [0, -0.43, 0.14]); detalhe(g, '#58C06A', [0.14, 0.04, 0.14], [0, -0.385, 0.14]); },
    gesto(b, t) { b.bracoE.rotation.x = -0.9 - ciclo(t, 6, 2) * 0.5; b.bracoD.rotation.x = -0.12; },
  }),
  capitao: (P) => ({
    pele: P.s, cabelo: P.h, manga: P.c, punho: P.a, luva: COURO, bota: P.b,
    corpo(g) { caixa(g, P.c, [0.46, 0.48, 0.25], [0, 0.67, 0]); caixa(g, P.a, [0.38, 0.26, 0.06], [0, 0.75, 0.13]); detalhe(g, ACO_CLARO, [0.025, 0.25, 0.02], [0, 0.75, 0.17]); detalhe(g, OURO, [0.08, 0.08, 0.025], [0, 0.77, 0.18], [0, 0, Math.PI / 4]); pernas(g, P.C, P.b); cinto(g, COURO);
      caixa(g, '#8E2A22', [0.44, 0.68, 0.04], [0, 0.55, -0.16], [0.08, 0, 0]); for (const s of [-1, 1]) caixa(g, P.a, [0.18, 0.09, 0.24], [s * 0.27, 0.9, 0]);
      caixa(g, COURO, [0.06, 0.4, 0.07], [0.26, 0.3, 0.02], [0.35, 0, 0]); caixa(g, OURO, [0.13, 0.035, 0.07], [0.26, 0.5, 0.09], [0.35, 0, 0]); caixa(g, MADEIRA, [0.04, 0.1, 0.04], [0.26, 0.57, 0.115], [0.35, 0, 0]); },
    cabeca(g) { cabelo(g, P.h, 'curto'); barba(g, P.h); detalhe(g, '#9A5040', [0.025, 0.16, 0.015], [0.13, 0.02, 0.2], [0, 0, 0.5]); caixa(g, '#8E2A22', [0.46, 0.09, 0.44], [0, 0.22, -0.015]); caixa(g, '#8E2A22', [0.3, 0.07, 0.3], [0.05, 0.29, -0.02]); detalhe(g, OURO, [0.07, 0.07, 0.02], [-0.1, 0.22, 0.21]); caixa(g, '#F2F2F2', [0.04, 0.2, 0.07], [-0.2, 0.33, -0.02], [-0.5, 0, 0.3]); },
    gesto(b, t) { b.bracoE.rotation.set(-0.35, 0, 0.12); const k = ciclo(t, 8, 1.6); b.bracoD.rotation.x = -k * 2.3; b.bracoD.rotation.z = k * 0.55; },
  }),
  organizador: (P) => ({
    pele: P.s, cabelo: P.b, manga: P.c, punho: P.y, bota: P.b,
    corpo(g) { caixa(g, P.c, [0.46, 0.48, 0.25], [0, 0.67, 0]); caixa(g, P.a, [0.16, 0.42, 0.05], [0, 0.68, 0.13]); for (const s of [-1, 1]) { detalhe(g, OURO, [0.04, 0.04, 0.02], [s * 0.04, 0.75, 0.165]); caixa(g, P.c, [0.12, 0.4, 0.05], [s * 0.14, 0.36, -0.14], [0.12, 0, 0]); } pernas(g, P.C, P.b); cinto(g, OURO); },
    cabeca(g) { cabelo(g, P.b, 'curto'); for (const s of [-1, 1]) caixa(g, P.b, [0.14, 0.05, 0.05], [s * 0.09, -0.07, 0.2], [0, 0, s * 0.35]); caixa(g, P.h, [0.54, 0.05, 0.5], [0, 0.22, 0]); caixa(g, P.h, [0.32, 0.3, 0.3], [0, 0.39, -0.01]); caixa(g, P.y, [0.34, 0.07, 0.32], [0, 0.3, -0.01]); },
    D(g) { caixa(g, OURO, [0.06, 0.06, 0.26], [0, -0.36, 0.12]); caixa(g, OURO, [0.16, 0.16, 0.07], [0, -0.36, 0.28]); detalhe(g, MADEIRA, [0.09, 0.09, 0.02], [0, -0.36, 0.33]); }, // a trombeta
    gesto(b, t) { const k = ciclo(t, 6, 2); b.bracoD.rotation.x = -k * 1.9; b.bracoE.rotation.z = 0.15 + k * 0.5; b.bracoE.rotation.x = -k * 0.6; },
  }),
  dora: (P) => ({
    pele: P.s, cabelo: P.h, manga: P.c, punho: P.a,
    corpo(g) { caixa(g, P.c, [0.42, 0.46, 0.24], [0, 0.66, 0]); saia(g, P.C, P.a); caixa(g, P.a, [0.52, 0.18, 0.3], [0, 0.84, -0.005]); for (const s of [-1, 1]) caixa(g, P.a, [0.14, 0.24, 0.04], [s * 0.09, 0.7, 0.14], [0, 0, s * 0.25]); detalhe(g, GEMA, [0.06, 0.06, 0.03], [0, 0.79, 0.165], [0, 0, Math.PI / 4]); },
    cabeca(g) { cabelo(g, P.h, 'coque'); oculos(g); },
    D(g) { haste(g, MADEIRA, -0.83, -0.36); caixa(g, MADEIRA, [0.05, 0.05, 0.16], [0, -0.35, 0.02]); },
    gesto(b, t) { b.tronco.rotation.x = 0.07; b.cabeca.position.z = 0.04; b.bracoD.rotation.x = -0.1; b.cabeca.rotation.x = Math.max(0, Math.sin(t * 1.3)) * ciclo(t, 6, 3) * 0.25; },
  }),
  pipo: (P) => ({
    pele: P.s, cabelo: P.h, manga: P.c, mangaCurta: true, bota: P.b, cabecaGrande: 1.18,
    corpo(g) { caixa(g, P.c, [0.4, 0.46, 0.23], [0, 0.66, 0]); pernas(g, P.C, P.b); for (const s of [-1, 1]) { detalhe(g, P.C, [0.06, 0.5, 0.02], [s * 0.12, 0.68, 0.12]); detalhe(g, OURO, [0.04, 0.04, 0.02], [s * 0.12, 0.5, 0.135]); } cinto(g, P.C); },
    cabeca(g) { cabelo(g, P.h, 'curto'); caixa(g, P.h, [0.1, 0.13, 0.1], [0.06, 0.27, 0], [0, 0, -0.5]); for (const s of [-1, 1]) for (const x of [0.1, 0.15]) detalhe(g, '#B8742E', [0.018, 0.018, 0.012], [s * x, -0.04, 0.19]); },
    D(g) { caixa(g, MADEIRA_CLARA, [0.04, 0.34, 0.07], [0, -0.26, 0.11]); caixa(g, MADEIRA, [0.15, 0.04, 0.06], [0, -0.4, 0.11]); }, // a espada de madeira
    gesto(b, t) { const k = ciclo(t, 4, 1.2), pulo = k * Math.abs(Math.sin(t * 9)); b.corpo.position.y += pulo * 0.09; b.bracoD.rotation.x = -0.3 - k * 2 + Math.sin(t * 12) * k * 0.4; b.bracoE.rotation.z += k * 0.8; },
  }),
  tratadora: (P) => ({
    pele: P.s, cabelo: P.h, manga: P.c, punho: P.a, luva: COURO, bota: P.b,
    corpo(g) { caixa(g, P.c, [0.4, 0.48, 0.23], [0, 0.67, 0]); pernas(g, P.C, P.b); avental(g, P.a, COURO); cinto(g, COURO); caixa(g, MADEIRA_CLARA, [0.14, 0.14, 0.1], [-0.2, 0.43, 0.13]); detalhe(g, '#FF9A4A', [0.04, 0.1, 0.04], [-0.2, 0.53, 0.13], [0, 0, 0.4]);
      for (const [x, y] of [[0, 0.4], [-0.045, 0.45], [0, 0.47], [0.045, 0.45]]) detalhe(g, COURO, [0.035, 0.035, 0.012], [x, y, 0.168]); },
    cabeca(g) { cabelo(g, P.h, 'longo'); detalhe(g, P.p, [0.09, 0.09, 0.05], [0.17, 0.19, 0.17], [0, 0, 0.7]); detalhe(g, '#FFE08A', [0.035, 0.035, 0.02], [0.17, 0.19, 0.205]); },
    E(g) { caixa(g, MADEIRA, [0.17, 0.09, 0.17], [0, -0.43, 0.14]); detalhe(g, OURO, [0.13, 0.03, 0.13], [0, -0.375, 0.14]); },
    gesto(b, t) { b.bracoE.rotation.x = -0.7; acenar(b, t); },
  }),
  noturna: (P) => ({
    pele: P.s, cabelo: P.h, manga: P.H, punho: P.y, luva: P.c,
    corpo(g) { caixa(g, P.H, [0.42, 0.48, 0.24], [0, 0.67, 0]); saia(g, P.H, P.y, 1.05); caixa(g, P.h, [0.22, 0.56, 0.035], [0, 0.46, 0.2], [-0.12, 0, 0]); cinto(g, P.c);
      for (const [x, y, z] of [[-0.2, 0.2, 0.2], [0.18, 0.12, 0.22], [0.14, 0.33, 0.18]]) detalhe(g, P.y, [0.035, 0.035, 0.015], [x, y, z], [0, 0, Math.PI / 4]); for (const [x, cor] of [[-0.15, '#58E07A'], [0.16, '#3AA8E0']]) caixa(g, cor, [0.07, 0.11, 0.07], [x, 0.42, 0.18]); },
    cabeca(g) { caixa(g, P.H, [0.48, 0.12, 0.46], [0, 0.2, -0.02]); caixa(g, P.H, [0.34, 0.08, 0.34], [0, 0.29, -0.04]); for (const s of [-1, 1]) caixa(g, P.H, [0.08, 0.4, 0.38], [s * 0.21, -0.01, -0.04]); caixa(g, P.H, [0.46, 0.42, 0.09], [0, -0.01, -0.21]); detalhe(g, P.y, [0.48, 0.03, 0.03], [0, 0.145, 0.21]); caixa(g, P.h, [0.36, 0.13, 0.05], [0, -0.14, 0.19]); },
    E(g) { lampiao(g); },
    gesto(b, t) { b.bracoE.rotation.x = -0.8 + Math.sin(t * 1.4) * 0.12; b.cabeca.rotation.y += ciclo(t, 5, 1.5) * 0.5; },
  }),
  cozinheiro: (P) => ({
    pele: P.s, cabelo: BRANCO, manga: P.c, punho: P.a, bota: P.b,
    corpo(g) { caixa(g, P.c, [0.48, 0.48, 0.28], [0, 0.67, 0]); pernas(g, P.C, P.b); avental(g, P.a, '#C9CED6'); for (const x of [-0.14, 0.14]) for (const y of [0.82, 0.72]) detalhe(g, COURO, [0.03, 0.03, 0.02], [x, y, 0.146]); detalhe(g, '#C0392B', [0.26, 0.06, 0.04], [0, 0.9, 0.14]); },
    cabeca(g) { for (const s of [-1, 1]) caixa(g, BRANCO, [0.05, 0.16, 0.28], [s * 0.2, 0, -0.06]); barba(g, BRANCO); caixa(g, P.h, [0.38, 0.12, 0.36], [0, 0.22, -0.015]); caixa(g, P.a, [0.48, 0.2, 0.46], [0, 0.37, -0.02]); caixa(g, P.a, [0.34, 0.07, 0.32], [0.03, 0.49, -0.03]); },
    D(g) { haste(g, MADEIRA_CLARA, -0.46, -0.1, 0.1); caixa(g, MADEIRA_CLARA, [0.11, 0.14, 0.05], [0, -0.54, 0.1]); },
    E(g) { caixa(g, FERRO, [0.2, 0.15, 0.2], [0, -0.43, 0.16]); caixa(g, ACO, [0.23, 0.035, 0.23], [0, -0.35, 0.16]); detalhe(g, '#E8943A', [0.16, 0.02, 0.16], [0, -0.325, 0.16]); },
    gesto(b, t) { b.bracoE.rotation.x = -0.75; const k = ciclo(t, 6, 3.5); b.bracoD.rotation.x = -0.3 - k * 0.7 + Math.sin(t * 6) * k * 0.2; b.bracoD.rotation.z = k * (0.45 + Math.cos(t * 6) * 0.2); },
  }),
  bibliotecario: (P) => ({
    pele: P.s, cabelo: P.g, manga: P.c, punho: P.y,
    corpo(g) { caixa(g, P.c, [0.4, 0.48, 0.23], [0, 0.67, 0]); saia(g, P.C, P.y, 0.9); detalhe(g, P.y, [0.06, 0.5, 0.02], [0, 0.66, 0.122]); for (const y of [0.82, 0.7, 0.58]) detalhe(g, PAPEL, [0.03, 0.03, 0.02], [0, y, 0.14]); cinto(g, COURO); },
    cabeca(g) { cabelo(g, P.g, 'careca'); barba(g, P.g, true); oculos(g); },
    E(g) { for (const s of [-1, 1]) { const f = new THREE.Group(); f.position.set(-0.09 + s * 0.1, -0.4, 0.17); f.rotation.set(0.75, 0, s * 0.18); g.add(f); caixa(f, '#7A2A5E', [0.2, 0.035, 0.26], [0, 0, 0]); detalhe(f, PAPEL, [0.18, 0.025, 0.23], [0, 0.028, 0]); for (const z of [-0.06, 0, 0.06]) detalhe(f, '#6A5A48', [0.13, 0.006, 0.014], [0, 0.043, z]); } },
    gesto(b, t) { b.bracoE.rotation.x = -1.1; const k = ciclo(t, 5, 1); b.bracoD.rotation.set(-0.9 - k * 0.2, 0, k * 0.75); b.cabeca.rotation.x = 0.22 * (1 - ciclo(t, 11, 2.5)); b.cabeca.rotation.y *= 0.4; },
  }),
  carcereiro: (P) => ({
    pele: P.s, cabelo: P.b, manga: P.c, mangaCurta: true, luva: COURO, bota: P.b,
    corpo(g) { caixa(g, P.c, [0.5, 0.48, 0.3], [0, 0.67, 0]); pernas(g, P.C, P.b); cinto(g, COURO); caixa(g, P.C, [0.52, 0.07, 0.32], [0, 0.88, 0]); detalhe(g, COURO, [0.05, 0.5, 0.02], [0, 0.69, 0.155], [0, 0, 0.7]); for (const s of [-1, 1]) detalhe(g, P.y, [0.05, 0.05, 0.02], [s * 0.15, 0.78, 0.158]); },
    cabeca(g) { barba(g, P.b); caixa(g, FERRO, [0.45, 0.13, 0.43], [0, 0.2, -0.01]); caixa(g, FERRO, [0.32, 0.07, 0.3], [0, 0.29, -0.01]); caixa(g, ACO, [0.47, 0.04, 0.45], [0, 0.135, -0.01]); },
    D(g) { for (const [x, y, l, a] of [[0, -0.46, 0.14, 0.025], [0, -0.58, 0.14, 0.025], [-0.06, -0.52, 0.025, 0.14], [0.06, -0.52, 0.025, 0.14]]) detalhe(g, P.y, [l, a, 0.03], [x, y, 0.09]); for (const [x, a] of [[-0.04, 0.3], [0.04, -0.3]]) { caixa(g, OURO, [0.03, 0.15, 0.03], [x, -0.65, 0.09], [0, 0, a]); caixa(g, OURO, [0.06, 0.035, 0.03], [x * 1.6, -0.71, 0.09]); } },
    gesto(b, t) { const k = ciclo(t, 5, 1.8); b.bracoD.rotation.x = -0.35 - k * 0.8; b.bracoD.rotation.z = -k * Math.sin(t * 16) * 0.14; },
  }),
  princesa: (P) => ({
    pele: P.s, cabelo: P.h, manga: P.p, mangaCurta: true,
    corpo(g) { caixa(g, P.p, [0.36, 0.44, 0.21], [0, 0.69, 0]); saia(g, P.p, P.y, 1.2); caixa(g, P.P, [0.18, 0.4, 0.03], [0, 0.25, 0.22], [-0.2, 0, 0]); caixa(g, P.y, [0.39, 0.05, 0.23], [0, 0.51, 0]); detalhe(g, P.Y, [0.07, 0.07, 0.03], [0, 0.78, 0.12], [0, 0, Math.PI / 4]); for (const s of [-1, 1]) caixa(g, P.p, [0.16, 0.13, 0.18], [s * 0.25, 0.86, 0]); },
    cabeca(g) { cabelo(g, P.h, 'longo'); coroa(g, 0.25, 0.24); for (const s of [-1, 1]) detalhe(g, P.Y, [0.03, 0.05, 0.03], [s * 0.215, -0.09, 0.06]); },
    gesto(b, t) { b.tronco.rotation.y = Math.sin(t * 1.2) * 0.1; acenar(b, t, 6); b.bracoE.rotation.z += 0.3; },
  }),
  rei: (P) => ({
    pele: P.s, manga: P.r, punho: P.w, bota: P.k,
    corpo(g) { caixa(g, P.r, [0.52, 0.48, 0.3], [0, 0.67, 0]); saia(g, P.r, P.w, 0.95); detalhe(g, P.y, [0.08, 0.46, 0.02], [0, 0.66, 0.157]); caixa(g, P.y, [0.54, 0.06, 0.32], [0, 0.49, 0]); caixa(g, P.R, [0.62, 0.86, 0.05], [0, 0.5, -0.22], [0.1, 0, 0]);
      caixa(g, P.w, [0.62, 0.13, 0.34], [0, 0.88, -0.01]); for (const x of [-0.24, -0.12, 0.13, 0.25]) detalhe(g, P.k, [0.025, 0.05, 0.015], [x, 0.87, 0.167]); detalhe(g, GEMA, [0.08, 0.08, 0.03], [0, 0.75, 0.175], [0, 0, Math.PI / 4]); },
    cabeca(g) { cabelo(g, P.w, 'careca'); barba(g, P.w, true); coroa(g, 0.22, 0.36); },
    D(g) { haste(g, P.y, -0.62, -0.02); caixa(g, GEMA, [0.12, 0.12, 0.12], [0, 0.04, 0.07], [0.6, 0.6, 0]); caixa(g, P.Y, [0.09, 0.035, 0.09], [0, -0.04, 0.07]); },
    gesto(b, t) { b.bracoD.rotation.x = -0.35; const k = ciclo(t, 7, 2.2); b.bracoE.rotation.set(-k * 2.3, 0, -k * 0.35 + k * Math.sin(t * 13) * 0.07); b.cabeca.rotation.z = k * 0.15; }, // coça a cabeça: "e a sopa?"
  }),
  mago: (P) => ({
    pele: P.f, manga: P.R, punho: P.Y, bota: P.b,
    corpo(g) { caixa(g, P.R, [0.42, 0.48, 0.23], [0, 0.67, 0]); saia(g, P.R, P.Y, 0.95); detalhe(g, P.Y, [0.05, 0.5, 0.02], [0, 0.66, 0.122]); cinto(g, P.P); },
    cabeca(g) { cabelo(g, BRANCO, 'longo'); barba(g, BRANCO, true); caixa(g, P.P, [0.64, 0.05, 0.62], [0, 0.17, -0.01]); caixa(g, P.P, [0.38, 0.15, 0.38], [0, 0.27, -0.015]); caixa(g, P.P, [0.25, 0.14, 0.25], [0.01, 0.4, -0.025]); caixa(g, P.P, [0.13, 0.15, 0.13], [0.05, 0.53, -0.05], [-0.15, 0, -0.35]); caixa(g, P.Y, [0.4, 0.05, 0.4], [0, 0.22, -0.015]); },
    D(g) { haste(g, P.s, -0.82, 0.3); caixa(g, OURO, [0.09, 0.05, 0.09], [0, 0.32, 0.07]); peca(g, new THREE.OctahedronGeometry(0.09).scale(1, 1.35, 1), P.c, [0, 0.47, 0.07], null, true); },
    gesto(b, t) { b.bracoD.rotation.x = -0.15 - ciclo(t, 6, 2.5) * 0.5; },
  }),
  morador: (P) => ({
    pele: P.s, cabelo: P.h, manga: P.C, punho: P.w, bota: P.b,
    corpo(g) { caixa(g, P.C, [0.42, 0.48, 0.23], [0, 0.67, 0]); pernas(g, P.c, P.b); for (const s of [-1, 1]) caixa(g, P.w, [0.11, 0.13, 0.03], [s * 0.05, 0.84, 0.12], [0, 0, s * 0.55]); for (const y of [0.74, 0.64]) detalhe(g, P.w, [0.03, 0.03, 0.02], [0, y, 0.122]); cinto(g, P.b); },
    cabeca(g) { cabelo(g, P.h, 'curto'); },
    gesto(b, t) { acenar(b, t, 8); },
  }),
  pescador: (P) => ({
    pele: P.s, cabelo: P.h, manga: P.C, punho: P.w, bota: P.b,
    corpo(g) { caixa(g, P.C, [0.44, 0.48, 0.25], [0, 0.67, 0]); pernas(g, P.c, P.b); for (const s of [-1, 1]) { caixa(g, P.c, [0.13, 0.36, 0.035], [s * 0.15, 0.72, 0.135]); caixa(g, MADEIRA_CLARA, [0.09, 0.08, 0.04], [s * 0.15, 0.65, 0.165]); } cinto(g, P.b);
      caixa(g, MADEIRA, [0.17, 0.2, 0.15], [0.25, 0.4, -0.04]); caixa(g, MADEIRA_CLARA, [0.19, 0.04, 0.17], [0.25, 0.51, -0.04]); detalhe(g, '#8FB8D0', [0.05, 0.11, 0.07], [0.25, 0.57, -0.04], [0, 0, 0.4]); },
    cabeca(g) { cabelo(g, P.h, 'curto'); barba(g, P.h); chapeuAba(g, P.y, P.r); detalhe(g, GEMA, [0.035, 0.07, 0.02], [0.14, 0.23, 0.2]); },
    D(g) { const v = new THREE.Group(); v.position.set(0, -0.43, 0.07); v.rotation.x = 0.5; g.add(v); caixa(v, P.r, [0.04, 1.15, 0.04], [0, 0.35, 0]); caixa(v, FERRO, [0.08, 0.08, 0.06], [0, 0.02, 0.045]); detalhe(v, BRANCO, [0.01, 0.5, 0.01], [0, 0.68, 0.14], [0.3, 0, 0]); detalhe(v, GEMA, [0.05, 0.06, 0.05], [0, 0.45, 0.215]); },
    gesto(b, t) { b.bracoD.rotation.x = -0.45 + Math.sin(t * 1.1) * 0.06 - ciclo(t, 9, 0.9) * 0.7; },
  }),
};
export const GENTE_DETALHADA = Object.keys(GENTE);

// as geometrias de cada morador são montadas uma vez (por cor) e repartidas
const prontas = new Map();
function montar(nome, cor) {
  const chave = nome + (cor || '');
  if (prontas.has(chave)) return prontas.get(chave);
  const d = GENTE[nome](paleta(nome, cor)), partes = {};
  const parte = (id, fazer) => { const g = new THREE.Group(); fazer(g); assar(g, CONTORNO); partes[id] = g.children[0].geometry; };
  parte('tronco', (g) => d.corpo(g));
  parte('cabeca', (g) => { rosto(g, { pele: d.pele, cabelo: d.cabelo || BRANCO }); d.cabeca(g); });
  parte('bracoD', (g) => { braco(g, d, -1); d.D?.(g); });
  parte('bracoE', (g) => { braco(g, d, 1); d.E?.(g); });
  partes.cabeca.computeBoundingBox(); partes.bracoD.computeBoundingBox();
  const grande = d.cabecaGrande || 1;
  // o ponto mais alto, para o nome não ficar dentro do chapéu
  partes.topo = Math.max(1.12 + partes.cabeca.boundingBox.max.y * grande, 0.86 + partes.bracoD.boundingBox.max.y);
  partes.def = d;
  prontas.set(chave, partes);
  return partes;
}

/** O morador detalhado: altura 1 e centro no meio (como o objeto de objetos3d.js), para o mundo escalar pelo desenho 2D. */
export function criarGente3d(nome, cor = null) {
  if (!GENTE[nome]) return null;
  const material = new THREE.MeshBasicMaterial({ vertexColors: true, fog: true });
  const m = new THREE.Group(), corpo = new THREE.Group();
  corpo.scale.setScalar(1 / ADULTO); m.add(corpo); m.material = material;
  m.scale.setScalar(SPRITES[nome].altura);
  const fase = Math.random() * 20; // cada um no seu tempo
  let b = null, d = null;
  const vestir = (n, c) => {
    const p = montar(n, c);
    d = p.def; corpo.clear();
    const no = (id, x, y) => { const piv = new THREE.Group(); piv.position.set(x, y, 0); piv.add(new THREE.Mesh(p[id], material)); corpo.add(piv); return piv; };
    b = { corpo, tronco: no('tronco', 0, 0), cabeca: no('cabeca', 0, 1.12), bracoD: no('bracoD', -0.29, 0.86), bracoE: no('bracoE', 0.29, 0.86) };
    b.cabeca.scale.setScalar(d.cabecaGrande || 1);
    m.altura = (p.topo / ADULTO - 0.5) * SPRITES[n].altura;
  };
  /** Parado, respira e olha em volta; de vez em quando faz o gesto dele. */
  m.mexer = (_, tempo) => {
    const t = tempo + fase, respira = Math.sin(t * 2.1);
    corpo.position.set(0, -0.5, 0);
    b.tronco.rotation.set(0, 0, 0);
    b.cabeca.position.set(0, 1.12 + respira * 0.007, 0);
    b.cabeca.rotation.set(0, Math.sin(t * 0.6) * Math.sin(t * 0.23) * 0.3, 0);
    b.bracoD.rotation.set(0, 0, -0.04 - respira * 0.025);
    b.bracoE.rotation.set(0, 0, 0.04 + respira * 0.025);
    d.gesto(b, t);
  };
  m.trocar = (n, c = null) => {
    if (!GENTE[n]) return;
    m.position.y += (SPRITES[n].altura - m.scale.y) / 2;
    m.scale.setScalar(SPRITES[n].altura);
    vestir(n, c); m.mexer(0, 0);
  };
  vestir(nome, cor); m.mexer(0, 0);
  return m;
}
