// A mão e a arma do herói em 3D, na 1ª pessoa. Cena e câmera próprias, desenhadas por cima do mundo (a arma não entra na
// parede). No modo simples continua o desenho 2D de app.js. Os tempos são os de golpes.js: o dano entra em `corte`.
import * as THREE from '../vendor/three-0.187.0/three.module.min.js';
import * as GP from './golpes.js';
import { criarMagias, brilho, CORES_MAGIA } from './magias.js';
import { mat, peca, caixa, ARMAS, escudoModelo, ACO_CLARO, GEMA } from './pecas.js';

// ---------- as animações ----------
// Cada quadro-chave: [t (0..1), x, y (fração da meia tela), d (distância), rx (+ para trás, - para a frente), ry (torção), rz (+ para a esquerda)].
// O quadro t=0 é a pose em que a mão estiver na hora; depois do último, ela volta sozinha ao descanso. Assim um golpe emenda no outro.
export const DESCANSO = {
  espada: [0.56, -0.66, 1, -0.45, -0.5, 0.2],
  maca: [0.56, -0.62, 1, -0.4, -0.3, 0.15],
  arco: [0.5, -0.5, 1.05, -0.1, 0.75, -0.45],
  cajado: [0.54, -0.52, 1.05, -0.3, 0, 0.2],
  vara: [0.52, -0.62, 1.05, -0.75, 0, 0.3], // a pescaria na Vila
};
const DIAGONAL = { rastro: [0.3, 0.75], p: [[0.27, 0.72, -0.22, 1.05, 0.25, -0.3, -0.7], [0.45, 0.2, -0.4, 1.05, -0.55, -0.45, 0.8], [0.68, -0.3, -0.66, 1.02, -0.75, -0.6, 1.75], [1, -0.36, -0.74, 1.02, -0.7, -0.6, 1.9]] };
const REVES = { rastro: [0.28, 0.75], p: [[0.27, -0.3, -0.5, 1.05, -0.25, 0.5, 1.45], [0.45, 0.08, -0.46, 1.08, -0.65, 0.35, 0.3], [0.68, 0.58, -0.42, 1.05, -0.5, 0.4, -1.1], [1, 0.66, -0.52, 1.02, -0.45, 0.4, -1.25]] };
export const ANIMA = {
  vara: [{ p: [[0.5, 0.45, -0.4, 1.05, -0.2, 0, 0.25], [1, 0.5, -0.55, 1.05, -0.6, 0, 0.3]] }],
  espada: [DIAGONAL, REVES,
    // de cima: sobe, segura um instante e desaba no meio
    { rastro: [0.48, 0.8], p: [[0.3, 0.42, 0, 0.98, 0.6, -0.2, 0.12], [0.46, 0.4, 0.07, 0.95, 0.8, -0.2, 0.06], [0.6, 0.18, -0.34, 1.12, -0.7, -0.35, 0.45], [0.76, 0.1, -0.64, 1.1, -1.2, -0.45, 0.75], [1, 0.11, -0.62, 1.1, -1.15, -0.45, 0.72]] }],
  maca: [DIAGONAL, REVES,
    // a maça abre espaço e o escudo bate (ESCUDO_BATE)
    { p: [[0.4, 0.82, -0.95, 1, -0.2, -0.3, -0.5], [1, 0.8, -0.9, 1, -0.3, -0.3, -0.3]] }],
  // mira, puxa, solta no corte (o coice) e abaixa
  arco: [{ p: [[0.2, 0.2, -0.28, 1.05, -0.02, 0.7, -0.2], [0.42, 0.17, -0.24, 1.02, 0, 0.66, -0.16], [0.52, 0.18, -0.22, 1.08, 0.1, 0.68, -0.22], [0.75, 0.24, -0.3, 1.05, -0.1, 0.7, -0.35], [1, 0.34, -0.4, 1.05, -0.1, 0.72, -0.4]] }],
  // recua girando o corpo e dá a estocada
  cajado: [{ p: [[0.2, 0.6, -0.36, 0.95, 0.3, 0, -0.2], [0.4, 0.24, -0.4, 1.2, -1.05, 0, 0.34], [0.56, 0.23, -0.43, 1.17, -0.95, 0, 0.34], [1, 0.36, -0.5, 1.08, -0.55, 0, 0.26]] }],
};
// habilidades com movimento próprio
export const GIRO = { rastro: [0.12, 0.9], p: [[0.2, 0.74, -0.42, 1.05, -0.55, 0.4, -1.45], [0.5, 0.05, -0.44, 1.12, -0.85, 0, 0], [0.75, -0.55, -0.46, 1.05, -0.6, -0.4, 1.5], [1, -0.5, -0.64, 1.02, -0.5, -0.4, 1.55]] };
export const ERGUER = { p: [[0.3, 0.36, -0.36, 1.1, 0.15, 0, 0.3], [0.45, 0.24, -0.3, 1.1, 0.05, 0, 0.08], [0.6, 0.32, -0.32, 1.1, 0, 0, -0.1], [0.75, 0.3, -0.36, 1.1, -0.1, 0, 0.18], [1, 0.42, -0.46, 1.07, -0.25, 0, 0.22]] };
const ESCUDO_FORA = [-0.62, -1.9, 0.9, 0, 0.5, 0.2];
const ESCUDO_ALTO = [-0.34, -0.48, 0.92, -0.05, 0.22, 0.06];
const ESCUDO_BATE = { p: [[0.25, -0.62, -0.6, 0.95, 0.1, 0.75, 0.2], [0.45, -0.1, -0.3, 0.86, -0.15, -0.1, -0.08], [0.65, -0.13, -0.34, 0.88, -0.1, -0.08, -0.05], [1, -0.4, -0.8, 1, 0, 0.3, 0.1]] };

/**
 * A pose no instante k, por entre os quadros-chave: curva suave (Hermite) que não para em cada quadro, para o braço fazer
 * arcos, e que nos extremos freia sem passar do ponto. `de` é a pose de onde o golpe começou.
 */
export function curva(quadros, de, k) {
  const q = [[0, ...de], ...quadros];
  const fim = q.length - 1;
  let i = 0;
  while (i < fim - 1 && q[i + 1][0] <= k) i++;
  const a = q[i], b = q[i + 1], dt = b[0] - a[0], u = Math.min(1, Math.max(0, (k - a[0]) / dt)), u2 = u * u, u3 = u2 * u;
  const inclina = (j, c) => {
    if (j === 0 || j === fim) return 0;
    const antes = (q[j][c] - q[j - 1][c]) / (q[j][0] - q[j - 1][0]), depois = (q[j + 1][c] - q[j][c]) / (q[j + 1][0] - q[j][0]);
    return antes * depois <= 0 ? 0 : 2 * antes * depois / (antes + depois);
  };
  return de.map((_, e) => {
    const c = e + 1;
    return (2 * u3 - 3 * u2 + 1) * a[c] + (u3 - 2 * u2 + u) * dt * inclina(i, c) + (-2 * u3 + 3 * u2) * b[c] + (u3 - u2) * dt * inclina(i + 1, c);
  });
}

const LUVAS = {
  guerreiro: { dedo: '#7A5232', palma: '#6A4428', punho: '#9FA8B8', manga: '#B5402F', friso: '#E8B84A' },
  guardiao: { dedo: '#9FA8B8', palma: '#8A92A2', punho: '#E8B84A', manga: '#2F5FA8', friso: '#E8B84A' },
  arqueiro: { dedo: '#F1C9A0', palma: '#7A5232', punho: '#5C3A22', manga: '#5FA052', friso: '#3E7A3A' },
  mago: { dedo: '#F1C9A0', palma: '#EDBE92', punho: '#E8B84A', manga: '#7E5BC0', friso: '#5B3F98' },
};
/** A mão fechada em volta do cabo (que corre no eixo y, na origem). lado -1: a mão esquerda. */
function punho(c, lado = 1) {
  const g = new THREE.Group();
  caixa(g, c.palma, [0.06, 0.115, 0.062], [0.036 * lado, 0, 0.012]);
  for (let i = 0; i < 4; i++) {
    const y = 0.042 - i * 0.028;
    caixa(g, c.dedo, [0.075, 0.025, 0.036], [-0.004 * lado, y, 0.038]);
    caixa(g, c.dedo, [0.028, 0.025, 0.048], [-0.036 * lado, y, 0.004]);
  }
  caixa(g, c.dedo, [0.035, 0.065, 0.04], [0.018 * lado, 0.058, 0.032], [0, 0, 0.7 * lado]); // o polegar
  caixa(g, c.punho, [0.082, 0.09, 0.082], [0.062 * lado, -0.035, 0.02], [0, 0, -0.6 * lado]);
  return g;
}
/** O antebraço, ao longo de +z a partir do pulso. */
function antebraco(c, larga) {
  const g = new THREE.Group();
  caixa(g, c.punho, [0.1, 0.1, 0.11], [0, 0, 0.055]);
  caixa(g, c.friso, [0.115, 0.115, 0.03], [0, 0, 0.12]);
  caixa(g, c.manga, larga ? [0.17, 0.17, 0.3] : [0.115, 0.115, 0.3], [0, 0, 0.28]);
  caixa(g, c.manga, [0.14, 0.14, 0.45], [0, 0, 0.62]);
  return g;
}

/** O círculo de runas que aparece na ponta do cajado. */
function runas() {
  const c = document.createElement('canvas'); c.width = c.height = 48;
  const x = c.getContext('2d'); x.strokeStyle = x.fillStyle = '#FFFFFF'; x.lineWidth = 1.5;
  for (const r of [22, 15]) { x.beginPath(); x.arc(24, 24, r, 0, Math.PI * 2); x.stroke(); }
  x.beginPath(); for (let i = 0; i <= 6; i++) { const a = i * Math.PI * 4 / 6; x.lineTo(24 + Math.sin(a) * 15, 24 - Math.cos(a) * 15); } x.stroke();
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; x.fillRect(Math.round(23 + Math.sin(a) * 18.5), Math.round(23 - Math.cos(a) * 18.5), 2, 2); }
  const t = new THREE.CanvasTexture(c); t.magFilter = t.minFilter = THREE.NearestFilter;
  return new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: t, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, side: THREE.DoubleSide }));
}

const FOV = 50, TAN = Math.tan(FOV / 2 * Math.PI / 180), PASSOS = 48;
const LONGE = 1.15; // afasta as mãos sem mudar o lugar delas na tela: maior = mão menor
const suave = (k) => k * k * (3 - 2 * k);
const entre = (v, a, b) => Math.min(b, Math.max(a, v));

export function criarMao(classeId, arma) {
  const cena = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FOV, 2, 0.05, 10);
  const ambiente = new THREE.AmbientLight('#FFFFFF', 2), sol = new THREE.DirectionalLight('#FFFFFF', 2);
  sol.position.set(-0.6, 1, 0.8); cena.add(ambiente, sol);
  const magias = criarMagias(cena), c = LUVAS[classeId] || LUVAS.guerreiro;
  const tudo = new THREE.Group(); cena.add(tudo); // o balanço de andar e olhar vale para as duas mãos

  const tipo = ARMAS[arma] ? arma : 'espada';
  const mao = new THREE.Group(); mao.rotation.order = 'ZXY'; tudo.add(mao);
  const modelo = new THREE.Group(); mao.add(modelo);
  const { pe, ponta } = ARMAS[tipo](modelo);
  const lado = tipo === 'arco' ? -1 : 1; // o arco vai na mão esquerda, e a direita puxa a corda
  mao.add(punho(c, lado));
  const braco = antebraco(c, classeId === 'mago'); tudo.add(braco);

  // o escudo do Guardião, na mão esquerda
  let escudo = null, bracoE = null;
  if (tipo === 'maca') {
    escudo = new THREE.Group(); escudo.rotation.order = 'ZXY'; escudo.add(escudoModelo()); tudo.add(escudo);
    bracoE = antebraco(c); tudo.add(bracoE);
  }
  // o arco: corda que estica, flecha encaixada e a outra mão que puxa
  let corda = null, flecha = null, puxa = null, bracoP = null;
  if (tipo === 'arco') {
    corda = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.006, 1, 0.006), mat('#F2EEDC', true)); mao.add(m); return m; });
    flecha = new THREE.Group(); mao.add(flecha);
    caixa(flecha, '#A0703A', [0.014, 0.014, 0.44], [0, 0, -0.22]);
    peca(flecha, new THREE.ConeGeometry(0.028, 0.075, 4).rotateX(-Math.PI / 2), ACO_CLARO, [0, 0, -0.47]);
    for (const r of [0, Math.PI / 2]) caixa(flecha, GEMA, [0.05, 0.004, 0.075], [0, 0, -0.045], [0, 0, r]);
    puxa = punho(c); puxa.scale.setScalar(0.85); tudo.add(puxa);
    bracoP = antebraco(c); bracoP.scale.setScalar(0.85); tudo.add(bracoP);
  }
  // o cristal do cajado: flutua, gira e brilha; as runas aparecem no feitiço
  let cristal = null, aura = null, circulo = null;
  if (tipo === 'cajado') {
    cristal = new THREE.Group(); cristal.position.set(...ponta); modelo.add(cristal);
    peca(cristal, new THREE.OctahedronGeometry(0.052).scale(1, 1.4, 1), '#8FE8FF', [0, 0, 0], null, true);
    aura = brilho('#3AA8E0', 0.28); cristal.add(aura);
    circulo = runas(); circulo.visible = false; tudo.add(circulo);
  }

  // o rastro da lâmina: uma fita entre o pé e a ponta, que some em um instante
  const fitaPos = new Float32Array(PASSOS * 6), fitaCor = new Float32Array(PASSOS * 6), idx = [];
  for (let i = 0; i < PASSOS - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const fitaGeo = new THREE.BufferGeometry();
  fitaGeo.setAttribute('position', new THREE.BufferAttribute(fitaPos, 3)); fitaGeo.setAttribute('color', new THREE.BufferAttribute(fitaCor, 3)); fitaGeo.setIndex(idx);
  const fita = new THREE.Mesh(fitaGeo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  fita.frustumCulled = false; cena.add(fita);
  const marcas = [];
  const corRastro = new THREE.Color(tipo === 'maca' ? '#FFC870' : '#BFE4FF');

  const v = new THREE.Vector3(), w = new THREE.Vector3();
  let aspecto = 2;
  /** Põe um grupo na pose [x, y, d, rx, ry, rz], com x e y em fração da meia tela. */
  const posar = (g, [x, y, d, rx, ry, rz]) => { const f = d * LONGE; g.position.set(x * f * TAN * aspecto, y * f * TAN, -f); g.rotation.set(rx, ry, rz); };
  /** O antebraço vai do pulso (um ponto do grupo da mão) até o cotovelo, fora da tela. */
  const ligar = (b, g, lado, cx, cy) => {
    tudo.updateMatrixWorld(true);
    b.position.copy(tudo.worldToLocal(g.localToWorld(v.set(0.08 * lado, -0.055, 0.03))));
    b.lookAt(tudo.localToWorld(w.set(cx * TAN * aspecto, cy * TAN, -0.75 * LONGE)));
  };

  let pose = [...DESCANSO[tipo]], poseEscudo = [...ESCUDO_FORA];
  let golpe = null; // o golpe ou a magia em andamento
  let vistos = 0, lancados = 0, golpeAntes = -1, t = 0, angulo = null, olhar = 0, balX = 0, balY = 0, entrando = 0, cor = CORES_MAGIA.dardo;

  const marcar = (quando) => {
    tudo.updateMatrixWorld(true);
    marcas.push({ a: modelo.localToWorld(new THREE.Vector3(...pe)), b: modelo.localToWorld(new THREE.Vector3(...ponta)), t: quando });
    if (marcas.length > PASSOS) marcas.shift();
  };
  const desenharFita = () => {
    while (marcas.length && t - marcas[0].t > 0.13) marcas.shift();
    for (let i = 0; i < PASSOS; i++) {
      const m = marcas[Math.min(i, marcas.length - 1)];
      if (!m) { fitaPos.fill(0, i * 6, i * 6 + 6); fitaCor.fill(0, i * 6, i * 6 + 6); continue; }
      const k = Math.max(0, 1 - (t - m.t) / 0.13) * 0.75, { r, g, b } = corRastro;
      m.a.toArray(fitaPos, i * 6); m.b.toArray(fitaPos, i * 6 + 3);
      fitaCor.set([r * k * 0.25, g * k * 0.25, b * k * 0.25, r * k, g * k, b * k], i * 6);
    }
    fitaGeo.attributes.position.needsUpdate = fitaGeo.attributes.color.needsUpdate = true;
  };

  /** A corda do arco passa pelo ponto da flecha (z): dois fios, das pontas até ele. */
  const esticar = (z) => corda.forEach((fio, i) => {
    const s = i ? -1 : 1, dy = -s * 0.37, dz = z - 0.085;
    fio.scale.y = Math.hypot(dy, dz);
    fio.position.set(0, s * 0.37 + dy / 2, 0.085 + dz / 2);
    fio.rotation.x = Math.atan2(dz, dy);
  });

  /** Começa um golpe ou uma magia a partir da pose em que a mão está. relogio: a magia conta o próprio tempo. */
  const comecar = (anim, dura, extra = {}) => { golpe = { anim, dura, de: [...pose], deEscudo: [...poseEscudo], k: 0, solta: 0.45, soltou: -1, ...extra }; };
  /** A habilidade usada (h.lancou, do combate): algumas têm movimento próprio. */
  const habilidade = (id) => {
    const proprio = { relogio: 0 };
    if (id === 'giratorio') comecar(GIRO, 0.5, proprio);
    else if (id === 'golpeFinal') comecar(ANIMA[tipo][2] || ANIMA[tipo][0], 0.5, proprio);
    else if (id === 'golpeEscudo') comecar(ANIMA.maca[2], 0.42, { ...proprio, escudo: true });
    else if (tipo === 'cajado' && CORES_MAGIA[id]) {
      cor = CORES_MAGIA[id];
      // as que atiram dão a estocada; as outras erguem o cajado
      const atira = id === 'bolaFogo' || id === 'dardoVeneno' || id === 'relampago';
      comecar(atira ? ANIMA.cajado[0] : ERGUER, atira ? 0.45 : 0.8, { ...proprio, solta: atira ? 0.3 : 0.45, forte: true });
    }
  };

  /** Mexe tudo um quadro. h: o herói do combate; luz: a cor da luz onde ele está. */
  const passo = (dt, h, luz) => {
    t += dt;
    const bateu = h.golpe >= 0 && (h.golpes !== vistos || golpeAntes < 0 || h.golpe < golpeAntes);
    const lancou = (h.lancou?.n ?? 0) !== lancados;
    golpeAntes = h.golpe; vistos = h.golpes; lancados = h.lancou?.n ?? 0;
    if (bateu) {
      const n = Math.max(0, (h.combo || 1) - 1) % ANIMA[tipo].length, p = GP.passo(tipo, h.combo);
      cor = CORES_MAGIA.dardo;
      comecar(ANIMA[tipo][n], p.dura, { solta: p.corte, escudo: tipo === 'maca' && n === 2 });
    }
    if (lancou) habilidade(h.lancou.id);

    if (golpe) {
      // o golpe segue o relógio do combate (que para um instante no acerto)
      const k = golpe.relogio !== undefined ? Math.min(1, (golpe.relogio += dt) / golpe.dura) : h.golpe >= 0 ? Math.min(1, h.golpe / golpe.dura) : 1;
      // o rastro é amostrado várias vezes por quadro, para sair em arco e não em quinas
      const r = golpe.anim.rastro;
      if (r && k > golpe.k) for (let i = 1; i <= 6; i++) {
        const ki = golpe.k + (k - golpe.k) * i / 6;
        if (ki >= r[0] && ki <= r[1]) { posar(mao, curva(golpe.anim.p, golpe.de, ki)); marcar(t - dt * (1 - i / 6)); }
      }
      golpe.k = k;
      pose = curva(golpe.anim.p, golpe.de, k);
      if (golpe.escudo) poseEscudo = curva(ESCUDO_BATE.p, golpe.deEscudo, k);
    } else {
      const f = 1 - Math.exp(-11 * dt);
      pose = pose.map((p, i) => p + (DESCANSO[tipo][i] - p) * f);
    }
    if (escudo && !golpe?.escudo) {
      const alvo = h.escudo ? ESCUDO_ALTO : ESCUDO_FORA, f = 1 - Math.exp(-(h.escudo ? 22 : 9) * dt);
      poseEscudo = poseEscudo.map((p, i) => p + (alvo[i] - p) * f);
    }

    // respiração, passos, o atraso ao virar o olhar e a descida na esquiva
    if (angulo !== null && dt > 0) {
      const f = 1 - Math.exp(-9 * dt), dA = Math.atan2(Math.sin(h.angulo - angulo), Math.cos(h.angulo - angulo));
      balX += (entre(-dA / dt * 0.012, -0.05, 0.05) - balX) * f;
      balY += (entre(-(h.olhar - olhar) / dt * 0.012, -0.04, 0.04) - balY) * f;
    }
    angulo = h.angulo; olhar = h.olhar;
    entrando = Math.min(1, entrando + dt * 3);
    const anda = h.andando && !golpe ? 1 : 0;
    tudo.position.set(balX + Math.sin(h.passo) * 0.016 * anda,
      balY + Math.sin(t * 1.9) * 0.006 - Math.abs(Math.cos(h.passo)) * 0.022 * anda - (1 - suave(entrando)) * 0.5 - (h.esquiva ? 0.09 : 0), 0);

    posar(mao, pose);
    ligar(braco, mao, lado, lado > 0 ? pose[0] * 0.45 + 0.7 : pose[0] - 0.3, pose[1] * 0.35 - 1.35);
    if (escudo) {
      escudo.visible = bracoE.visible = poseEscudo[1] > -1.6;
      posar(escudo, poseEscudo);
      ligar(bracoE, escudo, -1, poseEscudo[0] * 0.5 - 0.7, -1.6);
    }
    // o instante em que a flecha ou a magia sai
    const saiu = golpe && golpe.k >= golpe.solta;
    const primeiro = saiu && golpe.soltou < 0;
    if (saiu) golpe.soltou = primeiro ? 0 : golpe.soltou + dt;
    if (corda) {
      const k = golpe ? golpe.k : -1;
      const puxado = golpe && !saiu ? suave(entre((k - 0.08) / (golpe.solta - 0.14), 0, 1)) : 0;
      const treme = saiu ? Math.sin(golpe.soltou * 90) * 0.03 * Math.max(0, 1 - golpe.soltou * 6) : 0;
      const z = 0.085 + puxado * 0.24 + treme;
      esticar(z);
      flecha.position.z = z;
      flecha.visible = !saiu || k > 0.8;
      puxa.visible = bracoP.visible = !!golpe && k >= 0.02 && k < 0.7;
      if (puxa.visible) {
        tudo.updateMatrixWorld(true);
        puxa.position.copy(tudo.worldToLocal(mao.localToWorld(v.set(0.012, 0, z + 0.02 + (saiu ? 0.07 : 0)))));
        puxa.rotation.set(0.3, 0, 0.9);
        ligar(bracoP, puxa, 1, 1.35, -1.1);
      }
    }
    if (cristal) {
      cristal.rotation.y = t * 1.6;
      cristal.position.y = ponta[1] + Math.sin(t * 2.6) * 0.008;
      const carga = golpe ? (saiu ? Math.max(0, 1 - (golpe.k - golpe.solta) * 2.2) : golpe.k / golpe.solta) : 0;
      aura.material.color.set(golpe ? cor[1] : '#3AA8E0');
      aura.scale.setScalar(0.26 + Math.sin(t * 3) * 0.02 + carga * (golpe?.forte ? 0.55 : 0.34));
      tudo.updateMatrixWorld(true);
      const q = cristal.getWorldPosition(w);
      circulo.visible = carga > 0.05;
      circulo.position.copy(tudo.worldToLocal(v.copy(q))); circulo.position.z += 0.02;
      circulo.rotation.z = t * 4;
      circulo.scale.setScalar(carga * (golpe?.forte ? 0.42 : 0.27));
      circulo.material.color.set(cor[1]); circulo.material.opacity = Math.min(1, carga * 1.4);
      if (!golpe && Math.random() < dt * 6) magias.faisca(q.x + (Math.random() - 0.5) * 0.1, q.y, q.z, 0, 0.09, 0, '#8FE8FF', 0.01, 0.8);
      if (golpe && !saiu) for (let i = 0; i < 3; i++) { // a energia puxada para o cristal
        const a = Math.random() * Math.PI * 2, r = 0.12 + Math.random() * 0.1, ex = Math.cos(a) * r, ey = Math.sin(a) * r;
        magias.faisca(q.x + ex, q.y + ey, q.z, -ex * 6, -ey * 6, 0, cor[i % 2], 0.012, 0.16);
      }
      if (primeiro) {
        magias.estouro(q.x, q.y, q.z, cor, golpe.forte ? 40 : 18, golpe.forte ? 0.9 : 0.6, 0.016, 0.4, 0.4);
        magias.clarao(q.x, q.y, q.z, cor[1], golpe.forte ? 0.7 : 0.4);
      }
    }
    if (golpe && golpe.k >= 1) golpe = null;

    desenharFita();
    magias.passo(dt);
    ambiente.color.setRGB(...luz.map((l) => entre(0.15 + l * 0.85, 0.3, 1.2)));
    sol.color.copy(ambiente.color);
  };

  /** Por cima do mundo já desenhado, com a profundidade limpa. */
  const desenhar = (renderer, asp) => {
    if (camera.aspect !== asp) { camera.aspect = aspecto = asp; camera.updateProjectionMatrix(); }
    renderer.autoClear = false; renderer.clearDepth();
    renderer.render(cena, camera);
    renderer.autoClear = true;
  };

  /** Solta da placa de vídeo as peças desta mão (trocou de ala). */
  const liberar = () => cena.traverse((o) => { if (!o.isSprite) o.geometry?.dispose(); });

  /** Onde a ponta está na tela desta mão (-1 a 1), para a linha da pescaria sair dela. */
  const naTela = () => { tudo.updateMatrixWorld(true); camera.updateMatrixWorld(); return modelo.localToWorld(new THREE.Vector3(...ponta)).project(camera); };

  return { passo, desenhar, liberar, ponta: naTela };
}
