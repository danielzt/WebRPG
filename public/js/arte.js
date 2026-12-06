// Texturas (32×32) e sprites desenhados em código, trazidos de docs/referencias/cena-referencia.dc.html.
// Tudo devolve <canvas>; quem usa o three.js transforma em textura. Mesma semente, mesma arte em todo aparelho.

const TS = 32;
const CONTORNO = '#2A1A14';

const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

function semente(n) {
  let s = n;
  return () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
}

/** Pinta uma textura casa a casa: f(x, y) devolve [r, g, b] ou [r, g, b, alfa 0..1]. */
function tex(f, w = TS, h = TS) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d'), img = ctx.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const c = f(x, y), o = (y * w + x) * 4;
    img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2];
    img.data[o + 3] = c.length > 3 ? c[3] * 255 : 255;
  }
  ctx.putImageData(img, 0, 0);
  return cv;
}
const ler = (cv) => { const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; return (x, y) => { const o = ((y & 31) * cv.width + (x & 31)) * 4; return [d[o], d[o + 1], d[o + 2]]; }; };

// ---------- paleta padrão por tipo (formato.md §3); a sala pode trocar com tipo:#cor ----------
export const PAREDES = {
  tijolo: '#B08A62', pedra: '#7A7484', arenito: '#B08A62', ardosia: '#6B7F9E', terracota: '#A55D45',
  marmore: '#E6DCC8', madeira: '#7A5232', reboco: '#EADFC4', caverna: '#5A4A44',
};
export const PISOS = {
  lajota: ['#A0563F', '#CDA77E'], xadrez: ['#E8DFF0', '#8C6F9A'], marmore: ['#F4F0E8', '#8FB3D6'], tabua: ['#6A5040', '#7E5E48'],
  pedra: ['#9A8E7A', '#B8AA90'], grama: ['#5FA35A', '#FFE08A'], terra: ['#7A5A3A', '#8E6A44'], palha: ['#D8B860', '#B89A50'], mosaico: ['#D2C29C', '#B7A67E'],
};
export const TETOS = { vigas: ['#6B4A30', '#3E2A1C'], pedra: ['#5A5560', '#2E2A34'], abobada: ['#5A5560', '#2E2A34'] };

export function parede(tipo, cor) {
  const base = hex(cor || PAREDES[tipo] || PAREDES.tijolo), rnd = semente(11);
  if (tipo === 'madeira' || tipo === 'reboco') {
    return tex((x, y) => tipo === 'madeira'
      ? ((x & 7) === 7 ? mul(base, .55) : mul(base, (x >> 3) & 1 ? .92 + rnd() * .1 : 1 + rnd() * .08))
      : mul(base, .93 + rnd() * .1));
  }
  const argamassa = mul(base, .45), musgo = tipo === 'caverna' ? null : hex('#7A9A52');
  const tons = Array.from({ length: 16 }, () => .84 + rnd() * .32);
  return tex((x, y) => {
    const fila = y >> 3, xx = (x + ((fila & 1) ? 8 : 0)) & 31, col = xx >> 4, ly = y & 7, lx = xx & 15;
    if (ly === 7 || lx === 15) return argamassa;
    let k = tons[fila * 2 + col] * (.93 + rnd() * .14);
    if (ly === 0) k *= 1.16; if (ly === 6) k *= .84; if (lx === 0) k *= 1.07;
    let c = mul(base, k);
    if (musgo && fila === 3 && rnd() < .3) c = mix(c, musgo, .65);
    return c;
  });
}

function pedras(a, b, junta, rnd) {
  const filas = [];
  for (let r = 0; r < 4; r++) { const cortes = []; let x = Math.floor(rnd() * 6); while (x < 32) { cortes.push(x); x += 6 + Math.floor(rnd() * 7); } filas.push(cortes); }
  const tons = Array.from({ length: 64 }, () => .82 + rnd() * .3);
  return tex((x, y) => {
    const r = y >> 3, ly = y & 7, cortes = filas[r];
    let i = 0; for (let j = 0; j < cortes.length; j++) if (x >= cortes[j]) i = j + 1;
    if (cortes.includes(x) || ly === 7) return junta;
    let c = mul(mix(a, b, ((i * 37 + r * 11) % 5) / 4), tons[(r * 8 + i) % 64] * (.94 + rnd() * .12));
    if (ly === 0) c = mul(c, 1.1);
    return c;
  });
}

export function piso(tipo, corA, corB) {
  const [pa, pb] = PISOS[tipo] || PISOS.lajota, a = hex(corA || pa), b = hex(corB || pb), rnd = semente(23);
  switch (tipo) {
    case 'tabua': return tex((x, y) => { const p = x >> 3; if ((x & 7) === 7) return mul(a, .5); let c = mul(p & 1 ? a : b, .9 + rnd() * .15); if ((y + p * 11) % 32 === 0) c = mul(c, .6); return c; });
    case 'pedra': case 'mosaico': return pedras(a, b, mul(a, .45), rnd);
    case 'grama': case 'terra': case 'palha': return tex(() => { const r = rnd(); return r > .975 ? b : mul(a, .8 + r * .4); });
    case 'marmore': return tex((x, y) => {
      let c = (((x >> 4) + (y >> 4)) & 1) ? a : b;
      if (Math.abs(Math.sin((x + y * .6) * .35 + Math.sin(y * .3) * 2)) < .08) c = mul(c, .86);
      if ((x & 15) === 15 || (y & 15) === 15) c = mul(c, .84);
      return mul(c, .97 + rnd() * .06);
    });
    default: return tex((x, y) => { const c = (((x >> 4) + (y >> 4)) & 1) ? a : b; return ((x & 15) === 15 || (y & 15) === 15) ? mul(c, .7) : mul(c, .92 + rnd() * .16); });
  }
}

export function teto(tipo, cor) {
  const [ca, cb] = TETOS[tipo] || TETOS.vigas, a = hex(cor || ca), viga = hex(cb), rnd = semente(31);
  if (tipo === 'vigas') return tex((x, y) => x < 6 ? mul(viga, x === 5 ? 1.3 : 1) : mul(a, (y & 7) === 7 ? .7 : .95 + rnd() * .1));
  return parede('pedra', cor || ca);
}

export function coluna(cor = '#D8C4A2') {
  const c = hex(cor);
  return tex((x) => { let k = .72 + .38 * Math.sin(Math.PI * x / 31); if (x % 6 === 0) k *= .82; return mul(c, k); });
}

// ---------- o que se pendura na parede: fundo transparente ----------
const VAZIO = [0, 0, 0, 0];

export function estandarte(cor = '#2F5FA8', emblema = '#F2C14E') {
  const c = hex(cor), e = hex(emblema), escuro = hex('#5A4030');
  return tex((x, y) => {
    if (x >= 10 && x <= 21 && y >= 2 && y <= 27) {
      if (y >= 26) return (x & 1) ? e : escuro;
      if (Math.abs(x - 15.5) + Math.abs(y - 12) <= 4) return e;
      return mul(c, x === 10 || x === 21 ? .75 : 1);
    }
    if (y === 1 && x >= 8 && x <= 23) return e;
    return VAZIO;
  });
}

const QUADROS = {
  paisagem: (x, y) => { if (Math.hypot(x - 14, y - 5) < 3) return [255, 236, 170]; if (y > 12 + 3 * Math.sin(x * .5)) return y > 17 ? [62, 122, 58] : [95, 163, 90]; return mix([111, 188, 235], [216, 242, 255], y / 14); },
  retrato: (x, y) => { const f = ((x - 10) / 5) ** 2 + ((y - 10) / 6) ** 2; if (y > 17) return [126, 58, 90]; if (f < 1) { if (y === 9 && (x === 8 || x === 12)) return [27, 24, 48]; return y < 6 ? [232, 184, 74] : [241, 201, 160]; } return [59, 42, 74]; },
  mar: (x, y) => { if (y > 15) return mix([47, 95, 168], [27, 50, 100], (y - 15) / 6); if (x > 6 && x < 13 && y > 5 - (x === 9 || x === 10 ? 3 : 0)) return [216, 196, 162]; return mix([242, 160, 120], [255, 224, 150], y / 15); },
};
export const TEMAS_QUADRO = Object.keys(QUADROS);

export function quadro(tema = 'paisagem') {
  const pintura = QUADROS[tema] || QUADROS.paisagem, moldura = [232, 184, 74];
  return tex((x, y) => {
    if (x < 4 || x > 27 || y < 3 || y > 28) return VAZIO;
    if (x < 6 || x > 25 || y < 5 || y > 26) return mul(moldura, (x + y) & 1 ? 1 : .78);
    return pintura(x - 6, y - 5);
  });
}

export function janela(ceu1 = '#6FBCEB', ceu2 = '#D8F2FF', moldura = '#D8C4A2') {
  const a = hex(ceu1), b = hex(ceu2), m = hex(moldura);
  return tex((x, y) => {
    const r2 = (x - 15.5) ** 2 + (y - 10) ** 2;
    if ((y >= 10 && y <= 26 && x >= 10 && x <= 21) || (y < 10 && r2 <= 36)) return (x === 15 || x === 16 || y === 18) ? mul(m, .5) : mix(a, b, y / 26);
    if (y === 27 && x >= 8 && x <= 23) return m;
    return VAZIO;
  });
}

/** A passagem iluminada de uma porta ou saída: arco claro com batente de pedra. */
export function portal(luz = '#FFE2A0', pedra = '#D8C4A2') {
  const l = hex(luz), p = hex(pedra);
  return tex((x, y) => {
    const r2 = (x - 15.5) ** 2 + (y - 12) ** 2;
    if ((y >= 12 && x >= 7 && x <= 24) || (y < 12 && r2 <= 81)) return mix(l, [255, 255, 255], Math.max(0, (y - 10) / 40));
    if ((y >= 12 && (x === 5 || x === 6 || x === 25 || x === 26)) || (y < 12 && r2 <= 121)) return mul(p, x % 4 === 0 || y % 5 === 0 ? .8 : 1);
    return VAZIO;
  });
}

/** Tapete de uma casa: borda escura e franja só nos lados que dão para fora do tapete. */
export function tapete(cor = '#7E3A8E', franja = '#E8B84A', lados = { n: true, s: true, l: true, o: true }) {
  const c = hex(cor), f = hex(franja);
  return tex((x, y) => {
    const d = Math.min(lados.o ? x : 99, lados.l ? 31 - x : 99, lados.n ? y : 99, lados.s ? 31 - y : 99);
    if (d < 3) return f;
    if (d < 8) return mul(c, .62);
    return mul(c, ((x >> 3) + (y >> 3)) & 1 ? 1 : .86);
  });
}

// ---------- sprites em texto: cada letra é uma cor da paleta ----------
const arvore = () => { const R = []; for (let y = 0; y < 26; y++) { let r = ''; for (let x = 0; x < 20; x++) { const d = Math.hypot(x - 9.5, y - 8.5); let c = '.'; if (y < 17 && d < 9) c = d > 7.7 ? 'L' : (x + y * 3) % 7 === 0 ? 'l' : (x * 3 + y) % 5 === 0 ? 'D' : 'G'; if (y >= 15 && x >= 8 && x <= 11) c = x === 8 ? 'D' : 'T'; r += c; } R.push(r); } return R; };

export const SPRITES = {
  gosma: { altura: .42, pal: { L: '#2F8F5A', l: '#58C98B', w: '#E8FFF2', k: '#14362A', d: '#1F6B45' }, rows: [
    '......LLLL......', '....LLllllLL....', '...LlwwllllllL..', '..LlwwlllllllL..', '.LllllllllllllL.', '.LllkkllllkkllL.', 'LlllkkllllkklllL', 'LllllllllllllllL', 'LlllllddddlllllL', '.LLllllllllllLL.', '..LLLLLLLLLLLL..'] },
  goblin: { altura: .78, pal: { m: '#D5D9E0', s: '#8A6A44', G: '#2F6B2C', g: '#6FBF5E', w: '#FFFFFF', k: '#1B1830', d: '#1F4A1C', B: '#4A3020', b: '#7A5232', r: '#C0392B' }, rows: [
    '..............m.', '.............mmm', '..............s.', '....GGGGGG....s.', '...GggggggG...s.', '.GGgwkggwkgGG.s.', '..GgggggggggG.s.', '...GggdddgggG.s.', '....GGgggGG...s.',
    '...BBbbbbbBB..s.', '..gBbbbbbbbBggs.', '..gBbrrrrrbB..s.', '...BbbbbbbbB..s.', '...Bbbb.bbbB..s.', '....GG...GG...s.', '....GG...GG.....', '...BBB...BBB....'] },
  mago: { altura: .9, pal: { P: '#5B3F98', c: '#6FE0FF', s: '#A07A4A', f: '#F1C9A0', k: '#1B1830', R: '#7E5BC2', Y: '#F2C14E', b: '#3A2C2A' }, rows: [
    '......P.......', '.....PPP....c.', '....PPPPP..ccc', '...PPPPPPP..c.', '..PPPPPPPPP.s.', '....fffff...s.', '....fkfkf...s.', '....fffff...s.', '...RRRRRRR..s.',
    '..RRRRYRRRRfs.', '..fRRRYRRR..s.', '...RRRYRRR..s.', '..RRRRRRRRR.s.', '..RRRRRRRRR.s.', '.RRRRRRRRRRRs.', '..bb....bb..s.'] },
  bau: { altura: .42, pal: { W: '#5A3A22', w: '#9A6A3E', Y: '#E8B84A', k: '#2B1E1A' }, rows: [
    '..WWWWWWWWWW..', '.WwwwwwwwwwwW.', 'WwwwwwwwwwwwwW', 'YYYYYYYYYYYYYY', 'WwwwwwYYwwwwwW', 'WwwwwwYkwwwwwW', 'WwwwwwwwwwwwwW', 'WwwwwwwwwwwwwW', 'YYYYYYYYYYYYYY', '.WWWWWWWWWWWW.'] },
  tocha: { altura: .4, brilha: true, pal: { y: '#FFF0A0', Y: '#FFB347', O: '#FF7A2A', r: '#C0392B', b: '#4A3020' }, rows: ['..y..', '.yYy.', '.YOY.', 'yYOYy', '.OrO.', '..r..', '.bbb.', '..b..', '..b..'] },
  vela: { altura: .22, brilha: true, pal: { y: '#FFF0A0', Y: '#FFB347', W: '#F3E3BF', w: '#D8C49A' }, rows: ['.y.', 'yYy', '.Y.', 'WWw', 'WWw', 'WWw', 'WWw'] },
  barril: { altura: .5, pal: { W: '#5A3A22', w: '#9A6A3E', Y: '#6B6F7A' }, rows: ['..WWWWWW..', '.WwwwwwwW.', 'YYYYYYYYYY', 'WwwwwwwwwW', 'WwwwwwwwwW', 'WwwwwwwwwW', 'YYYYYYYYYY', 'WwwwwwwwwW', 'WwwwwwwwwW', 'YYYYYYYYYY', '.WwwwwwwW.', '..WWWWWW..'] },
  trono: { altura: 1.25, pal: { Y: '#E8B84A', y: '#C9962E', R: '#A8243A', r: '#7A1A2A' }, rows: [
    '....YYYYYY....', '...YyyyyyyY...', '...YRRRRRRY...', '...YRrRRrRY...', '...YRRRRRRY...', '...YRRRRRRY...', '...YRRRRRRY...', '.YYYRRRRRRYYY.', '.YyYRRRRRRYyY.',
    '.YyYYYYYYYYyY.', '.YyyyyyyyyyyY.', '..YyyyyyyyyY..', '..Y........Y..', '..Y........Y..', '.YY........YY.'] },
  lustre: { altura: .55, brilha: true, pendurado: true, pal: { y: '#FFF0A0', Y: '#FFB347', W: '#F3E3BF', b: '#C9962E' }, rows: ['......b......', '......b......', 'y.y...b...y.y', 'Y.Y..yYy..Y.Y', 'WbWbbbbbbbWbW', '.bbbbbbbbbbb.', '...bbbbbbb...'] },
  armadura: { altura: .95, pal: { W: '#B8BCC8', w: '#6B6F7A', k: '#1B1830', Y: '#E8B84A', r: '#8E6BD0' }, rows: [
    '......r......', '.....rr......', '....WWWWW....', '....WkkkW....', '....WWWWW....', '..WWWWWWWWW..', '.WwWWWYWWWwW.', '.Ww.WWYWW.wW.', '.W..WWWWW..W.', '....WwwwW....', '....WW.WW....', '....WW.WW....', '...WWW.WWW...'] },
  arvore: { altura: 1.5, pal: { L: '#2F6B2C', G: '#5FA35A', l: '#8FD07A', D: '#3E7A3A', T: '#7A5232' }, rows: arvore() },
  fumaca: { altura: .5, pal: { a: '#F4EEF8', b: '#C9C2D6' }, rows: ['...aa...', '.aaaab..', 'aaaabbb.', 'aaabbbba', '.abbbba.', '..bbb...'] },
};

export const ESPADA = { pal: { w: '#E8ECF2', W: '#9FA8B8', Y: '#E8B84A', h: '#F1C9A0', b: '#7A5232' }, rows: [
  '..............wW', '.............wWw', '............wWw.', '...........wWw..', '..........wWw...', '.........wWw....', '........wWw.....', '.......wWw......', '...Y..wWw.......',
  '...YYwWw........', '....YYw.........', '...YYYYY........', '..hhb.YY........', '.hhhhb.Y........', 'hhhhhhb.........', 'hhhhhhh.........', 'hhhhhhh.........'] };

/** Desenha um sprite em texto num canvas (1 pixel por letra), com contorno escuro de 1 pixel. */
export function sprite(def, { contorno = CONTORNO, branco = false } = {}) {
  const largura = Math.max(...def.rows.map((r) => r.length)), borda = contorno ? 1 : 0;
  const grade = def.rows.map((r) => r.padEnd(largura, '.'));
  const cheio = (x, y) => (grade[y] || '')[x] !== undefined && grade[y][x] !== '.';
  return tex((x, y) => {
    const gx = x - borda, gy = y - borda;
    if (cheio(gx, gy)) return branco ? [255, 255, 255] : hex(def.pal[grade[gy][gx]]);
    if (contorno && (cheio(gx - 1, gy) || cheio(gx + 1, gy) || cheio(gx, gy - 1) || cheio(gx, gy + 1))) return hex(contorno);
    return VAZIO;
  }, largura + borda * 2, grade.length + borda * 2);
}

export { hex, ler };
