// Monta uma ala (o JSON de api/ala) em 3D. Uma casa = 1 unidade; x do mapa = x, y do mapa = z, altura = y.
// A luz é pintada nos vértices (luz de fundo da sala + tochas e velas), sem luz de verdade do three.js.
import * as THREE from '../vendor/three-0.187.0/three.module.min.js';
import * as arte from './arte.js';
import { modo, criarMonstro3d } from './monstros3d.js';
import { criarObjeto3d, GENTE_NOMES } from './objetos3d.js';
import { criarGente3d } from './gente3d.js';
import { criarObjetoDetalhado3d } from './objetos-detalhados3d.js';
import { criarMagias } from './magias.js';
import { montarVila, retangulos, dentroDe, retanguloEm } from './vila3d.js';

// K (portão com chave) e S (passagem secreta) são chão no desenho, mas começam fechados: cada um vira
// uma peça separada (grade ou "tampão" de parede) que some quando abre (abrir(x, y)).
const CHAO = '.r,12345678DKSX';
const OCUPA = ['bau', 'mesa', 'mesa-longa', 'barril', 'caixa', 'armario', 'cama', 'bigorna', 'forno', 'caldeirao', 'balcao',
  'barraca', 'piano', 'trono', 'fonte', 'poco', 'estatua-rei', 'estatua-leao', 'pedestal', 'arvore', 'feno', 'carrinho', 'globo', 'atril', 'telescopio', 'braseiro', 'aquario', 'livro-monstros', 'livro-pets'];
const FOGO = [1.2, 0.95, 0.65];
const TINTAS = { quente: [1.15, 1, 0.85], fria: [0.85, 0.95, 1.15], neutra: [1, 1, 1] };
// decorações sem desenho em arte.SPRITES simplesmente não aparecem (o teste das alas não depende disso)
// o que balança com o vento (só a céu aberto): quanto a ponta se move, em fração da altura do desenho
const VENTO = { arvore: 0.05, arbusto: 0.07, flores: 0.14, 'vaso-flor': 0.05, feno: 0.03, lencol: 0.08, cogumelos: 0.04 };
const vento = { value: 0 }; // o tempo, o mesmo para todos (animar)
/** Entorta o sprite com o vento: a base fica parada e o topo vai e volta (o pendurado, ao contrário); cada um no seu tempo, pela posição. */
const comVento = (mat, forca, pendurado) => {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.vento = vento; sh.uniforms.forca = { value: forca };
    sh.vertexShader = 'uniform float vento;\nuniform float forca;\n' + sh.vertexShader.replace('vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;', `vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
      float fase = modelMatrix[ 3 ].x * 0.9 + modelMatrix[ 3 ].z * 0.6;
      float alto = ${pendurado ? '0.5 - position.y' : 'position.y + 0.5'};
      alignedPosition.x += sin( vento * 1.7 + fase ) * ( 0.65 + 0.35 * sin( vento * 0.31 + fase * 0.2 ) ) * forca * alto * alto * scale.y;`);
  };
  mat.customProgramCacheKey = () => 'vento' + (pendurado ? 'p' : '');
};
const LUZ_DE_DECOR = { forno: [3.2, 1.1], vela: [2, 0.6], candelabro: [2.6, 0.8], lustre: [4, 1.1], braseiro: [3.4, 1.3], lampiao: [2.6, 0.8] };

/** mipmap: paredes, pisos e céu sim; sprites não (de longe o contorno sumiria). */
export function textura(canvas, mipmap = true) {
  const t = new THREE.CanvasTexture(canvas);
  // de perto, pixel duro (Nearest); de longe, a média das versões reduzidas, senão o piso "ferve" ao andar
  t.magFilter = THREE.NearestFilter;
  t.minFilter = mipmap ? THREE.NearestMipmapLinearFilter : THREE.NearestFilter;
  t.generateMipmaps = mipmap;
  t.anisotropy = 16; // pisos vistos de lado continuam nítidos (o three limita ao que a placa aceita)
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (canvas.repete) t.repeat.x = canvas.repete;
  t.colorSpace = THREE.NoColorSpace; // as contas de luz são feitas direto nas cores, como na referência
  return t;
}

const numero = (s, padrao) => { const n = parseFloat(String(s ?? '').replace(',', '.')); return Number.isFinite(n) ? n : padrao; };

/** A hora da Vila agora: 'dia', 'entardecer' ou 'noite' (a mesma conta de Mundo::hora no servidor). */
export const horaDe = (dia, agora = Date.now()) => { const k = (agora / 1000 % dia.ciclo) / dia.ciclo; return k < dia.entardecer ? 'dia' : k < dia.noite ? 'entardecer' : 'noite'; };
/**
 * Dia e noite na Vila (marco 21): pela hora do relógio (tabelas.dia, igual para todos), troca o céu e a luz das salas a céu aberto
 * da Vila antes de montar, e anota a hora em ala.info.hora ('dia', 'entardecer' ou 'noite'). As outras alas ficam como estão.
 */
export function naHora(ala, dia, agora = Date.now()) {
  if (ala.numero !== 0 || !dia) return ala;
  const hora = horaDe(dia, agora);
  ala.info.hora = hora;
  if (hora === 'dia') return ala;
  for (const s of ala.salas) {
    if (s.props.teto !== 'ceu') continue;
    const quente = String(s.props.luz || '').startsWith('quente');
    s.props.ceu = hora;
    s.props.luz = hora === 'noite' ? (quente ? 'quente:.6' : 'fria:.62') : 'quente:.8';
    s.props.nevoa = hora === 'noite' ? '#1A2238:.03' : '#E8B894:.025';
  }
  return ala;
}

export function montarAla(ala) {
  const casa = (x, y) => (ala.grade[y] ?? '')[x] ?? '#';
  const salas = Object.fromEntries(ala.salas.map((s) => [s.letra, s]));
  const salaDe = (x, y) => salas[(ala.salaDe[y] ?? '')[x]] ?? null;
  const props = (x, y) => salaDe(x, y)?.props ?? {};
  // grade G que uma alavanca abre: é um portão (fechado até abrir), não uma grade fixa
  const portaoG = new Set(ala.objetos.filter((o) => o.tipo === 'alavanca').map((o) => String(o.props.abre)).filter((xy) => casa(...xy.split(',').map(Number)) === 'G'));
  const aberto = (x, y) => CHAO.includes(casa(x, y)) || casa(x, y) === 'C' || portaoG.has(`${x},${y}`);
  const alturaNum = (x, y) => (/[1-8]/.test(casa(x, y)) ? +casa(x, y) * 0.25 : 0);
  // a porta da ala fica na altura do chão vizinho (a mesma regra de Ala::alturaChao)
  const alturaChao = (x, y) => (casa(x, y) === 'X' ? Math.max(0, ...[[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => alturaNum(x + dx, y + dy))) : alturaNum(x, y));
  const partes = (v, padrao) => String(v || padrao).split(':');
  const tetoDe = (x, y) => {
    const p = props(x, y);
    if (p.teto === 'ceu') return null;
    const [tipo, altura] = partes(p.teto, 'vigas:2');
    return { tipo, altura: numero(altura, 2) };
  };
  const ambDe = (x, y) => { const [tipo, v] = partes(props(Math.floor(x), Math.floor(y)).luz, 'neutra:.8'); return { amb: numero(v, 0.8), tinta: TINTAS[tipo] ?? TINTAS.neutra }; };

  // ---------- luzes: tochas nas paredes, decorações que brilham e objetos "luz" ----------
  const luzes = [];
  const tochas = [];
  const VIZ = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  // lareiras (F): fogo e luz; a que fica do lado de uma passagem aberta por alavanca apaga, então não ganha luz fixa no chão
  const alvosAlavanca = new Set(ala.objetos.filter((o) => o.tipo === 'alavanca').map((o) => String(o.props.abre)));
  const apagavel = (x, y) => VIZ.some(([dx, dy]) => alvosAlavanca.has(`${x + dx},${y + dy}`));
  const apagadas = new Set();
  for (let y = 0; y < ala.altura; y++) for (let x = 0; x < ala.largura; x++) {
    if (casa(x, y) !== 'F' || apagavel(x, y)) continue;
    for (const [dx, dy] of VIZ) if (aberto(x + dx, y + dy)) luzes.push([x + 0.5 + dx * 0.7, y + 0.5 + dy * 0.7, 3.6, 1.2]);
  }
  for (let y = 0; y < ala.altura; y++) for (let x = 0; x < ala.largura; x++) {
    if (casa(x, y) !== 't') continue;
    for (const [dx, dy] of VIZ) if (aberto(x + dx, y + dy)) {
      const px = x + 0.5 + dx * 0.62, pz = y + 0.5 + dy * 0.62;
      luzes.push([px, pz, 3.2, 1]);
      tochas.push([px, pz, alturaChao(x + dx, y + dy)]);
    }
  }
  // à noite as janelas das casas ficam acesas e jogam um brilho quente na rua
  const noiteNaVila = ala.info.hora === 'noite';
  if (noiteNaVila) for (let y = 0; y < ala.altura; y++) for (let x = 0; x < ala.largura; x++) {
    if (!'wW'.includes(casa(x, y))) continue;
    for (const [dx, dy] of VIZ) if (aberto(x + dx, y + dy) && !tetoDe(x + dx, y + dy)) luzes.push([x + 0.5 + dx * 0.7, y + 0.5 + dy * 0.7, 2, 0.45]);
  }
  for (const o of ala.objetos) {
    if (o.tipo === 'decor' && LUZ_DE_DECOR[o.nome]) luzes.push([o.x + (o.x % 1 ? 0 : 0.5), o.y + (o.y % 1 ? 0 : 0.5), ...LUZ_DE_DECOR[o.nome]]);
    if (o.tipo === 'santuario') luzes.push([o.x + 0.5, o.y + 0.5, 3, 0.9]);
    if (o.tipo === 'luz') {
      const cor = ala.numero === 0 && o.props.cor ? [1, 3, 5].map((i) => parseInt(o.props.cor.slice(i, i + 2), 16) / 255 * 1.2) : undefined;
      luzes.push([o.x + 0.5, o.y + 0.5, numero(o.props.raio, 3), numero(o.props.forca, 1), cor]);
    }
  }
  /** Multiplicador de cor num ponto do chão: luz de fundo da sala + fogo das luzes próximas. */
  const luzEm = (x, z) => {
    const { amb, tinta } = ambDe(x, z);
    const soma = [0, 0, 0];
    for (const [lx, lz, r, f, cor = FOGO] of luzes) { const d = Math.hypot(x - lx, z - lz); if (d < r) { const k = 1 - d / r; for (let i = 0; i < 3; i++) soma[i] += f * k * k * cor[i]; } }
    const dia = amb >= 1 ? 0.25 : 1; // de dia, a céu aberto, o fogo quase não aparece
    return soma.map((s, i) => amb * tinta[i] + s * dia);
  };

  // ---------- lotes: uma malha por textura ----------
  const texturas = new Map();
  const tex = (chave, fazer) => { if (!texturas.has(chave)) texturas.set(chave, textura(fazer())); return texturas.get(chave); };
  const lotes = new Map();
  const lote = (chave, fazer, transparente = false) => {
    if (!lotes.has(chave)) lotes.set(chave, { tex: tex(chave, fazer), transparente, pos: [], uv: [], cor: [] });
    return lotes.get(chave);
  };
  /** Quadrilátero p0..p3 (em volta), com uv e a luz medida num ponto à frente de cada vértice. */
  const quad = (l, pts, uvs, luzDe) => {
    const cores = pts.map(luzDe);
    for (const i of [0, 1, 2, 0, 2, 3]) { l.pos.push(...pts[i]); l.uv.push(...uvs[i]); l.cor.push(...cores[i]); }
  };

  const texParede = (x, y) => { const [tipo, cor] = partes(props(Math.max(0, Math.min(ala.largura - 1, x)), Math.max(0, Math.min(ala.altura - 1, y))).parede, 'tijolo'); return ['parede:' + tipo + (cor || ''), () => arte.parede(tipo, cor)]; };

  /**
   * Face vertical na borda entre a casa aberta (fx, fy) e a vizinha na direção (dx, dy), de y0 a y1.
   * u corre ao longo da face (coordenada do mundo, para a textura emendar), v sobe com a altura.
   */
  const face = (l, fx, fy, dx, dy, y0, y1, { u0 = 0, u1 = 1, v0, v1, recuo = 0, passos = 0.5, luz } = {}) => {
    const bx = fx + 0.5 + dx * (0.5 - recuo), bz = fy + 0.5 + dy * (0.5 - recuo); // centro da borda
    const tx = -dy, tz = dx; // tangente ao longo da face
    const luzDe = ([x, , z]) => luz ?? luzEm(x - dx * 0.25, z - dy * 0.25);
    const usarMundo = v0 === undefined;
    for (let ya = y0; ya < y1 - 1e-6; ya += passos) {
      const yb = Math.min(y1, ya + passos);
      const a = [bx + tx * (u0 - 0.5), ya, bz + tz * (u0 - 0.5)], b = [bx + tx * (u1 - 0.5), ya, bz + tz * (u1 - 0.5)];
      const c = [b[0], yb, b[2]], d = [a[0], yb, a[2]];
      const va = usarMundo ? ya : v0 + (v1 - v0) * (ya - y0) / (y1 - y0), vb = usarMundo ? yb : v0 + (v1 - v0) * (yb - y0) / (y1 - y0);
      const ua = usarMundo ? (dx !== 0 ? a[2] : a[0]) : u0, ub = usarMundo ? (dx !== 0 ? b[2] : b[0]) : u1;
      quad(l, [a, b, c, d], [[ua, va], [ub, va], [ub, vb], [ua, vb]], luzDe);
    }
  };

  // a janela mostra o céu da hora; à noite, vista da rua, está acesa
  const CEUS = { dia: ['#6FBCEB', '#D8F2FF'], entardecer: ['#6B4A8E', '#F2A078'], noite: ['#141838', '#3B3A6A'] };
  const janela = (deFora, moldura) => {
    const acesa = deFora && noiteNaVila, cores = acesa ? ['#FFE08A', '#FF9A3A'] : CEUS[ala.info.hora] ?? CEUS.dia;
    return [`janela:${moldura}${acesa ? ':acesa' : ''}`, () => arte.janela(...cores, moldura), acesa ? [1.1, 1.1, 1.1] : undefined];
  };
  const ENFEITES = {
    B: [0.55, 1.45, (x, y) => { const p = props(x, y); return ['estandarte' + (p.estandarte || ''), () => arte.estandarte(p.estandarte)]; }],
    P: [0.72, 1.42, (x, y) => { const temas = partes(props(x, y).quadros, 'paisagem')[0].split(','); const t = arte.TEMAS_QUADRO.includes(temas[(x * 7 + y * 3) % temas.length]) ? temas[(x * 7 + y * 3) % temas.length] : arte.TEMAS_QUADRO[(x + y) % 3]; return ['quadro:' + t, () => arte.quadro(t)]; }],
    W: [0.6, 1.5, (x, y, deFora) => janela(deFora, '#D8C4A2')],
    w: [0.6, 1.5, (x, y, deFora) => janela(deFora, '#5A3A22')],
    d: [0, 1.25, () => ['porta-fechada', () => arte.portaFechada()]],
    V: [0.6, 1.5, () => ['vitral', () => arte.janela('#8E6BD0', '#F28CA6', '#E8B84A')]],
    E: [0.4, 1.6, () => ['espelho', () => arte.janela('#A8B8D0', '#E8F0FF', '#C9CED6')]],
    F: [0, 1.1, (x, y) => ['lareira:' + x + ',' + y, () => arte.lareira(!apagadas.has(`${x},${y}`))]],
  };

  // ---------- alturas: cada casa tem um "topo sólido" (onde para o que está em cima dela) ----------
  const L = ala.largura, A = ala.altura;
  const BAIXO = { H: 1, '~': -0.15, o: -1.5 };       // cerca viva, água e buraco: dá para ver por cima
  const ehAlto = (x, y) => !aberto(x, y) && !(casa(x, y) in BAIXO) && casa(x, y) !== 'G';
  const naBorda = (x, y) => x <= 0 || y <= 0 || x >= L - 1 || y >= A - 1;
  /** Altura de uma parede vista a céu aberto: muralha da borda 3, muralha baixa de dentro 1,6, casa 2,5 (ou o teto de dentro). */
  // debaixo de telhado todo bloco tem a mesma altura (3, ou a do retângulo), para o beiral assentar certo; torres, 4
  const telhados = retangulos(ala.info.telhados), torres = retangulos(ala.info.torres), telheiros = retangulos(ala.info.telheiros);
  const alturaCeu = (x, y) => {
    const torre = retanguloEm(torres, x, y), telhado = retanguloEm(telhados, x, y);
    if (torre) return torre.h ?? 4;
    if (telhado) return telhado.h ?? 3;
    const c = casa(x, y);
    const muralha = c === 'T' || ('BtPWVES'.includes(c) && VIZ.some(([dx, dy]) => casa(x + dx, y + dy) === 'T'));
    if (naBorda(x, y) || x < 0 || y < 0 || x >= L || y >= A) return muralha || x < 0 || y < 0 || x >= L || y >= A ? 3 : 2.5;
    if (muralha) return 1.6;
    let h = 2.5;
    for (const [dx, dy] of VIZ) { const t = aberto(x + dx, y + dy) && tetoDe(x + dx, y + dy); if (t) h = Math.max(h, t.altura); }
    return h;
  };
  const topoSolido = (x, y) => aberto(x, y) ? alturaChao(x, y) : casa(x, y) in BAIXO ? BAIXO[casa(x, y)] : casa(x, y) === 'G' ? 0 : alturaCeu(x, y);
  const ehMuralha = (x, y) => casa(x, y) === 'T';
  /** Textura de uma casa que não é chão: a parede da sala dela (assim a casa tem madeira por dentro e por fora), ou a cerca. */
  const ENXAIMEL = ['enxaimel', () => arte.enxaimel(), false];
  /** Parede de casa da Vila (h, w, d; ou a janela e a porta dela): enxaimel na rua, a parede da sala por dentro. */
  const deCasa = (x, y) => 'hwd'.includes(casa(x, y)) || ('WD'.includes(casa(x, y)) && VIZ.some(([dx, dy]) => casa(x + dx, y + dy) === 'h'));
  const texDe = (x, y) => {
    if (deCasa(x, y)) return ENXAIMEL;
    if (casa(x, y) === 'L') return ['estante', () => arte.estante(), false];
    if (casa(x, y) === 'H') { const tipo = props(x, y).cerca || 'viva'; return ['cerca:' + tipo, () => arte.cerca(tipo), tipo !== 'viva']; }
    return [...texParede(x, y), false];
  };
  // cerca vazada (madeira, ferro): uma fileira só, no meio da casa
  const vazada = (x, y) => casa(x, y) === 'H' && texDe(x, y)[2];
  /** Um vão de uma casa na cerca: cerca vazada dos dois lados, na horizontal (dx) ou na vertical (dy). */
  const vao = (x, y, dx, dy) => aberto(x, y) && vazada(x - dx, y - dy) && vazada(x + dx, y + dy);
  const tampa = (x, y, h, [k, f, transp], escuro = 0.8) => quad(lote(k, f, transp), [[x, h, y], [x + 1, h, y], [x + 1, h, y + 1], [x, h, y + 1]],
    [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]], ([vx, , vz]) => luzEm(vx * 0.98 + (x + 0.5) * 0.02, vz * 0.98 + (y + 0.5) * 0.02).map((k2) => k2 * escuro));
  let temCeu = false;

  const colunas = [], grades = [];
  for (let y = 0; y < A; y++) for (let x = 0; x < L; x++) {
    const c = casa(x, y);
    if (ehAlto(x, y)) {
      // por cima de uma parede só se vê a céu aberto: tampa, e ameias na muralha
      // na Vila, todo bloco tem tampa (e a muralha em toda ala): um bloco alto aparece por trás de um mais baixo
      const aoCeu = ala.numero === 0 || ehMuralha(x, y) || VIZ.some(([dx, dy]) => !ehAlto(x + dx, y + dy) && !tetoDe(x + dx, y + dy));
      if (!aoCeu) continue;
      const h = alturaCeu(x, y), t = texDe(x, y);
      tampa(x, y, h, t);
      // o degrau entre duas paredes de alturas diferentes (fora do mapa não conta)
      for (const [dx, dy] of VIZ) {
        const nx = x + dx, ny = y + dy;
        if (nx >= 0 && ny >= 0 && nx < L && ny < A && ehAlto(nx, ny) && alturaCeu(nx, ny) < h) face(lote(t[0], t[1]), nx, ny, -dx, -dy, alturaCeu(nx, ny), h);
      }
      if (ehMuralha(x, y) && (x + y) % 2 === 0) {
        const ameia = h + 0.35;
        for (const [dx, dy] of VIZ) face(lote(t[0], t[1]), x + dx, y + dy, -dx, -dy, h, ameia);
        tampa(x, y, ameia, t);
      }
      continue;
    }
    const h = vazada(x, y) ? 0 : topoSolido(x, y), teto = tetoDe(x, y), p = props(x, y);
    if (!teto) temCeu = true;
    // a luz de um canto é medida um pouco para dentro da casa, para não cair na sala (ou parede) vizinha
    const dentro = ([vx, , vz]) => [vx + (x + 0.5 - vx) * 0.04, vz + (y + 0.5 - vz) * 0.04];

    if (aberto(x, y) || c === 'G') {
      // chão (ou tapete, com borda só onde o tapete acaba)
      let lc, porCasa = false;
      if (c === 'r') {
        const [cor, franja] = partes(p.tapete, '#7E3A8E:#E8B84A');
        const lados = { n: casa(x, y - 1) !== 'r', s: casa(x, y + 1) !== 'r', o: casa(x - 1, y) !== 'r', l: casa(x + 1, y) !== 'r' };
        lc = lote(`tapete:${cor}:${franja}:${+lados.n}${+lados.s}${+lados.o}${+lados.l}`, () => arte.tapete(cor, franja, lados));
        porCasa = true;
      } else {
        const [tipo, a, b] = c === ',' ? partes(p.piso2, 'pedra') : partes(p.piso, 'lajota');
        lc = lote('piso:' + tipo + (a || '') + (b || ''), () => arte.piso(tipo, a, b));
      }
      const uvChao = porCasa ? [[0, 0], [1, 0], [1, 1], [0, 1]] : [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]];
      quad(lc, [[x, h, y], [x + 1, h, y], [x + 1, h, y + 1], [x, h, y + 1]], uvChao, (v) => luzEm(...dentro(v)));
    } else if (c === '~') {
      tampa(x, y, h, ['agua', () => arte.agua(), false], 1);
    } else {
      const t = texDe(x, y);
      // cerca vazada (madeira, ferro) tem chão embaixo e não tem tampa; a cerca viva é um bloco de folhas
      if (c === 'H' && t[2]) { const [tipo, a, b] = partes(p.piso, 'lajota'); tampa(x, y, 0, ['piso:' + tipo + (a || '') + (b || ''), () => arte.piso(tipo, a, b), false], 1); }
      else tampa(x, y, h, c === 'H' ? ['cerca:topo', () => arte.cerca('topo'), false] : t, c === 'o' ? 0.3 : 0.9);
    }
    if (c === 'G' || c === 'K') grades.push([x, y, h, teto ? teto.altura : 1.8]);

    if (teto) {
      quad(lote('teto:' + teto.tipo, () => arte.teto(teto.tipo)), [[x, teto.altura, y], [x + 1, teto.altura, y], [x + 1, teto.altura, y + 1], [x, teto.altura, y + 1]],
        [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]], (v) => luzEm(...dentro(v)).map((k) => k * 0.85));
    }

    if (c === 'S') {
      // tampão da passagem secreta: parede da sala em volta da casa, até a altura do que estiver ao lado
      const parede = partes(props(x, y).parede, 'tijolo'), chave = 'tampao:' + x + ',' + y, fazer = () => arte.parede(...parede);
      for (const [dx, dy] of VIZ) {
        const nx = x + dx, ny = y + dy;
        if (!aberto(nx, ny) || casa(nx, ny) === 'S') continue;
        const tn = tetoDe(nx, ny), y1 = tn ? tn.altura : alturaCeu(x, y);
        face(lote(chave, fazer), nx, ny, -dx, -dy, alturaChao(nx, ny), y1);
      }
      if (!teto) tampa(x, y, alturaCeu(x, y), [chave, fazer, false]);
    }
    for (const [dx, dy] of VIZ) {
      const nx = x + dx, ny = y + dy;
      if (ehAlto(nx, ny)) {
        // parede vista desta casa: até o teto daqui, ou até a altura dela a céu aberto
        const y1 = teto ? teto.altura : alturaCeu(nx, ny), [k, f] = teto && (deCasa(nx, ny) || (ala.numero === 0 && 'BPWT'.includes(casa(nx, ny)))) ? texParede(x, y) : texDe(nx, ny);
        if (y1 > h) face(lote(k, f), x, y, dx, dy, h, y1);
        if (teto && p.lambri && !'FL'.includes(casa(nx, ny))) face(lote('lambri', () => arte.lambri()), x, y, dx, dy, h, h + 0.55, { v0: 0, v1: 1, recuo: 0.005 });
        const enfeite = (aberto(x, y) || vazada(x, y)) && ENFEITES[casa(nx, ny)];
        if (enfeite) {
          const [e0, e1, qual] = enfeite, [ke, fe, luz] = qual(nx, ny, !teto);
          face(lote(ke, fe, true), x, y, dx, dy, h + e0, h + e1, { v0: 0, v1: 1, recuo: 0.01, passos: 9, luz });
        }
        // a saída da ala: o arco claro na parede do fundo
        if (c === 'X' && aberto(x - dx, y - dy)) face(lote('portal', () => arte.portal(), true), x, y, dx, dy, h, h + 1.15, { v0: 0, v1: 1, recuo: 0.01, passos: 9 });
        continue;
      }
      // vizinha mais alta que não é parede: degrau, cerca, borda da fonte
      const hv = topoSolido(nx, ny);
      if (hv > h && !vazada(nx, ny)) { const [k, f, transp] = aberto(nx, ny) ? [...texParede(nx, ny), false] : texDe(nx, ny); face(lote(k, f, transp), x, y, dx, dy, h, hv); }
      if (!aberto(x, y) || !aberto(nx, ny)) continue;
      // teto que muda de altura, e a verga de uma porta que dá para o céu
      const tv = tetoDe(nx, ny);
      if (teto && tv && tv.altura > teto.altura) { const [k, f] = texParede(x, y); face(lote(k, f), x, y, dx, dy, teto.altura, tv.altura); }
      if (teto && !tv && teto.altura < 2.5 && !dentroDe(telhados, x, y)) { const [k, f] = texParede(x, y); face(lote(k, f), nx, ny, -dx, -dy, teto.altura, 2.5); }
    }
    if (vazada(x, y)) { // do meio da casa até a borda de cada lado onde a cerca continua (outra cerca, uma parede ou o vão)
      const [k, f] = texDe(x, y), cx = x + 0.5, cz = y + 0.5, luz = () => luzEm(cx, cz);
      for (const [dx, dy] of VIZ) {
        const nx = x + dx, ny = y + dy;
        if (!(casa(nx, ny) === 'H' || ehAlto(nx, ny) || vao(nx, ny, Math.abs(dx), Math.abs(dy)))) continue;
        const bx = cx + dx * 0.5, bz = cz + dy * 0.5, u0 = dx ? cx : cz, u1 = dx ? bx : bz;
        quad(lote(k, f, true), [[cx, 0, cz], [bx, 0, bz], [bx, BAIXO.H, bz], [cx, BAIXO.H, cz]], [[u0, 0], [u1, 0], [u1, 1], [u0, 1]], luz);
      }
    }
    if (c === 'C') colunas.push([x, y, h, teto ? teto.altura : 2.4]);
    // o portão da ala cortado na muralha: fecha em cima, até a altura das paredes dos lados
    if (c === 'X' && !teto && naBorda(x, y)) {
      const cima = Math.max(0, ...VIZ.map(([dx, dy]) => [x + dx, y + dy]).filter(([nx, ny]) => nx >= 0 && ny >= 0 && nx < L && ny < A && ehAlto(nx, ny)).map(([nx, ny]) => alturaCeu(nx, ny)));
      if (cima > h + 1.6) {
        const [k, f] = texParede(x, y);
        for (const [dx, dy] of VIZ) { const nx = x + dx, ny = y + dy; if (aberto(nx, ny) && casa(nx, ny) !== 'X') face(lote(k, f), nx, ny, -dx, -dy, h + 1.6, cima); }
        tampa(x, y, cima, [k, f, false]);
      }
    }
    // porta: verga de parede acima de 1,6, dos dois lados da passagem
    if (c === 'D') {
      const cima = Math.max(teto ? teto.altura : 0, alturaCeu(x, y));
      for (const [dx, dy] of VIZ) {
        if (!aberto(x + dx, y + dy)) continue;
        const nx = x + dx, ny = y + dy, tn = tetoDe(nx, ny);
        const verga = ([k, f], alto, ...onde) => { if (alto > h + 1.6) face(lote(k, f), ...onde.slice(0, 4), h + 1.6, alto, onde[4]); };
        if (ala.numero !== 0 && !dentroDe(telhados, x, y)) verga(texParede(x, y), teto ? teto.altura : 2.5, x, y, dx, dy);
        else if (tn) verga(texParede(nx, ny), tn.altura, nx, ny, -dx, -dy); // de dentro: a parede, o teto e a luz do cômodo
        else { // da rua: até o topo das paredes, medindo a luz do lado de fora
          verga(deCasa(x, y) ? ENXAIMEL : texParede(x, y), cima, nx, ny, -dx, -dy);
          if (teto) verga(texParede(x, y), teto.altura, x, y, dx, dy, { recuo: 0.01 }); // o avesso, para a porta que fica dentro da casa
        }
      }
    }
  }
  // grades de ferro (G) e portões com chave (K): uma tela transparente no meio da casa, atravessando a passagem
  for (const [x, y, h, alto] of grades) {
    const [dx, dy] = aberto(x, y - 1) || aberto(x, y + 1) ? [0, 1] : [1, 0];
    const k = casa(x, y) === 'K' || portaoG.has(`${x},${y}`) ? 'portao:' + x + ',' + y : 'grade';
    lotes.has(k) || lotes.set(k, { tex: tex('grade', () => arte.grade()), transparente: true, pos: [], uv: [], cor: [] });
    face(lotes.get(k), x, y, dx, dy, h, h + alto, { v0: 0, v1: 1, recuo: 0.5, passos: 9 });
  }

  const cena = new THREE.Group();
  // placas em cima das portas das casas (decor placa, na casa da porta), um pouco à frente da verga
  const PLACA = { sul: [0, 1], norte: [0, -1], leste: [1, 0], oeste: [-1, 0] };
  for (const o of ala.objetos) {
    if (o.tipo !== 'decor' || o.nome !== 'placa') continue;
    const [dx, dy] = PLACA[o.props.olha] ?? PLACA.sul;
    const luz = new THREE.Color(...luzEm(o.x + 0.5 + dx, o.y + 0.5 + dy).map((v) => Math.min(1, v)));
    const lado = new THREE.MeshBasicMaterial({ color: new THREE.Color('#5A3A22').multiply(luz) });
    const frente = new THREE.MeshBasicMaterial({ map: textura(arte.placa(o.props.texto), false), color: luz });
    const m = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.375, 0.1), [lado, lado, lado, lado, frente, lado]);
    m.position.set(o.x + 0.5 + dx * 0.56, alturaChao(o.x, o.y) + 1.85, o.y + 0.5 + dy * 0.53);
    m.rotation.y = Math.atan2(dx, dy);
    cena.add(m);
  }
  // o portãozinho do quintal: dois mourões com ponteira e a portinha aberta para dentro
  for (let y = 0; y < A; y++) for (let x = 0; x < L; x++) {
    if (!props(x, y).quintal || !vao(x, y, 1, 0)) continue;
    const z = y + 0.5, para = aberto(x, y + 1) && props(x, y + 1).quintal ? 1 : -1;
    const luz = new THREE.Color(...luzEm(x + 0.5, z).map((v) => Math.min(1, v)));
    const cor = (c) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiply(luz) });
    const madeira = cor('#7A5232'), ouro = cor('#E8B84A');
    const peca = (l, a, f, px, py, pz, material) => { const m = new THREE.Mesh(new THREE.BoxGeometry(l, a, f), material); m.position.set(px, py, pz); cena.add(m); };
    for (const px of [x + 0.07, x + 0.93]) { peca(0.16, 1.2, 0.16, px, 0.6, z, madeira); peca(0.2, 0.14, 0.2, px, 1.27, z, ouro); }
    for (const py of [0.28, 0.7]) peca(0.07, 0.12, 0.8, x + 0.1, py, z + para * 0.45, madeira);
    for (const d of [0.2, 0.45, 0.7, 0.85]) peca(0.06, 0.8, 0.09, x + 0.1, 0.48, z + para * d, madeira);
  }
  let fumaca = null;
  if (ala.numero === 0 || ['telhados', 'torres', 'varais', 'mureta'].some((k) => ala.info[k])) {
    const janelas = [];
    for (let y = 0; y < A && ala.numero === 0; y++) for (let x = 0; x < L; x++) { // toldos, só na Vila
      if (!'wW'.includes(casa(x, y))) continue;
      for (const [dx, dy] of VIZ) if (aberto(x + dx, y + dy) && !tetoDe(x + dx, y + dy)) janelas.push([x, y, dx, dy]);
    }
    const [cx0, cy0] = String(ala.info.chegada).split(',').map(Number), { amb, tinta } = ambDe(cx0, cy0);
    fumaca = montarVila(ala, { cena, textura, luzEm, ceuLuz: tinta.map((v) => v * Math.min(1.1, amb)), janelas, oitaoDe: texDe });
  }
  const pecas = new Map(); // "x,y" => malha do portão ou do tampão, para esconder quando abrir
  for (const [chave, l] of lotes.entries()) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(l.pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(l.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(l.cor, 3));
    const m = new THREE.MeshBasicMaterial({ map: l.tex, vertexColors: true, side: THREE.DoubleSide, transparent: false, alphaTest: l.transparente ? 0.5 : 0 });
    const malha = new THREE.Mesh(g, m);
    cena.add(malha);
    const sozinha = /^(portao|tampao|lareira):(.*)$/.exec(chave);
    if (sozinha) pecas.set(sozinha[2], malha);
    if (chave.startsWith('tampao:')) m.color.setScalar(1.1); // a pista: o tijolo solto é um pouco mais claro
  }

  // colunas: cilindro com capitel e base mais largos
  const texColuna = tex('coluna', () => arte.coluna());
  for (const [x, y, h, topo] of colunas) {
    const [r, g, b] = luzEm(x + 0.5, y + 0.5);
    const mat = new THREE.MeshBasicMaterial({ map: texColuna, color: new THREE.Color(r, g, b) });
    const escuro = new THREE.MeshBasicMaterial({ map: texColuna, color: new THREE.Color(r * 0.7, g * 0.7, b * 0.7) });
    const fuste = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, topo - h, 10, 1, true), mat);
    fuste.position.set(x + 0.5, h + (topo - h) / 2, y + 0.5);
    cena.add(fuste);
    for (const yy of [h + 0.08, topo - 0.1]) {
      const anel = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.43, 0.18, 10), escuro);
      anel.position.set(x + 0.5, yy, y + 0.5);
      cena.add(anel);
    }
  }

  // ---------- sprites ----------
  const texSprite = new Map();
  const misturar = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
  /** cor troca a cor-base do desenho (a letra em def.cor), como as flores e o feno com cor=. */
  const spriteTex = (nome, branco = false, cor = null) => {
    const chave = nome + (branco ? ':branco' : '') + (cor ? ':' + cor : '');
    if (!texSprite.has(chave)) {
      const def = arte.SPRITES[nome];
      // def.cor: a letra que recebe a cor; uma 2ª e uma 3ª letra, se houver, ficam com um tom mais claro e um mais escuro
      const tons = cor && def.cor ? [cor, misturar(cor, '#FFFFFF', 0.35), misturar(cor, '#000000', 0.35)] : [];
      const pintado = tons.length ? { ...def, pal: { ...def.pal, ...Object.fromEntries([...def.cor].map((l, i) => [l, tons[i]])) } } : def;
      texSprite.set(chave, textura(arte.sprite(pintado, { branco }), false));
    }
    return texSprite.get(chave);
  };
  /** Sprite virado para a câmera, com os pés no chão (ou pendurado no teto). */
  const criarSprite = (nome, x, z, cor = null) => {
    const def = arte.SPRITES[nome], t = spriteTex(nome, false, cor), img = t.image;
    const mat = new THREE.SpriteMaterial({ map: t, alphaTest: 0.5, fog: true });
    const s = new THREE.Sprite(mat);
    const alto = def.altura * (img.height / (img.height - 2)); // o contorno soma 1 px em cima e embaixo
    s.scale.set(alto * img.width / img.height, alto, 1);
    const cx = Math.floor(x), cz = Math.floor(z), chao = alturaChao(cx, cz);
    const topo = tetoDe(cx, cz)?.altura ?? 2.4;
    s.position.set(x, def.pendurado ? topo - 0.2 - alto / 2 : chao + alto / 2 + (def.voa || 0), z);
    if (def.brilha) mat.color.setRGB(1.1, 1.1, 1.1); else mat.color.setRGB(...luzEm(x, z));
    if (VENTO[nome] && !tetoDe(cx, cz)) comVento(mat, VENTO[nome], def.pendurado);
    cena.add(s);
    s.trocar = (n, c = null) => { s.material.map = spriteTex(n, false, c); };
    return s;
  };
  /** Morador, baú ou coisa do cenário: o modelo 3D (objetos3d.js) ou, no modo simples e no que não tem 3D, o desenho. */
  const criarObjeto = (nome, x, z, cor = null) => {
    let m = !modo.simples && ((modo.detalhado && (criarGente3d(nome, cor) || criarObjetoDetalhado3d(nome, cor))) || criarObjeto3d(nome, cor));
    // enfeite que também é bicho (armadura, os pets da loja): o mesmo modelo dos monstros, parado
    const bicho = !m && !modo.simples && criarMonstro3d(nome, cor);
    if (bicho) {
      const s = criarSprite(nome, x, z, cor);
      bicho.scale.setScalar(s.scale.y); bicho.position.copy(s.position); bicho.tingir(...luzEm(x, z)); s.removeFromParent(); cena.add(bicho);
      return bicho;
    }
    if (!m) return criarSprite(nome, x, z, cor);
    const def = arte.SPRITES[nome], cx = Math.floor(x), cz = Math.floor(z), alto = m.scale.y;
    m.position.set(x, def.pendurado ? (tetoDe(cx, cz)?.altura ?? 2.4) - 0.2 - alto / 2 : alturaChao(cx, cz) + alto / 2 + (def.voa || 0), z);
    m.material.color.setRGB(...(def.brilha ? [1.1, 1.1, 1.1] : luzEm(x, z)));
    // as costas para a parede; solto no meio, a frente para o sul
    const costas = [[0, -1, 0], [0, 1, Math.PI], [-1, 0, Math.PI / 2], [1, 0, -Math.PI / 2]].find(([dx, dz]) => !aberto(cx + dx, cz + dz));
    m.rotation.y = costas?.[2] ?? 0;
    cena.add(m);
    return m;
  };
  /**
   * Flecha em 3D (haste, ponta e penas), apontada para (dx, dy, dz). Um sprite chapado aparecia de lado ao voar para longe.
   * As peças são criadas uma vez só e repartidas por todas as flechas.
   */
  const pecasFlecha = (() => {
    const mat = (c) => new THREE.MeshBasicMaterial({ color: c, fog: true });
    const haste = new THREE.BoxGeometry(0.035, 0.035, 0.5), ponta = new THREE.ConeGeometry(0.045, 0.12, 4);
    ponta.rotateX(Math.PI / 2); ponta.translate(0, 0, 0.3);
    const pena = new THREE.BoxGeometry(0.11, 0.008, 0.12); pena.translate(0, 0, -0.2);
    return { haste, ponta, pena, madeira: mat('#9A6A3E'), ferro: mat('#C9CED6'), branco: mat('#E8ECF2') };
  })();
  const criarFlecha = (x, y, z, dx, dy, dz) => {
    const p = pecasFlecha, g = new THREE.Group();
    const pena2 = new THREE.Mesh(p.pena, p.branco); pena2.rotation.z = Math.PI / 2;
    g.add(new THREE.Mesh(p.haste, p.madeira), new THREE.Mesh(p.ponta, p.ferro), new THREE.Mesh(p.pena, p.branco), pena2);
    g.position.set(x, y, z);
    g.lookAt(x + dx, y + dy, z + dz); // +Z do grupo aponta para onde a flecha voa
    cena.add(g);
    return g;
  };
  const chamas = []; // tochas, velas e braseiros: tremulam (animar)
  const fogos = []; // de onde saem fagulhas: { x, y, z, sobe, lareira } (a lareira apagada para)
  for (const [x, z, h] of tochas) {
    const s = criarSprite('tocha', x, z);
    s.position.y = h + 0.62;
    chamas.push(s);
    fogos.push({ x, y: s.position.y + s.scale.y * 0.3, z, sobe: 0.5 });
  }
  for (let y = 0; y < A; y++) for (let x = 0; x < L; x++) {
    if (casa(x, y) !== 'F') continue;
    for (const [dx, dy] of VIZ) if (aberto(x + dx, y + dy)) fogos.push({ x: x + 0.5 + dx * 0.45, y: alturaChao(x + dx, y + dy) + 0.2, z: y + 0.5 + dy * 0.45, sobe: 1.1, lareira: `${x},${y}` });
  }
  const centro = (v) => (v % 1 ? v : v + 0.5);
  const objetos = []; // { o, x, z, sprite } de tudo que tem desenho, menos monstros (o combate cuida deles)
  const ocupadas = new Set(), alturaMovel = new Map(); // casa ocupada -> altura do móvel (dá para pular os baixos)
  for (const o of ala.objetos) {
    const x = centro(o.x), z = centro(o.y);
    const nome = o.props.desenho && arte.SPRITES[o.props.desenho] ? o.props.desenho : ['decor', 'monstro', 'guardiao', 'npc', 'brinquedo'].includes(o.tipo) ? o.nome : o.tipo === 'chave' && o.nome.startsWith('selo') ? 'selo' : o.tipo;
    if (OCUPA.includes(nome)) {
      const k = `${Math.floor(o.x)},${Math.floor(o.y)}`;
      ocupadas.add(k); alturaMovel.set(k, Math.max(alturaMovel.get(k) ?? 0, arte.SPRITES[nome]?.altura ?? 9));
    }
    if (o.tipo === 'monstro' || o.tipo === 'guardiao' || !arte.SPRITES[nome]) continue;
    // o que fica num pedestal (a chave do labirinto) aparece em cima dele
    const embaixo = ala.objetos.find((p) => p !== o && (p.nome === 'pedestal' || (p.nome === 'mesa' && ala.numero === 0)) && Math.floor(p.x) === Math.floor(o.x) && Math.floor(p.y) === Math.floor(o.y));
    const base = [...String(ala.info.base || '').matchAll(/([\d.]+),([\d.]+),([\d.]+)/g)].find((b) => +b[1] === x && +b[2] === z);
    const sobe = base ? +base[3] : embaixo && nome !== embaixo.nome ? arte.SPRITES[embaixo.nome].altura : 0;
    const s = criarObjeto(nome, x, z, o.props.cor);
    s.position.y += sobe;
    objetos.push({ o, x, z, sprite: s, nome, sobe });
    if (nome === 'braseiro' || nome === 'forno') fogos.push({ x, y: s.position.y + s.scale.y * 0.35, z, sobe: 1 });
  }
  /** Guarda o tamanho, o lugar e a luz de quem se mexe sozinho (animar). */
  const anotar = (s) => { s.userData.base = [s.scale.y, s.position.y, s.material?.color.clone()]; };
  chamas.forEach(anotar);
  const decorados = () => objetos.filter((v) => v.o.tipo === 'npc' || LUZ_DE_DECOR[v.nome] || VENTO[v.nome]);
  decorados().forEach((v) => anotar(v.sprite));
  const refazer = (v) => {
    const antes = v.sprite, s = criarObjeto(v.nome, v.x, v.z, v.cor ?? v.o.props.cor);
    s.position.y += v.sobe; s.visible = antes.visible; antes.removeFromParent(); v.sprite = s; anotar(s);
  };
  /** O jeito de desenhar mudou (menu): troca o corpo de moradores, baús e cenário, mantendo o que estava escondido ou trocado. */
  const refazerObjetos = () => objetos.forEach(refazer);
  /** Muda o desenho de um objeto (baú que abre, estátua que volta a ser gente). */
  const trocar = (v, nome, cor = null) => {
    v.nome = nome; v.cor = cor;
    if (!modo.simples && modo.detalhado) refazer(v); // o detalhado é montado de novo (estátua que vira gente, baú que abre)
    else { v.sprite.trocar(nome, cor); anotar(v.sprite); }
  };

  // ---------- névoa e onde se pode andar ----------
  const [cx, cy] = String(ala.info.chegada || '1,1').split(',').map(Number);
  const [corNevoa, forca] = partes(props(cx, cy).nevoa, '#3B2A33:.07');
  const nevoa = new THREE.FogExp2(new THREE.Color(corNevoa).getHex(), numero(forca, 0.07) * 1.4);

  const fechadas = new Set();
  for (let y = 0; y < A; y++) for (let x = 0; x < L; x++) if ('KS'.includes(casa(x, y)) || portaoG.has(`${x},${y}`)) fechadas.add(`${x},${y}`);
  const bloqueia = (x, y) => !aberto(x, y) || casa(x, y) === 'C' || ocupadas.has(`${x},${y}`) || fechadas.has(`${x},${y}`);
  /** Onde um monstro pode andar: chão livre fora das salas seguras (santuários). */
  const andavelMonstro = (x, y) => !bloqueia(x, y) && !props(x, y).segura;
  /** Projétil para aqui? Parede, cerca e portão fechado param; água, buraco e grade deixam passar. */
  const parede = (x, z) => { const cx = Math.floor(x), cz = Math.floor(z), c = casa(cx, cz); return !'~oG'.includes(c) && (!aberto(cx, cz) || fechadas.has(`${cx},${cz}`) || c === 'C'); };
  /** Uma decoração quebrada deixa de ocupar a casa (e volta a ocupar quando renasce). */
  const ocupar = (x, y, sim) => { if (sim) ocupadas.add(`${x},${y}`); else ocupadas.delete(`${x},${y}`); };
  /** Fecha de novo uma passagem (as portas do trono durante a luta). */
  const fechar = (x, y) => { fechadas.add(`${x},${y}`); const m = pecas.get(`${x},${y}`); if (m) m.visible = true; };
  const abrir = (x, y) => {
    fechadas.delete(`${x},${y}`); const m = pecas.get(`${x},${y}`); if (m) m.visible = false;
    // a passagem dentro da lareira abriu: o fogo dela (casas F do lado) apaga
    for (const [dx, dy] of VIZ) {
      const k = `${x + dx},${y + dy}`, l = pecas.get(k);
      if (casa(x + dx, y + dy) === 'F' && l && !apagadas.has(k)) { apagadas.add(k); l.material.map = tex('lareira-apagada', () => arte.lareira(false)); }
    }
  };
  const CANTOS = (r) => [[-r, -r], [r, -r], [r, r], [-r, r]];
  /**
   * O herói (raio r) pode ficar em (x, z) vindo do chão h, com os pés na altura y (no pulo, mais alto)?
   * Não atravessa parede, não desce mais de meia casa, sobe até meia casa acima dos pés,
   * e só passa por um móvel (baú, barril) com os pés por cima dele.
   */
  const podeEstar = (x, z, h, y = h, r = 0.22) => {
    for (const [ox, oz] of CANTOS(r)) {
      const qx = Math.floor(x + ox), qz = Math.floor(z + oz), k = `${qx},${qz}`, c = alturaChao(qx, qz);
      if (!aberto(qx, qz) || casa(qx, qz) === 'C' || fechadas.has(k)) return false;
      if (h - c > 0.5 || c - y > 0.5) return false;
      if (ocupadas.has(k) && c + (alturaMovel.get(k) ?? 9) > y + 0.05) return false;
    }
    return true;
  };
  /** Onde os pés do herói param em (x, z): o chão, ou o topo de um móvel embaixo dele. */
  const apoioEm = (x, z, r = 0.22) => Math.max(alturaChao(Math.floor(x), Math.floor(z)),
    ...CANTOS(r).map(([ox, oz]) => { const qx = Math.floor(x + ox), qz = Math.floor(z + oz), k = `${qx},${qz}`; return ocupadas.has(k) && alturaMovel.has(k) ? alturaChao(qx, qz) + alturaMovel.get(k) : -9; }));
  // céu: uma cúpula que acompanha a câmera (app.js move), sem névoa, desenhada antes de tudo
  let ceu = null;
  if (temCeu) {
    const t = textura(arte.ceu(props(cx, cy).ceu || 'dia'));
    t.repeat.set(2, 1);
    ceu = new THREE.Mesh(new THREE.SphereGeometry(45, 24, 12), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false, depthWrite: false }));
    ceu.renderOrder = -1;
  }
  // ciscos de poeira (ou pólen, a céu aberto) flutuando numa caixa em volta da câmera: 70 pontos de 2 pixels
  const N = 70, caixa = [8, 2.6, 8], base = new Float32Array(N * 4), pos = new Float32Array(N * 3);
  for (let i = 0; i < N * 4; i++) base[i] = Math.random() * (i % 4 === 3 ? 6.28 : caixa[i % 4]);
  const geoCisco = new THREE.BufferGeometry(); geoCisco.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const ciscos = new THREE.Points(geoCisco, new THREE.PointsMaterial({ color: temCeu ? '#FFF2B8' : '#E8D8B0', size: 2, sizeAttenuation: false, transparent: true, opacity: 0.6, depthWrite: false, fog: true }));
  ciscos.frustumCulled = false; cena.add(ciscos);
  // o tamanho dos pontos é em pixels: cresce com a nitidez para não sumirem
  const buf = new THREE.Vector2(), crescer = (p) => { p.onBeforeRender = (r) => { p.material.size = Math.max(2, r.getDrawingBufferSize(buf).y / 75); }; };
  crescer(ciscos);
  const volta = (v, n) => ((v % n) + n) % n;
  const tipoCeu = props(cx, cy).ceu || 'dia', noite = tipoCeu === 'noite';

  // pontos coloridos de 2 pixels: fagulhas dos fogos e vaga-lumes à noite (o que está apagado vai para longe, fora da vista)
  const pontos = (n) => {
    const pos = new Float32Array(n * 3), cor = new Float32Array(n * 3), geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(cor, 3));
    const p = new THREE.Points(geo, new THREE.PointsMaterial({ size: 2, sizeAttenuation: false, vertexColors: true, fog: false }));
    p.frustumCulled = false; cena.add(p); crescer(p);
    return { pos, cor, geo };
  };
  const fagulhas = pontos(48), perto = []; // 8 fagulhas em cada um dos 6 fogos mais perto
  const vagalumes = temCeu && noite ? pontos(24) : null;

  // nuvens soltas andando com o vento (o céu pintado fica parado atrás) e, de dia, um bando de passarinhos de vez em quando
  const nuvens = [];
  if (temCeu) {
    const tinta = { entardecer: [1, 0.82, 0.8], noite: [0.3, 0.33, 0.5] }[tipoCeu] || [1, 1, 1], texNuvem = [0, 1, 2, 3].map((n) => textura(arte.nuvem(n), false));
    for (let i = 0; i < 9; i++) {
      const t = texNuvem[i % 4], larg = 8 + (i * 7 % 5) * 1.6;
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, alphaTest: 0.5, fog: false }));
      s.material.color.setRGB(...tinta); s.scale.set(larg, larg * t.image.height / t.image.width, 1);
      s.userData.base = [Math.random() * 76, 12 + Math.random() * 6, Math.random() * 76];
      cena.add(s); nuvens.push(s);
    }
  }
  const texPassaro = temCeu && !noite ? ['passaro-a', 'passaro-b'].map((n) => spriteTex(n)) : [];
  const passaros = texPassaro.length ? Array.from({ length: 5 }, () => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texPassaro[0], alphaTest: 0.5, fog: false }));
    s.scale.set(0.7, 0.7 * 5 / 9, 1); s.visible = false; cena.add(s); return s;
  }) : [];
  let bando = null, proximoBando = null;

  /** A cada quadro (t em segundos, cam = posição da câmera): o que faz o mundo parecer vivo, sem luz nova. */
  const magias = criarMagias(cena);
  let tAntes = null;
  const animar = (t, cam) => {
    magias.passo(Math.min(0.05, t - (tAntes ?? t))); tAntes = t;
    fumaca?.(t);
    chamas.forEach((s, i) => {
      const [h, y, cor] = s.userData.base, f = Math.sin(t * 11 + i * 2.3) * 0.5 + Math.sin(t * 17.3 + i) * 0.5; // de -1 a 1, cada chama no seu tempo
      s.scale.y = h * (1 + f * 0.06); s.position.y = y + h * f * 0.03; // cresce para cima, o pé fica no lugar
      s.material.color.copy(cor).multiplyScalar(1 + f * 0.1);
    });
    objetos.forEach((v, i) => {
      const s = v.sprite;
      s.mexer?.(0, t); // as asas dos enfeites que são bichos
      if (v.o.tipo === 'chave' && !s.isSprite) s.rotation.y = t * 1.5; // o que se pega gira, para se ver de todo lado
      if (v.o.tipo === 'npc') {
        const [h, y] = s.userData.base, k = Math.sin(t * 2.4 + i * 1.7) * 0.02; s.scale.y = h * (1 + k); s.position.y = y + h * k / 2;
        // morador em 3D se vira para o herói quando ele chega perto (placa não)
        if (!s.isSprite && !v.andando && GENTE_NOMES[v.nome] && Math.hypot(cam.x - v.x, cam.z - v.z) < 5) s.rotation.y = Math.atan2(cam.x - v.x, cam.z - v.z);
      } else if (LUZ_DE_DECOR[v.nome]) {
        const [h, y, cor] = s.userData.base, f = Math.sin(t * 11 + i * 2.3);
        s.material.color.copy(cor).multiplyScalar(1 + f * 0.08);
        if (s.isSprite) { s.scale.y = h * (1 + f * 0.06); s.position.y = y + h * f * 0.03; } // no 2D a chama também cresce
      }
      else if (!s.isSprite && VENTO[v.nome] && !tetoDe(Math.floor(v.x), Math.floor(v.z))) s.rotation.z = Math.sin(t * 1.7 + v.x * 0.9 + v.z * 0.6) * VENTO[v.nome] * 0.3;
    });
    const agua = texturas.get('agua'); if (agua) agua.offset.set(t * 0.04, Math.sin(t * 0.7) * 0.05);
    vento.value = t;
    for (let i = 0; i < N; i++) {
      const b = i * 4, fase = base[b + 3];
      pos[i * 3] = cam.x - 4 + volta(base[b] + t * 0.06 + Math.sin(t * 0.4 + fase) * 0.4 - cam.x + 4, caixa[0]);
      pos[i * 3 + 1] = cam.y - 1.4 + volta(base[b + 1] + Math.sin(t * 0.6 + fase) * 0.25 + t * (temCeu ? 0.03 : -0.02), caixa[1]);
      pos[i * 3 + 2] = cam.z - 4 + volta(base[b + 2] + Math.cos(t * 0.35 + fase) * 0.4 - cam.z + 4, caixa[2]);
    }
    geoCisco.attributes.position.needsUpdate = true;

    // fagulhas: sobem dos 6 fogos mais perto (até 9 casas), balançando e apagando no caminho
    perto.length = 0;
    for (const f of fogos) {
      if (f.lareira && apagadas.has(f.lareira)) continue;
      const d = (f.x - cam.x) ** 2 + (f.z - cam.z) ** 2;
      if (d < 81) perto.push([d, f]);
    }
    perto.sort((a, b) => a[0] - b[0]);
    for (let i = 0; i < 48; i++) {
      const f = perto[i >> 3]?.[1], o = i * 3, j = i & 7;
      const u = f ? volta(t * (0.35 + (j % 3) * 0.12) + j * 0.618 + f.x * 0.37 + f.z * 0.21, 1) : 1, abre = 0.05 + u * 0.12;
      if (u > 0.85) { fagulhas.pos[o + 1] = -100; continue; } // apagou (ou não há fogo perto)
      fagulhas.pos[o] = f.x + Math.sin(u * 7 + j * 2.1) * abre; fagulhas.pos[o + 1] = f.y + u * f.sobe; fagulhas.pos[o + 2] = f.z + Math.cos(u * 6 + j * 1.7) * abre;
      fagulhas.cor[o] = 1 - u * 0.3; fagulhas.cor[o + 1] = 0.9 - u * 0.75; fagulhas.cor[o + 2] = 0.45 - u * 0.4; // amarela esfriando até vermelho-escuro
    }
    fagulhas.geo.attributes.position.needsUpdate = fagulhas.geo.attributes.color.needsUpdate = true;

    // vaga-lumes: vagam em volta do herói e piscam devagar, cada um no seu tempo (debaixo de teto, não)
    if (vagalumes) {
      for (let i = 0; i < 24; i++) {
        const o = i * 3, fase = base[i * 4 + 3], x = cam.x - 6 + volta(base[i * 4] * 1.5 + Math.sin(t * 0.3 + fase) * 0.8 - cam.x + 6, 12);
        const z = cam.z - 6 + volta(base[i * 4 + 2] * 1.5 + Math.cos(t * 0.27 + fase) * 0.8 - cam.z + 6, 12);
        const b = Math.max(0, Math.sin(t * 0.9 + fase * 5)) ** 3;
        vagalumes.pos[o] = x; vagalumes.pos[o + 2] = z;
        vagalumes.pos[o + 1] = b < 0.15 || tetoDe(Math.floor(x), Math.floor(z)) ? -100 : alturaChao(Math.floor(x), Math.floor(z)) + 0.3 + base[i * 4 + 1] * 0.5 + Math.sin(t * 0.7 + fase) * 0.1;
        vagalumes.cor[o] = 0.45 + 0.4 * b; vagalumes.cor[o + 1] = 0.6 + 0.4 * b; vagalumes.cor[o + 2] = 0.2 + 0.25 * b; // aceso: verde-amarelo claro
      }
      vagalumes.geo.attributes.position.needsUpdate = vagalumes.geo.attributes.color.needsUpdate = true;
    }

    // nuvens: andam com o vento numa caixa de 76 casas em volta da câmera (somem de um lado e voltam do outro, longe)
    for (const s of nuvens) {
      const [bx, by, bz] = s.userData.base;
      s.position.set(cam.x - 38 + volta(bx + t * 0.7 - cam.x + 38, 76), by, cam.z - 38 + volta(bz + t * 0.25 - cam.z + 38, 76));
    }

    // passarinhos: um bando em V cruza o céu perto do herói a cada 15 a 40 s, batendo as asas
    if (passaros.length) {
      proximoBando ??= t + 4;
      if (!bando && t > proximoBando) {
        const a = Math.random() * Math.PI * 2, dx = Math.cos(a), dz = Math.sin(a), lado = (Math.random() - 0.5) * 16;
        bando = { t0: t, x: cam.x - dx * 30 - dz * lado, z: cam.z - dz * 30 + dx * lado, y: cam.y + 6 + Math.random() * 4, dx, dz };
      }
      if (bando) {
        const k = (t - bando.t0) * 5; // casas voadas
        if (k > 60) { bando = null; proximoBando = t + 15 + Math.random() * 25; }
        passaros.forEach((s, i) => {
          s.visible = !!bando;
          if (!bando) return;
          const fila = Math.ceil(i / 2), lado = (i % 2 ? 1 : -1) * fila * 0.9, atras = k - fila * 0.9;
          s.position.set(bando.x + bando.dx * atras - bando.dz * lado, bando.y + Math.sin(t * 2 + i) * 0.15, bando.z + bando.dz * atras + bando.dx * lado);
          s.material.map = texPassaro[Math.floor(t * 6 + i * 0.5) % 2];
        });
      }
    }
  };
  const olhar = { norte: 0, leste: Math.PI / 2, sul: Math.PI, oeste: -Math.PI / 2 }[ala.info.olhar] ?? 0;

  return {
    cena, ceu, objetos, nevoa, magias, animar, luzEm, andavelMonstro, parede, abrir, fechar, casa, props, salaDe, largura: L, altura: A, podeEstar, apoioEm,criarSprite, criarObjeto, refazerObjetos, trocar, criarFlecha, spriteTex, ocupar, ocupa: (x, y) => ocupadas.has(`${x},${y}`),
    alturaEm: (x, z) => alturaChao(Math.floor(x), Math.floor(z)),
    coberto: (x, y, z) => y > 2.05 && dentroDe(telheiros, x, z),
    inicio: { x: cx + 0.5, z: cy + 0.5, angulo: olhar },
  };
}
