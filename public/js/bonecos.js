// Os heróis em 3D (o seu na 3ª pessoa, amigos e mercenários): peças de bloco com relevo e contorno escuro, como a mão na
// 1ª pessoa (pecas.js). Cada parte que se mexe vira uma malha só, com a sombra pintada nos vértices: poucos desenhos por herói.
// criarBoneco(classe) devolve um THREE.Group com anda(t, v), golpe(t, combo), tingir(r, g, b) e altura; a frente é +z.
import * as THREE from '../vendor/three-0.187.0/three.module.min.js';
import * as GP from './golpes.js';
import { CONTORNO, caixa, peca, cilindro, ARMAS, escudoModelo, MADEIRA, ACO, ACO_CLARO, OURO, GEMA, COURO } from './pecas.js';

// Os golpes no boneco (mesmos tempos de golpes.js): bx/bz o braço direito (x: para a frente e para cima, negativo; z: para fora, positivo; golpe() espelha z e o giro do corpo, porque a direita do boneco é -x),
// ex/ez o esquerdo, tx/ty o corpo (inclina e gira) e gira a arma na mão. O que falta numa pose vale o de REPOUSO.
const REPOUSO = { bx: -0.3, bz: 0, ex: 0, ez: 0, tx: 0, ty: 0, gira: 0 };
const suave = (k) => k * k * (3 - 2 * k);
const CORTE_DIAGONAL = [{ t: 0 }, { t: 0.3, bx: -2.7, bz: 0.5, ty: 0.25 }, { t: 0.55, bx: -0.7, bz: -0.6, ty: -0.3 }, { t: 1 }];
const REVES = [{ t: 0 }, { t: 0.25, bx: -1.5, bz: -0.8, ty: -0.5 }, { t: 0.55, bx: -1.5, bz: 0.9, ty: 0.5 }, { t: 1 }];
const POSES_BONECO = {
  espada: [CORTE_DIAGONAL, REVES,
    [{ t: 0 }, { t: 0.3, bx: -3, bz: 0.1, tx: -0.12 }, { t: 0.45, bx: -3.05, bz: 0.1, tx: -0.14 }, { t: 0.62, bx: -0.9, tx: 0.25 }, { t: 0.8, bx: -0.9, tx: 0.22 }, { t: 1 }]],
  maca: [CORTE_DIAGONAL, REVES,
    [{ t: 0 }, { t: 0.4, ex: -1.5, ez: 0.2, tx: 0.2, bx: 0 }, { t: 0.6, ex: -1.4, ez: 0.2, tx: 0.15, bx: 0 }, { t: 1 }]], // a batida de escudo
  arco: [[{ t: 0, ex: -0.6 }, { t: 0.2, ex: -1.5, bx: -1.5, bz: -0.2 }, { t: 0.42, ex: -1.5, bx: -1.45, bz: 0.35 }, { t: 0.5, ex: -1.45, bx: -1.3, bz: 0.5 }, { t: 1, ex: -0.6 }]],
  cajado: [[{ t: 0 }, { t: 0.4, bx: -1.4, gira: Math.PI * 2 }, { t: 0.55, bx: -1.45, gira: Math.PI * 2 }, { t: 1, gira: Math.PI * 2 }]],
};

/** Pixel art em textura (os monstros usam). */
const cache = new Map();
export function pix(rows, pal) {
  const chave = rows.join('|') + JSON.stringify(pal);
  if (cache.has(chave)) return cache.get(chave);
  const c = document.createElement('canvas'); c.width = rows[0].length; c.height = rows.length;
  const g = c.getContext('2d');
  rows.forEach((l, y) => [...l].forEach((ch, x) => { if (pal[ch]) { g.fillStyle = pal[ch]; g.fillRect(x, y, 1, 1); } }));
  const t = new THREE.CanvasTexture(c);
  t.magFilter = t.minFilter = THREE.NearestFilter; t.colorSpace = THREE.NoColorSpace; // como as texturas do mundo (mundo3d.js)
  cache.set(chave, t);
  return t;
}
const PELE = '#F1C9A0', OLHO = '#1B1830', BRANCO = '#F4F4FA', BOCA = '#A0563F';
// roupa (T clara, t escura), calça, cabelo, luva e bota
const CLASSES = {
  guerreiro: { arma: 'espada', T: '#B5402F', t: '#7A2A1E', calca: '#6B6F7A', cabelo: '#7A4A2A', luva: '#7A5232', bota: '#4A2E1C', capa: '#8E2A22' },
  guardiao: { arma: 'maca', T: '#2F5FA8', t: '#1F3F78', calca: '#6B6F7A', cabelo: '#3A2A22', luva: '#9FA8B8', bota: '#6E7282', capa: '#1F3F78' },
  arqueiro: { arma: 'arco', T: '#5FA052', t: '#3E7A3A', calca: '#7A5232', cabelo: '#B8742E', luva: '#7A5232', bota: '#5C3A22', capa: '#2F6B3C' },
  mago: { arma: 'cajado', T: '#7E5BC0', t: '#5B3F98', calca: '#5B3F98', cabelo: '#E8E8F0', luva: PELE, bota: '#3A2A5A', capa: '#4A3282' },
};

export const fino = (m) => { m.userData.fino = true; return m; }; // detalhe pequeno: sem contorno, senão vira um borrão
export const detalhe = (pai, cor, tam, pos, rot) => fino(caixa(pai, cor, tam, pos, rot));

// ---------- cada parte do corpo, na origem do seu pivô ----------
export function rosto(g, C) {
  caixa(g, C.pele || PELE, [0.38, 0.38, 0.36], [0, 0, 0]);
  for (const s of [-1, 1]) {
    detalhe(g, BRANCO, [0.07, 0.055, 0.02], [s * 0.088, 0.005, 0.183]);
    detalhe(g, OLHO, [0.042, 0.055, 0.02], [s * 0.08, 0.005, 0.19]);
    detalhe(g, C.cabelo, [0.09, 0.025, 0.025], [s * 0.088, 0.062, 0.19], [0, 0, s * 0.12]);
    detalhe(g, '#E39A86', [0.055, 0.03, 0.015], [s * 0.125, -0.055, 0.18]);
  }
  detalhe(g, C.nariz || '#DBA983', [0.05, 0.065, 0.045], [0, -0.04, 0.19]); // o nariz
  detalhe(g, BOCA, [0.11, 0.025, 0.015], [0, -0.11, 0.182]);
}

const CABECA = {
  guerreiro(g) { // elmo de aço com protetor de nariz e penacho vermelho
    caixa(g, ACO, [0.44, 0.15, 0.42], [0, 0.17, -0.005]);
    caixa(g, ACO, [0.36, 0.07, 0.34], [0, 0.275, -0.01]);
    caixa(g, OURO, [0.46, 0.045, 0.44], [0, 0.1, -0.005]);
    for (const s of [-1, 1]) caixa(g, ACO, [0.05, 0.24, 0.3], [s * 0.2, -0.03, -0.04]);
    caixa(g, ACO, [0.42, 0.3, 0.06], [0, -0.03, -0.19]);
    detalhe(g, ACO_CLARO, [0.05, 0.13, 0.03], [0, 0.055, 0.215]);
    caixa(g, GEMA, [0.06, 0.1, 0.2], [0, 0.37, 0.02]);
    caixa(g, GEMA, [0.06, 0.16, 0.12], [0, 0.35, -0.12], [-0.5, 0, 0]);
    caixa(g, '#B5303F', [0.06, 0.18, 0.08], [0, 0.24, -0.23], [-0.25, 0, 0]);
  },
  guardiao(g) { // elmo dourado fechado dos lados, com crista e asas
    caixa(g, OURO, [0.45, 0.17, 0.43], [0, 0.17, -0.005]);
    caixa(g, OURO, [0.34, 0.07, 0.32], [0, 0.285, -0.01]);
    caixa(g, ACO, [0.47, 0.05, 0.45], [0, 0.095, -0.005]);
    for (const s of [-1, 1]) {
      caixa(g, OURO, [0.065, 0.3, 0.36], [s * 0.2, -0.04, -0.015]);
      detalhe(g, ACO_CLARO, [0.03, 0.2, 0.05], [s * 0.185, -0.07, 0.185]);
      caixa(g, BRANCO, [0.04, 0.2, 0.09], [s * 0.255, 0.2, -0.04], [-0.5, 0, -s * 0.25]);
      caixa(g, BRANCO, [0.04, 0.13, 0.07], [s * 0.265, 0.17, -0.12], [-0.9, 0, -s * 0.25]);
    }
    caixa(g, OURO, [0.42, 0.34, 0.07], [0, -0.04, -0.19]);
    detalhe(g, OURO, [0.055, 0.12, 0.03], [0, 0.065, 0.22]);
    caixa(g, '#2F5FA8', [0.07, 0.09, 0.38], [0, 0.35, -0.03]);
  },
  arqueiro(g, C) { // capuz verde com ponta caída, franja e pena
    caixa(g, C.T, [0.46, 0.11, 0.44], [0, 0.2, -0.015]);
    caixa(g, C.T, [0.34, 0.06, 0.34], [0, 0.275, -0.03]);
    for (const s of [-1, 1]) { caixa(g, C.T, [0.07, 0.38, 0.36], [s * 0.205, -0.01, -0.04]); detalhe(g, C.t, [0.075, 0.36, 0.035], [s * 0.205, -0.01, 0.15]); }
    caixa(g, C.T, [0.44, 0.4, 0.09], [0, -0.01, -0.2]);
    detalhe(g, C.t, [0.46, 0.035, 0.035], [0, 0.145, 0.195]);
    caixa(g, C.t, [0.24, 0.18, 0.16], [0, 0.04, -0.27], [0.35, 0, 0]);
    caixa(g, C.t, [0.12, 0.14, 0.1], [0, -0.1, -0.31], [0.55, 0, 0]);
    detalhe(g, C.cabelo, [0.24, 0.055, 0.03], [-0.04, 0.125, 0.182]);
    detalhe(g, C.cabelo, [0.07, 0.12, 0.03], [-0.15, 0.07, 0.182]);
    caixa(g, GEMA, [0.025, 0.22, 0.06], [0.25, 0.24, -0.08], [-0.7, 0, -0.2]);
  },
  mago(g, C) { // barba branca em camadas, bigode e o chapéu de ponta torta
    for (const s of [-1, 1]) {
      caixa(g, C.cabelo, [0.07, 0.34, 0.28], [s * 0.2, -0.04, -0.05]);
      detalhe(g, PELE, [0.03, 0.09, 0.07], [s * 0.238, -0.01, 0.02]); // a orelha
      detalhe(g, BRANCO, [0.12, 0.045, 0.04], [s * 0.065, -0.085, 0.205], [0, 0, -s * 0.35]);
    }
    caixa(g, C.cabelo, [0.42, 0.38, 0.08], [0, -0.05, -0.19]);
    caixa(g, BRANCO, [0.32, 0.12, 0.1], [0, -0.18, 0.165]);
    caixa(g, C.cabelo, [0.24, 0.12, 0.09], [0, -0.28, 0.16]);
    caixa(g, BRANCO, [0.13, 0.11, 0.075], [0, -0.37, 0.155]);
    caixa(g, C.t, [0.64, 0.05, 0.62], [0, 0.17, -0.01]);
    caixa(g, C.t, [0.4, 0.14, 0.4], [0, 0.26, -0.015]);
    caixa(g, OURO, [0.42, 0.055, 0.42], [0, 0.22, -0.015]);
    caixa(g, C.t, [0.28, 0.14, 0.28], [0.01, 0.39, -0.025], [0, 0, -0.08]);
    caixa(g, C.t, [0.17, 0.13, 0.17], [0.045, 0.51, -0.045], [-0.12, 0, -0.3]);
    caixa(g, C.t, [0.09, 0.13, 0.09], [0.11, 0.59, -0.09], [-0.5, 0, -0.8]);
    for (const r of [0, Math.PI / 4]) detalhe(g, '#FFE08A', [0.07, 0.07, 0.02], [0, 0.315, 0.19], [0, 0, r]); // a estrela
    detalhe(g, GEMA, [0.045, 0.045, 0.03], [0, 0.22, 0.2], [0, 0, Math.PI / 4]);
  },
};

const cinto = (g, cor = COURO) => { caixa(g, cor, [0.45, 0.07, 0.26], [0, -0.17, 0]); detalhe(g, OURO, [0.1, 0.085, 0.03], [0, -0.17, 0.135]); detalhe(g, cor, [0.04, 0.045, 0.035], [0, -0.17, 0.14]); };
/** A barra da túnica, aberta na frente, por cima das pernas. */
const saia = (g, cor, friso) => { for (const s of [-1, 1]) { caixa(g, cor, [0.2, 0.13, 0.26], [s * 0.112, -0.26, 0]); detalhe(g, friso, [0.2, 0.025, 0.265], [s * 0.112, -0.325, 0]); } };

const TRONCO = {
  guerreiro(g, C) { // túnica vermelha e peitoral de aço
    caixa(g, C.T, [0.4, 0.46, 0.22], [0, 0.02, 0]);
    caixa(g, ACO, [0.36, 0.25, 0.07], [0, 0.085, 0.105]);
    caixa(g, '#9FA8B8', [0.28, 0.1, 0.06], [0, -0.08, 0.105]);
    detalhe(g, ACO_CLARO, [0.025, 0.24, 0.02], [0, 0.085, 0.148]);
    detalhe(g, OURO, [0.36, 0.028, 0.02], [0, 0.2, 0.146]);
    detalhe(g, GEMA, [0.06, 0.06, 0.025], [0, 0.11, 0.158], [0, 0, Math.PI / 4]);
    cinto(g); saia(g, C.T, OURO);
  },
  guardiao(g, C) { // armadura inteira com o tabardo azul e a cruz
    caixa(g, '#9FA8B8', [0.44, 0.46, 0.25], [0, 0.02, 0]);
    caixa(g, ACO, [0.46, 0.14, 0.27], [0, 0.17, 0]);
    caixa(g, C.T, [0.22, 0.4, 0.04], [0, -0.01, 0.14]);
    detalhe(g, OURO, [0.05, 0.24, 0.02], [0, 0.03, 0.168]);
    detalhe(g, OURO, [0.16, 0.05, 0.02], [0, 0.08, 0.17]);
    cinto(g); saia(g, C.t, ACO);
    caixa(g, C.T, [0.2, 0.17, 0.035], [0, -0.285, 0.14]);
    detalhe(g, OURO, [0.2, 0.025, 0.04], [0, -0.36, 0.142]);
  },
  arqueiro(g, C) { // colete de couro, alça atravessada, bolsa e a aljava nas costas
    caixa(g, C.T, [0.38, 0.46, 0.21], [0, 0.02, 0]);
    for (const s of [-1, 1]) caixa(g, '#7A5232', [0.13, 0.36, 0.04], [s * 0.13, 0.03, 0.11]);
    for (const y of [0.1, 0.02, -0.06]) detalhe(g, '#EADFC4', [0.12, 0.018, 0.015], [0, y, 0.112], [0, 0, 0.3]);
    caixa(g, COURO, [0.055, 0.54, 0.03], [0, 0.03, 0.14], [0, 0, 0.7]);
    cinto(g); saia(g, C.t, C.T);
    caixa(g, '#9A6A3E', [0.11, 0.12, 0.07], [0.17, -0.23, 0.14]);
    detalhe(g, OURO, [0.03, 0.03, 0.02], [0.17, -0.2, 0.18]);
    const al = new THREE.Group(); al.position.set(-0.06, 0.03, -0.24); al.rotation.z = 0.5; g.add(al);
    caixa(al, '#7A5232', [0.14, 0.42, 0.12], [0, 0, 0]);
    for (const y of [0.18, -0.17]) caixa(al, OURO, [0.155, 0.035, 0.135], [0, y, 0]);
    for (const [x, z, a] of [[-0.04, 0, 0.3], [0.035, 0.025, 0.36], [0.01, -0.03, 0.33]]) {
      caixa(al, MADEIRA, [0.018, 0.16, 0.018], [x, a - 0.04, z]);
      caixa(al, GEMA, [0.05, 0.08, 0.014], [x, a + 0.03, z]);
    }
  },
  mago(g, C) { // manto comprido com a faixa dourada
    caixa(g, C.T, [0.4, 0.46, 0.22], [0, 0.02, 0]);
    caixa(g, C.T, [0.46, 0.15, 0.28], [0, -0.26, 0]);
    caixa(g, C.T, [0.52, 0.13, 0.34], [0, -0.385, 0]);
    caixa(g, OURO, [0.54, 0.04, 0.36], [0, -0.455, 0]);
    detalhe(g, OURO, [0.05, 0.6, 0.015], [0, -0.13, 0.115]);
    for (const [y, z] of [[-0.26, 0.145], [-0.385, 0.175]]) detalhe(g, OURO, [0.05, 0.13, 0.015], [0, y, z]);
    for (const [x, y] of [[-0.14, -0.3], [0.15, -0.39], [-0.17, -0.4]]) detalhe(g, '#FFE08A', [0.035, 0.035, 0.015], [x, y, y > -0.33 ? 0.145 : 0.175], [0, 0, Math.PI / 4]);
    cinto(g, C.t);
    caixa(g, '#3AA8E0', [0.09, 0.14, 0.07], [-0.18, -0.24, 0.16]); // o frasco na cintura
    detalhe(g, MADEIRA, [0.04, 0.045, 0.04], [-0.18, -0.14, 0.16]);
  },
};

/** O braço, com o ombro na origem e a mão em y = -0.46. lado: -1 o direito, 1 o esquerdo. */
function braco(g, classe, C, lado) {
  const mago = classe === 'mago';
  caixa(g, C.T, [0.15, 0.24, 0.15], [0, -0.11, 0]);
  if (mago) { caixa(g, C.T, [0.19, 0.17, 0.19], [0, -0.28, 0]); caixa(g, OURO, [0.2, 0.035, 0.2], [0, -0.365, 0]); }
  else { caixa(g, classe === 'guardiao' ? ACO : classe === 'guerreiro' ? '#9FA8B8' : COURO, [0.16, 0.15, 0.16], [0, -0.3, 0]); detalhe(g, OURO, [0.168, 0.025, 0.168], [0, -0.24, 0]); }
  caixa(g, C.luva, [0.13, 0.11, 0.14], [0, -0.44, 0.005]);
  detalhe(g, C.luva, [0.045, 0.07, 0.05], [-lado * 0.07, -0.43, 0.05]); // o polegar, para dentro
  if (classe === 'guerreiro' || classe === 'guardiao') { // a ombreira
    const g2 = classe === 'guardiao' ? 1.18 : 1;
    caixa(g, ACO, [0.2 * g2, 0.1, 0.21 * g2], [lado * 0.015, 0.02, 0]);
    caixa(g, '#9FA8B8', [0.19 * g2, 0.06, 0.2 * g2], [lado * 0.035, -0.055, 0]);
    detalhe(g, OURO, [0.205 * g2, 0.025, 0.215 * g2], [lado * 0.015, -0.025, 0]);
    if (classe === 'guardiao') fino(peca(g, new THREE.ConeGeometry(0.045, 0.09, 4), OURO, [lado * 0.03, 0.11, 0]));
  }
}

/** A perna, com o quadril na origem e a sola em y = -0.42. */
function perna(g, classe, C) {
  caixa(g, C.calca, [0.165, 0.27, 0.17], [0, -0.12, 0]);
  caixa(g, C.bota, [0.19, 0.15, 0.2], [0, -0.325, 0.005]);
  caixa(g, C.bota, [0.19, 0.07, 0.09], [0, -0.385, 0.13]);
  detalhe(g, classe === 'guerreiro' || classe === 'guardiao' ? ACO : OURO, [0.2, 0.03, 0.21], [0, -0.25, 0.005]);
  if (classe === 'guardiao') { caixa(g, ACO, [0.13, 0.13, 0.05], [0, -0.14, 0.095]); detalhe(g, OURO, [0.05, 0.05, 0.02], [0, -0.14, 0.125]); }
}

/** A capa, presa nos ombros (origem) e caindo para trás. */
function capa(g, classe, C) {
  const comprida = classe === 'guardiao' ? 0.7 : classe === 'arqueiro' ? 0.46 : 0.62;
  caixa(g, C.capa, [0.38, 0.2, 0.04], [0, -0.1, 0]);
  caixa(g, C.capa, [0.44, comprida - 0.2, 0.04], [0, -0.2 - (comprida - 0.2) / 2, -0.006]);
  detalhe(g, OURO, [0.445, 0.03, 0.05], [0, -comprida + 0.015, -0.006]);
  for (const s of [-1, 1]) detalhe(g, OURO, [0.07, 0.07, 0.04], [s * 0.15, -0.02, 0.02]);
}

// ---------- juntar as peças de uma parte numa malha só ----------
const SOL = new THREE.Vector3(-0.45, 0.8, 0.5).normalize(), TRACO = 0.028;
/** Troca as peças de dentro de `raiz` por uma malha só: cor e sombra nos vértices; o contorno são as faces viradas para dentro. */
export function assar(raiz, material, traco = TRACO) {
  const pos = [], cores = [], v = new THREE.Vector3(), n = new THREE.Vector3(), tinta = new THREE.Color();
  const inverso = new THREE.Matrix4(), m = new THREE.Matrix4(), nm = new THREE.Matrix3(), casca = new THREE.Matrix4();
  raiz.updateMatrixWorld(true); inverso.copy(raiz.matrixWorld).invert();
  raiz.traverse((o) => {
    if (!o.isMesh || o.material === CONTORNO) return;
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, p = g.attributes.position, nor = g.attributes.normal;
    m.multiplyMatrices(inverso, o.matrixWorld); nm.getNormalMatrix(m);
    const liso = o.material.isMeshBasicMaterial; // gema e cristal brilham: sem sombra
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(m); n.fromBufferAttribute(nor, i).applyMatrix3(nm).normalize();
      tinta.copy(o.material.color).multiplyScalar(liso ? 1 : 0.76 + 0.3 * n.dot(SOL));
      pos.push(v.x, v.y, v.z); cores.push(tinta.r, tinta.g, tinta.b);
    }
    if (o.userData.fino) return;
    g.computeBoundingBox();
    const tam = g.boundingBox.getSize(new THREE.Vector3()), centro = g.boundingBox.getCenter(new THREE.Vector3());
    if (Math.min(tam.x, tam.y, tam.z) * o.getWorldScale(v).x < traco * 1.07) return;
    casca.makeScale((tam.x + traco) / tam.x, (tam.y + traco) / tam.y, (tam.z + traco) / tam.z)
      .setPosition(-centro.x * traco / tam.x, -centro.y * traco / tam.y, -centro.z * traco / tam.z);
    casca.premultiply(m);
    tinta.copy(CONTORNO.color);
    for (let i = 0; i < p.count; i += 3) for (const j of [0, 2, 1]) { // ao contrário: só se vê por trás da peça
      v.fromBufferAttribute(p, i + j).applyMatrix4(casca);
      pos.push(v.x, v.y, v.z); cores.push(tinta.r, tinta.g, tinta.b);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(cores, 3));
  raiz.clear(); raiz.add(new THREE.Mesh(g, material));
}

// as geometrias de cada classe são montadas uma vez e repartidas entre os bonecos (amigos, mercenários, o seu)
const prontas = new Map();
function montar(classe) {
  const C = CLASSES[classe], partes = {};
  const parte = (nome, fazer) => { const g = new THREE.Group(); fazer(g); assar(g, CONTORNO); partes[nome] = g.children[0].geometry; };
  parte('cabeca', (g) => { rosto(g, C); CABECA[classe](g, C); });
  parte('tronco', (g) => TRONCO[classe](g, C));
  parte('bracoE', (g) => braco(g, classe, C, 1));
  parte('bracoD', (g) => braco(g, classe, C, -1));
  parte('pernaE', (g) => perna(g, classe, C));
  parte('pernaD', (g) => perna(g, classe, C));
  parte('capa', (g) => capa(g, classe, C));
  parte('arma', (g) => {
    const a = new THREE.Group(); g.add(a);
    ARMAS[C.arma](a);
    // a ponta (+y no desenho da arma) vai para a frente do braço; o cajado fica quase em pé
    if (C.arma === 'espada' || C.arma === 'maca') { a.rotation.x = Math.PI / 2 - 0.35; a.scale.setScalar(1.1); }
    if (C.arma === 'cajado') {
      a.rotation.x = 0.35; a.scale.setScalar(1.3);
      peca(a, new THREE.OctahedronGeometry(0.06).scale(1, 1.4, 1), '#8FE8FF', [0, 0.52, 0], null, true);
    }
    if (C.arma === 'arco') { a.rotation.set(Math.PI / 2, Math.PI, 0); caixa(a, '#F2EEDC', [0.009, 0.74, 0.009], [0, 0, 0.085], null, true); a.scale.setScalar(1.05); }
  });
  if (C.arma === 'maca') parte('escudo', (g) => { const e = escudoModelo(); e.rotation.y = 0.55; e.scale.setScalar(1.3); g.add(e); });
  return partes;
}

export function criarBoneco(classe) {
  if (!CLASSES[classe]) classe = 'guerreiro';
  const C = CLASSES[classe];
  if (!prontas.has(classe)) prontas.set(classe, montar(classe));
  const partes = prontas.get(classe);
  const material = new THREE.MeshBasicMaterial({ vertexColors: true }); // um por boneco: a luz da sala tinge só ele
  const corpo = new THREE.Group(); corpo.scale.setScalar(0.72);
  const no = (nome, pai, x, y, z = 0) => {
    const piv = new THREE.Group(); piv.position.set(x, y, z);
    piv.add(new THREE.Mesh(partes[nome], material)); pai.add(piv); return piv;
  };
  const cabeca = no('cabeca', corpo, 0, 1.12);
  const tronco = no('tronco', corpo, 0, 0.66);
  const capaPiv = no('capa', corpo, 0, 0.88, -0.15);
  // a frente é +z, então a direita do boneco é -x
  const bracoE = no('bracoE', corpo, 0.29, 0.86), bracoD = no('bracoD', corpo, -0.29, 0.86);
  const pernaE = no('pernaE', corpo, 0.11, 0.42), pernaD = no('pernaD', corpo, -0.11, 0.42);
  // a arma na mão direita (o arco vai na esquerda) e o escudo do Guardião no braço esquerdo
  const naMao = no('arma', C.arma === 'arco' ? bracoE : bracoD, 0, -0.45, 0.01);
  const arma = C.arma === 'arco' ? null : naMao; // a peça que gira (o cajado)
  if (partes.escudo) no('escudo', bracoE, 0.13, -0.27, 0.12);

  const endireitar = () => { if (C.arma === 'arco') naMao.rotation.x = -bracoE.rotation.x - Math.PI / 2 + 0.15; };

  const boneco = new THREE.Group(); boneco.add(corpo);
  const fase = Math.random() * 6; // cada um respira no seu tempo
  /** Andando (v de 0 a 1): braços e pernas balançam, a capa voa. Parado, respira e olha em volta. */
  boneco.anda = (t, v) => {
    const a = Math.sin(t * 9) * 0.6 * v, agora = performance.now() / 1000 + fase, respira = Math.sin(agora * 2) * (1 - v);
    pernaE.rotation.x = -a; pernaD.rotation.x = a;
    bracoE.rotation.set(a * (C.arma === 'arco' ? 0.3 : 1) - (C.arma === 'arco' ? 0.6 : 0), 0, respira * 0.03 + 0.03);
    bracoD.rotation.set(-a * 0.5 - 0.3, 0, -respira * 0.03 - 0.03);
    corpo.rotation.set(0, 0, 0);
    corpo.position.y = Math.abs(Math.cos(t * 9)) * 0.025 * v;
    tronco.scale.set(1 + respira * 0.012, 1 + respira * 0.012, 1 + respira * 0.025);
    cabeca.position.y = 1.12 + respira * 0.008;
    cabeca.rotation.y = Math.sin(agora * 0.55) * Math.sin(agora * 0.23) * 0.35 * (1 - v);
    capaPiv.rotation.x = 0.07 + v * (0.5 + Math.sin(t * 13) * 0.12) + respira * 0.025;
    if (arma) arma.rotation.x = 0;
    endireitar();
  };
  /** Golpe do combo: t = segundos desde o golpe (-1: nenhum), combo = 1, 2, 3 (0: o de habilidade). Chamar depois de anda(). */
  boneco.golpe = (t, combo) => {
    const lista = POSES_BONECO[C.arma] || POSES_BONECO.espada, q = lista[Math.max(0, (combo || 1) - 1) % lista.length];
    const k = t / GP.passo(C.arma, combo).dura;
    if (!(t >= 0) || k >= 1) return; // acabou: vale a pose de anda(). Com k = 1 o findIndex falha e a pose é extrapolada (boneco deitado)
    const i = Math.max(0, q.findIndex((v) => v.t > k) - 1), a = q[i], b = q[i + 1] || a;
    const e = b === a ? 0 : suave((k - a.t) / (b.t - a.t));
    const v = (n) => (a[n] ?? REPOUSO[n]) + ((b[n] ?? REPOUSO[n]) - (a[n] ?? REPOUSO[n])) * e;
    bracoD.rotation.set(v('bx'), 0, -v('bz')); corpo.rotation.set(v('tx'), -v('ty'), 0);
    if (q.some((p) => p.ex !== undefined)) bracoE.rotation.set(v('ex'), 0, -v('ez'));
    if (arma) arma.rotation.x = v('gira');
    endireitar();
  };
  boneco.tingir = (r, g, b) => material.color.setRGB(r, g, b);
  boneco.altura = (classe === 'mago' ? 1.82 : 1.52) * 0.72; // onde fica o nome em cima dele
  boneco.anda(0, 0);
  return boneco;
}
