// As peças de bloco com contorno e as armas, usadas pela mão na 1ª pessoa (mao3d.js) e pelos heróis (bonecos.js).
import * as THREE from '../vendor/three-0.187.0/three.module.min.js';

const mats = new Map();
export const mat = (cor, brilha = false) => {
  const k = cor + brilha;
  if (!mats.has(k)) mats.set(k, brilha ? new THREE.MeshBasicMaterial({ color: cor }) : new THREE.MeshLambertMaterial({ color: cor }));
  return mats.get(k);
};
export const CONTORNO = new THREE.MeshBasicMaterial({ color: '#1B1830', side: THREE.BackSide });
const BORDA = 0.011;
/** Uma peça com o contorno escuro (a casca um pouco maior, vista por dentro), como nos desenhos. */
export const peca = (pai, geo, cor, pos, rot, brilha) => {
  const m = new THREE.Mesh(geo, mat(cor, brilha));
  m.position.set(...pos); if (rot) m.rotation.set(...rot);
  geo.computeBoundingBox();
  const t = geo.boundingBox.getSize(new THREE.Vector3()), c = new THREE.Mesh(geo, CONTORNO);
  c.scale.set((t.x + BORDA) / t.x, (t.y + BORDA) / t.y, (t.z + BORDA) / t.z);
  m.add(c); pai.add(m);
  return m;
};
export const caixa = (pai, cor, tam, pos, rot, brilha) => peca(pai, new THREE.BoxGeometry(...tam), cor, pos, rot, brilha);
export const cilindro = (pai, cor, r1, r2, alt, pos, lados = 6) => peca(pai, new THREE.CylinderGeometry(r1, r2, alt, lados), cor, pos);

export const MADEIRA = '#7A5232', MADEIRA_CLARA = '#9A6A3E', COURO = '#4A2E1C', ACO = '#C9D2E0', ACO_CLARO = '#F2F6FF', OURO = '#E8B84A', FERRO = '#6E7282', GEMA = '#E0455A';
const faixas = (g, de, n, passo, r) => { for (let i = 0; i < n; i++) caixa(g, i % 2 ? COURO : MADEIRA, [r, passo * 0.9, r], [0, de + i * passo, 0]); };

// Cada arma monta no grupo com o cabo no eixo y e a mão na origem; devolve o pé e a ponta (o rastro e o cristal).
export const ARMAS = {
  vara(g) { // a pescaria na Vila
    faixas(g, -0.07, 5, 0.028, 0.036);
    cilindro(g, MADEIRA_CLARA, 0.008, 0.018, 0.74, [0, 0.43, 0]);
    caixa(g, OURO, [0.05, 0.05, 0.03], [0.026, 0.12, 0]); // o molinete
    return { pe: [0, 0.3, 0], ponta: [0, 0.8, 0] };
  },
  espada(g) {
    faixas(g, -0.07, 6, 0.028, 0.034);
    caixa(g, OURO, [0.055, 0.045, 0.055], [0, -0.108, 0]);
    caixa(g, OURO, [0.21, 0.032, 0.05], [0, 0.1, 0]);
    for (const s of [-1, 1]) caixa(g, OURO, [0.032, 0.055, 0.045], [s * 0.11, 0.118, 0], [0, 0, -s * 0.35]);
    caixa(g, GEMA, [0.03, 0.03, 0.062], [0, 0.1, 0], [0, 0, Math.PI / 4], true);
    caixa(g, ACO, [0.072, 0.46, 0.018], [0, 0.345, 0]);
    caixa(g, ACO_CLARO, [0.022, 0.45, 0.028], [0, 0.34, 0]); // o vinco do meio
    peca(g, new THREE.ConeGeometry(0.051, 0.11, 4).rotateY(Math.PI / 4).scale(1, 1, 0.26), ACO, [0, 0.63, 0]);
    return { pe: [0, 0.24, 0], ponta: [0, 0.68, 0] };
  },
  maca(g) {
    cilindro(g, MADEIRA, 0.022, 0.026, 0.46, [0, 0.12, 0]);
    faixas(g, -0.07, 5, 0.028, 0.048);
    caixa(g, OURO, [0.06, 0.03, 0.06], [0, -0.115, 0]);
    caixa(g, OURO, [0.065, 0.03, 0.065], [0, 0.31, 0]);
    cilindro(g, FERRO, 0.075, 0.075, 0.12, [0, 0.41, 0], 8);
    for (let i = 0; i < 4; i++) { // as abas
      const a = i * Math.PI / 2 + Math.PI / 4;
      caixa(g, ACO, [0.025, 0.13, 0.07], [Math.sin(a) * 0.09, 0.41, Math.cos(a) * 0.09], [0, a, 0]);
    }
    cilindro(g, OURO, 0.045, 0.075, 0.035, [0, 0.488, 0], 8);
    peca(g, new THREE.ConeGeometry(0.03, 0.08, 4), ACO_CLARO, [0, 0.545, 0]);
    return { pe: [0, 0.28, 0], ponta: [0, 0.56, 0] };
  },
  arco(g) {
    faixas(g, -0.055, 5, 0.027, 0.046);
    // dois braços curvos, em pedaços: a barriga para a frente (-z), as pontas voltam para quem atira
    const pontos = [[0.065, 0], [0.16, 0.008], [0.25, 0.04], [0.33, 0.095], [0.37, 0.085]];
    for (const s of [1, -1]) for (let i = 1; i < pontos.length; i++) {
      const [y0, z0] = pontos[i - 1], [y1, z1] = pontos[i], d = Math.hypot(y1 - y0, z1 - z0), e = 0.036 - i * 0.004;
      caixa(g, i === pontos.length - 1 ? OURO : i % 2 ? MADEIRA : MADEIRA_CLARA, [e, d + 0.012, e], [0, s * (y0 + y1) / 2, (z0 + z1) / 2], [s * Math.atan2(z1 - z0, y1 - y0), 0, 0]);
    }
    return { pe: [0, -0.34, 0.09], ponta: [0, 0.34, 0.09] };
  },
  cajado(g) {
    cilindro(g, MADEIRA, 0.027, 0.02, 0.72, [0, 0.03, 0]);
    for (let i = 0; i < 7; i++) caixa(g, MADEIRA_CLARA, [0.016, 0.05, 0.016], [Math.sin(i * 1.7) * 0.027, -0.2 + i * 0.075, Math.cos(i * 1.7) * 0.027], [0, 0, 0.45]);
    caixa(g, OURO, [0.065, 0.03, 0.065], [0, -0.335, 0]);
    caixa(g, OURO, [0.075, 0.035, 0.075], [0, 0.39, 0]);
    for (let i = 0; i < 3; i++) { // as garras em volta do cristal
      const p = new THREE.Group(); p.rotation.y = i * Math.PI * 2 / 3; g.add(p);
      caixa(p, OURO, [0.022, 0.09, 0.022], [0, 0.43, 0.052], [0.6, 0, 0]);
      caixa(p, OURO, [0.02, 0.08, 0.02], [0, 0.505, 0.064], [-0.3, 0, 0]);
    }
    return { pe: [0, 0.3, 0], ponta: [0, 0.52, 0] };
  },
};

export function escudoModelo() {
  const g = new THREE.Group();
  const linhas = [[0.3, 0.14], [0.31, 0.085], [0.31, 0.03], [0.3, -0.025], [0.26, -0.08], [0.19, -0.135], [0.1, -0.185]];
  for (const [l, y] of linhas) { caixa(g, OURO, [l + 0.04, 0.058, 0.035], [0, y, -0.012]); caixa(g, '#2F5FA8', [l - 0.015, 0.058, 0.03], [0, y, 0.006]); }
  caixa(g, OURO, [0.34, 0.025, 0.045], [0, 0.178, 0]);
  caixa(g, OURO, [0.032, 0.3, 0.02], [0, -0.01, 0.026]);
  caixa(g, OURO, [0.24, 0.032, 0.02], [0, 0.055, 0.026]);
  caixa(g, GEMA, [0.062, 0.062, 0.03], [0, 0.055, 0.04], [0, 0, Math.PI / 4], true);
  return g;
}
