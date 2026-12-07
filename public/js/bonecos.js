// Os amigos em 3D: bonecos de blocos (cabeça, corpo, braços e pernas) com pixel art, para ver de qualquer lado para
// onde cada um olha. Um desenho chapado sempre virado para a câmera não mostrava isso (prévia: prototipos/herois.html).
// criarBoneco(classe) devolve um THREE.Group com anda(t, v), golpe(p) e tingir(r, g, b); a frente é +z.
import * as THREE from '../vendor/three-0.187.0/three.module.min.js';

const BASE = { s: '#F1C9A0', k: '#1B1830', m: '#A0563F', b: '#3A2A22', w: '#E8E8F0', y: '#E8B84A', n: '#7A5232' };
// H: elmo, capuz ou cabelo; T e t: roupa clara e escura; L: calça (as mesmas cores dos desenhos de arte.HEROIS)
const CLASSES = {
  guerreiro: { H: '#9FA8B8', T: '#B5402F', t: '#7A2A1E', L: '#6B6F7A', cabeca: 'elmo', arma: 'espada' },
  guardiao: { H: '#E8B84A', T: '#2F5FA8', t: '#1F3F78', L: '#6B6F7A', cabeca: 'elmo', arma: 'maca' },
  arqueiro: { H: '#3E7A3A', T: '#5FA052', t: '#3E7A3A', L: '#7A5232', cabeca: 'capuz', arma: 'arco' },
  mago: { H: '#D8D8E8', T: '#7E5BC0', t: '#5B3F98', L: '#5B3F98', cabeca: 'barba', arma: 'cajado', chapeu: '#5B3F98' },
};
const CABECAS = {
  elmo: {
    frente: ['HHHHHHHH', 'HHHHHHHH', 'HssssssH', 'HskssksH', 'HssssssH', 'HssmmssH', 'HssssssH', 'HHssssHH'],
    lado: ['HHHHHHHH', 'HHHHHHHH', 'sHHHHHHH', 'ksHHHHHH', 'ssHHHHHH', 'ssHHHHHH', 'ssHHHHHH', 'sHHHHHHH'],
    costas: Array(8).fill('HHHHHHHH'),
  },
  capuz: {
    frente: ['HHHHHHHH', 'HHHHHHHH', 'HHssssHH', 'HskssksH', 'HssssssH', 'HssmmssH', 'HHssssHH', 'HHHHHHHH'],
    lado: ['HHHHHHHH', 'HHHHHHHH', 'HHHHHHHH', 'sHHHHHHH', 'sHHHHHHH', 'sHHHHHHH', 'HHHHHHHH', 'HHHHHHHH'],
    costas: Array(8).fill('HHHHHHHH'),
  },
  barba: { // o mago: cabelo e barba brancos (o chapéu é uma peça à parte)
    frente: ['HHHHHHHH', 'HssssssH', 'HskssksH', 'HssssssH', 'HHHmmHHH', 'HHHHHHHH', '.HHHHHH.', '..HHHH..'],
    lado: ['HHHHHHHH', 'sHHHHHHH', 'ksHHHHHH', 'ssHHHHHH', 'HHHHHHHH', 'HHHHHHHH', 'HHHHHHH.', 'HHHHHH..'],
    costas: Array(8).fill('HHHHHHHH'),
  },
};
const PEITO = {
  elmo: ['TTTTTTTT', 'TTwTTwTT', 'TTTwwTTT', 'TTTTTTTT', 'nnnyynnn', 'TTTTTTTT'],
  capuz: ['TTTnTTTT', 'TTTTnTTT', 'TTTTTnTT', 'TTTTTTnT', 'nnnyynnn', 'TTTTTTTT'],
  barba: ['TTTwwTTT', 'TTTwwTTT', 'TTTyyTTT', 'TTTwwTTT', 'tttyyttt', 'TTTTTTTT'],
};

const cache = new Map();
/** Pixel art (linhas de letras) em textura, guardada por desenho e cores. */
function pix(rows, pal) {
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
const espelhar = (rows) => rows.map((l) => [...l].reverse().join(''));

export function criarBoneco(classe) {
  const C = CLASSES[classe] || CLASSES.guerreiro, P = { ...BASE, ...C }, cab = CABECAS[C.cabeca];
  const mats = [];
  // tudo com textura (mesmo as peças lisas), para a luz da sala tingir pela cor do material
  const mat = (rows) => { const m = new THREE.MeshBasicMaterial({ map: pix(rows, P), transparent: rows.some((l) => l.includes('.')), alphaTest: 0.5 }); mats.push(m); return m; };
  const liso = (letra) => mat([letra]);
  const caixa = (l, a, p, faces) => new THREE.Mesh(new THREE.BoxGeometry(l, a, p), faces);
  const corpo = new THREE.Group(); corpo.scale.setScalar(0.72);

  // faces da caixa na ordem do three.js: +x, -x, +y, -y, +z (frente), -z (costas). No +x a frente fica à esquerda da textura.
  const cabeca = caixa(0.42, 0.42, 0.42, [mat(cab.lado), mat(espelhar(cab.lado)), liso('H'), liso('s'), mat(cab.frente), mat(cab.costas)]);
  cabeca.position.y = 1.12; corpo.add(cabeca);
  if (C.chapeu) { // o chapéu pontudo do mago, meio torto
    P.C = C.chapeu;
    const aba = caixa(0.56, 0.06, 0.56, liso('C')); aba.position.y = 1.36;
    const copa = caixa(0.32, 0.26, 0.32, liso('C')); copa.position.y = 1.52;
    const ponta = caixa(0.16, 0.18, 0.16, liso('C')); ponta.position.set(0.04, 1.72, -0.04); ponta.rotation.z = -0.3;
    corpo.add(aba, copa, ponta);
  }
  const tronco = caixa(0.42, 0.5, 0.22, [liso('T'), liso('T'), liso('T'), liso('T'), mat(PEITO[C.cabeca]), liso('T')]);
  tronco.position.y = 0.66; corpo.add(tronco);
  const membro = (larg, alt, rows, x, y) => {
    const piv = new THREE.Group(); piv.position.set(x, y, 0);
    const m = caixa(larg, alt, larg, mat(rows)); m.position.y = -alt / 2; piv.add(m);
    corpo.add(piv); return piv;
  };
  const braco = ['TTTT', 'TTTT', 'TTTT', 'tttt', 'TTTT', 'TTTT', 'ssss', 'ssss'], perna = ['LLLL', 'LLLL', 'LLLL', 'LLLL', 'bbbb', 'bbbb'];
  const bracoE = membro(0.16, 0.48, braco, -0.29, 0.9), bracoD = membro(0.16, 0.48, braco, 0.29, 0.9);
  const pernaE = membro(0.18, 0.42, perna, -0.11, 0.42), pernaD = membro(0.18, 0.42, perna, 0.11, 0.42);

  // a arma na mão direita (e o escudo do Guardião, a aljava do Arqueiro)
  const naMao = (obj, piv = bracoD) => { obj.position.y -= 0.46; piv.add(obj); };
  if (C.arma === 'espada') {
    const lamina = caixa(0.05, 0.62, 0.1, liso('w')); lamina.position.set(0, 0, 0.36); lamina.rotation.x = Math.PI / 2;
    const guarda = caixa(0.2, 0.05, 0.05, liso('y')); guarda.position.z = 0.07;
    const g = new THREE.Group(); g.add(lamina, guarda); naMao(g);
  }
  if (C.arma === 'maca') {
    const cabo = caixa(0.05, 0.05, 0.4, liso('n')); cabo.position.z = 0.18;
    const bola = caixa(0.16, 0.16, 0.16, liso('L')); bola.position.z = 0.42;
    const g = new THREE.Group(); g.add(cabo, bola); naMao(g);
    const escudo = caixa(0.06, 0.4, 0.34, [liso('y'), mat(['TTTT', 'TyyT', 'TyyT', 'TTTT']), liso('y'), liso('y'), liso('y'), liso('y')]);
    escudo.position.set(-0.12, 0.2, 0.04); naMao(escudo, bracoE);
  }
  if (C.arma === 'arco') {
    const g = new THREE.Group();
    for (const [y, z, r] of [[0.22, 0.08, -0.5], [0, 0.12, 0], [-0.22, 0.08, 0.5]]) { const p = caixa(0.04, 0.24, 0.04, liso('n')); p.position.set(0, y, z); p.rotation.x = r; g.add(p); }
    const corda = caixa(0.01, 0.62, 0.01, liso('w')); corda.position.z = -0.02; g.add(corda);
    naMao(g, bracoE);
    const aljava = caixa(0.14, 0.4, 0.12, liso('n')); aljava.position.set(0.1, 0.72, -0.18); aljava.rotation.z = 0.35; corpo.add(aljava);
  }
  if (C.arma === 'cajado') {
    const vara = caixa(0.05, 0.05, 0.9, liso('n')); vara.position.z = 0.2;
    P.G = '#6FE0FF'; const gema = caixa(0.13, 0.13, 0.13, liso('G')); gema.position.z = 0.68;
    const g = new THREE.Group(); g.add(vara, gema); naMao(g);
  }

  const boneco = new THREE.Group(); boneco.add(corpo);
  let golpeP = 0;
  /** Andando (v de 0 a 1): braços e pernas balançam. */
  boneco.anda = (t, v) => {
    const a = Math.sin(t * 9) * 0.6 * v;
    pernaE.rotation.x = -a; pernaD.rotation.x = a;
    bracoE.rotation.x = a * (C.arma === 'arco' ? 0.3 : 1) - (C.arma === 'arco' ? 0.6 : 0);
    bracoD.rotation.x = -a * 0.5 - 0.3 - golpeP * 1.4;
  };
  /** Golpe (p de 1 a 0): o braço da arma desce para a frente. */
  boneco.golpe = (p) => { golpeP = Math.max(0, Math.sin(p * Math.PI)); };
  boneco.tingir = (r, g, b) => { for (const m of mats) m.color.setRGB(r, g, b); };
  boneco.altura = (C.chapeu ? 1.8 : 1.33) * 0.72; // onde fica o nome em cima dele
  return boneco;
}
