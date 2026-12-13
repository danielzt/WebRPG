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

// ---------- paleta padrão por tipo (formato.md §3); a sala pode trocar com tipo:#cor ----------
export const PAREDES = {
  tijolo: '#B08A62', pedra: '#7A7484', arenito: '#B08A62', ardosia: '#6B7F9E', terracota: '#A55D45',
  marmore: '#E6DCC8', madeira: '#7A5232', reboco: '#EADFC4', caverna: '#5A4A44',
};
export const PISOS = {
  lajota: ['#A0563F', '#CDA77E'], xadrez: ['#E8DFF0', '#8C6F9A'], marmore: ['#F4F0E8', '#8FB3D6'], tabua: ['#6A5040', '#7E5E48'],
  pedra: ['#9A8E7A', '#B8AA90'], grama: ['#5FA35A', '#FFE08A'], terra: ['#7A5A3A', '#8E6A44'], palha: ['#D8B860', '#B89A50'], canteiro: ['#7A5A3A', '#5FA35A'], mosaico: ['#D2C29C', '#B7A67E'], ladrilho: ['#D8CCAC', '#8FA8B8'],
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

/** Casa da Vila: reboco com vigas na borda e no meio e uma mão-francesa (o `house` da referência). */
export function enxaimel(reboco = PAREDES.reboco, viga = '#6B4A30') {
  const p = hex(reboco), b = hex(viga), rnd = semente(13);
  const cv = tex((x, y) => {
    const lx = x & 31, francesa = x < 32 && y > 16 && Math.abs((lx - 2) - (y - 17) * 2) < 2;
    return lx < 2 || lx > 29 || y < 2 || y === 15 || y === 16 || francesa ? mul(b, .9 + rnd() * .15) : mul(p, .93 + rnd() * .1);
  }, 2 * TS);
  cv.repete = 0.5; // a textura cobre duas casas (mundo3d, textura)
  return cv;
}

/** Telhado: fileiras de telha redonda, desencontradas. */
export function telha(cor = '#B5553A') {
  const c = hex(cor), rnd = semente(19);
  return tex((x, y) => {
    const fila = y >> 3, lx = (x + (fila & 1 ? 4 : 0)) & 7, ly = y & 7;
    if (lx === 0 || (ly === 7 - (lx === 1 || lx === 7 ? 1 : 0))) return mul(c, .6);
    return mul(c, (lx < 4 ? 1.08 : .92) * (.95 + rnd() * .1));
  });
}

/** Lambri: a meia parede de madeira dentro das casas, com um friso em cima. */
export function lambri() {
  const w = hex('#7A5232'), W = hex('#4A3020'), c = hex('#9A6A3E'), rnd = semente(17);
  return tex((x, y) => (y < 3 ? (y === 2 ? W : c) : y > 28 || x % 8 === 7 ? W : mul(w, .94 + rnd() * .1)));
}

/** Porta de madeira fechada, em arco: o enfeite das casas em que não se entra (casa d). */
export function portaFechada() {
  const w = hex('#7A5232'), W = hex('#4A3020'), ouro = hex('#E8B84A');
  return tex((x, y) => {
    const r2 = (x - 15.5) ** 2 + (y - 12) ** 2;
    if ((y >= 12 && x >= 8 && x <= 23) || (y < 12 && r2 <= 64)) {
      if (Math.hypot(x - 20, y - 20) < 1.6) return ouro;
      return x % 4 === 3 || y === 15 || y === 27 ? W : w;
    }
    if ((y >= 12 && x >= 6 && x <= 25) || (y < 12 && r2 <= 100)) return W;
    return VAZIO;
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
    case 'grama': case 'terra': case 'palha': {
      // manchas grandes (que continuam visíveis de longe) + pouco ruído miúdo; ruído puro "ferve" ao andar
      const manchas = Array.from({ length: 10 }, () => [rnd() * 32, rnd() * 32, 3 + rnd() * 4, rnd() < .5 ? 1.13 : .86]);
      const pontos = Array.from({ length: 5 }, () => [Math.floor(rnd() * 31), Math.floor(rnd() * 31)]);
      return tex((x, y) => {
        if (pontos.some(([px, py]) => (x === px || x === px + 1) && y === py)) return b;
        let k = 1;
        for (const [mx, my, r, t] of manchas) for (const ox of [-32, 0, 32]) for (const oy of [-32, 0, 32]) if (Math.hypot(x - mx - ox, y - my - oy) < r) k = t;
        return mul(a, k * (.94 + rnd() * .1));
      });
    }
    case 'ladrilho': return tex((x, y) => { // pastilhas com um losango no meio de cada casa
      if ((x & 3) === 3 || (y & 3) === 3) return mul(a, .72);
      const d = Math.abs((x >> 2) - 3.5) + Math.abs((y >> 2) - 3.5);
      return mul(d === 3 || d === 1 ? b : a, .94 + rnd() * .1);
    });
    case 'canteiro': return tex((x, y) => {
      const d = Math.hypot((x & 15) - 7.5, (y & 15) - 7.5);
      if (d < 3) return mul(b, d < 1.5 ? 1.3 : 1);
      if (d < 5.5) return mul(b, (x + y) & 1 ? .8 : .62);
      return mul(a, .9 + rnd() * .15);
    });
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

/** Cerca (casas H): viva é arbusto com flores; madeira e ferro deixam ver através. */
export function cerca(tipo = 'viva') {
  const rnd = semente(41);
  if (tipo === 'madeira') { const w = hex('#9A6A3E'), W = hex('#5A3A22'); return tex((x, y) => (x < 4 ? (x === 3 ? W : w) : (y >= 5 && y <= 10) || (y >= 19 && y <= 24) ? mul(y === 10 || y === 24 ? W : w, .92 + rnd() * .12) : VAZIO)); }
  if (tipo === 'ferro') return grade();
  // tufos redondos de folha: o centro claro, a borda escura, e flores rosa aqui e ali
  const G = hex('#2F6B2C'), g = hex('#5FA35A'), d = hex('#1F4A1C'), F = hex('#F28CA6'), y0 = hex('#FFF0A0');
  const tufos = Array.from({ length: 14 }, () => [rnd() * 32, rnd() * 32, 4 + rnd() * 3]);
  const flores = Array.from({ length: 5 }, () => [Math.floor(rnd() * 30) + 1, Math.floor(rnd() * 30) + 1]);
  return tex((x, y) => {
    for (const [fx, fy] of flores) { const m = Math.abs(x - fx) + Math.abs(y - fy); if (m === 0) return y0; if (m === 1) return F; }
    let melhor = 9;
    for (const [tx, ty, r] of tufos) for (const ox of [-32, 0, 32]) for (const oy of [-32, 0, 32]) melhor = Math.min(melhor, Math.hypot(x - tx - ox, y - ty - oy) / r);
    // o pé da cerca fica na sombra (a tampa, 'topo', não)
    const r = rnd(), pe = tipo === 'viva' && y > 24 ? .66 : 1;
    if (melhor > 1) return mul(d, (.8 + r * .3) * pe);
    return mul(melhor < .45 ? mul(g, .9 + r * .2) : melhor < .85 ? mul(G, .95 + r * .2) : mul(d, 1.1), pe);
  });
}

/** Grade de ferro: barras com ponta, transparente entre elas. */
export function grade() {
  const f = hex('#4A4A55'), b = hex('#8A8A98');
  return tex((x, y) => {
    const barra = x % 6 < 2, faixa = (y >= 4 && y <= 5) || (y >= 26 && y <= 27);
    if (y < 3) return barra && y >= x % 6 ? f : VAZIO;
    if (barra) return x % 6 === 0 ? b : f;
    return faixa ? f : VAZIO;
  });
}

export function agua() {
  const a = hex('#3A7AC0'), b = hex('#6FB0E8'), rnd = semente(53);
  return tex((x, y) => ((x * 3 + y * 7) % 23 < 3 && (y & 3) === 1 ? b : mul(a, .92 + rnd() * .12)));
}

/** O céu numa faixa que dá a volta: em cima o azul, no meio o horizonte (da cor da névoa), nuvens e o sol. */
export function ceu(tipo = 'dia') {
  const [c1, c2] = { dia: ['#4F9BE0', '#CFE8F5'], entardecer: ['#6B4A8E', '#F2A078'], noite: ['#141838', '#3B3A6A'] }[tipo] || ['#4F9BE0', '#CFE8F5'];
  const topo = hex(c1), hor = hex(c2);
  // cada nuvem são bolhas redondas lado a lado: [x, y, raio]
  const nuvens = [[22, 52, 4], [28, 50, 5], [35, 52, 4], [86, 47, 4], [93, 44, 6], [101, 46, 5], [108, 49, 3], [150, 55, 3], [155, 53, 4], [161, 55, 3], [204, 49, 4], [211, 47, 5], [218, 50, 3]];
  return tex((x, y) => {
    if (y >= 64) return hor;
    const ds = Math.hypot(x - 180, y - 22);
    if (tipo === 'dia' && ds < 9) return ds < 7 ? [255, 240, 170] : [255, 250, 215];
    for (const [cx, cy, r] of nuvens) if (Math.hypot(x - cx, (y - cy) * 1.3) < r) return y > cy + r * .35 ? [214, 226, 240] : [255, 255, 255];
    return mix(topo, hor, Math.pow(y / 64, 1.7));
  }, 256, 128);
}

// ---------- o que se pendura na parede: fundo transparente ----------
const VAZIO = [0, 0, 0, 0];

/** Nuvem solta (sprite que anda no céu): bolhas como as do céu, base reta e sombra embaixo. n escolhe o formato (0 a 3). */
export function nuvem(n) {
  const bolhas = [[[8, 10, 6], [16, 7, 8], [25, 9, 6], [32, 11, 4]], [[7, 10, 5], [14, 8, 7], [22, 10, 5]],
    [[6, 11, 5], [13, 8, 7], [22, 6, 8], [31, 9, 6], [38, 11, 4]], [[9, 10, 6], [17, 9, 6]]][n % 4];
  const w = Math.max(...bolhas.map(([x, , r]) => x + r)) + 2;
  return tex((x, y) => {
    if (y > 14) return VAZIO;
    for (const [cx, cy, r] of bolhas) if (Math.hypot(x - cx, (y - cy) * 1.3) < r) return y > 11 ? [214, 226, 240] : [255, 255, 255];
    return VAZIO;
  }, w, 16);
}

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
  // Malvar se admirando: coroa pequena demais, bigode enrolado, manto roxo e a pedra verde do cetro
  malvar: (x, y) => {
    const f = ((x - 10) / 4.5) ** 2 + ((y - 9) / 5.5) ** 2;
    if (y >= 2 && y <= 3 && x >= 8 && x <= 12 && (y === 3 || x % 2 === 0)) return [232, 184, 74];
    if (y > 15) return x === 15 && y === 17 ? [79, 208, 138] : [107, 63, 160];
    if (f < 1) {
      if (y === 8 && (x === 8 || x === 12)) return [27, 24, 48];
      if (y === 11 && x >= 7 && x <= 13 && x !== 10) return [58, 36, 24];
      if (y === 10 && (x === 6 || x === 14)) return [58, 36, 24];
      return y < 5 ? [58, 36, 24] : [241, 201, 160];
    }
    return mix([168, 36, 58], [90, 20, 34], y / 20);
  },
  castelo: (x, y) => { // o Castelo Lume, com a Pedra da Aurora brilhando
    if (Math.hypot(x - 10, y - 4) < 1.6) return [255, 236, 170];
    if (y > 16) return [95, 163, 90];
    const torre = (x >= 3 && x <= 6 && y >= 7) || (x >= 14 && x <= 17 && y >= 7) || (x >= 7 && x <= 13 && y >= 10);
    if (torre) return x >= 9 && x <= 11 && y >= 13 ? [90, 58, 34] : (y === 7 && x % 2) ? [111, 188, 235] : [184, 170, 144];
    if (y >= 5 && y < 7 && (Math.abs(x - 4.5) <= y - 5 || Math.abs(x - 15.5) <= y - 5)) return [168, 36, 58];
    return mix([111, 188, 235], [216, 242, 255], y / 16);
  },
  gosma: (x, y) => { // uma gosma sorridente posando
    if (y > 17) return [122, 82, 50];
    if (((x - 10) / 7) ** 2 + ((y - 13) / 6) ** 2 < 1) {
      if ((y === 11 || y === 12) && (x === 7 || x === 8 || x === 12 || x === 13)) return [20, 54, 42];
      if (y === 15 && x >= 9 && x <= 11) return [31, 107, 69];
      return x < 8 && y < 10 ? [232, 255, 242] : [88, 201, 139];
    }
    return mix([242, 193, 78], [168, 36, 58], y / 20);
  },
  'natureza-morta': (x, y) => { // uma jarra, um queijo e uma maçã na mesa
    if (y > 15) return y === 16 ? [154, 106, 62] : [122, 82, 50];
    if (Math.hypot(x - 15, y - 13) < 2.6) return y < 12 && x < 15 ? [255, 140, 120] : [192, 57, 43];
    if (x >= 3 && x <= 8 && y >= 6) return x === 3 || x === 8 ? [58, 78, 122] : [107, 127, 158];
    if (y >= 11 && x >= 9 && x - 9 >= 14 - y && x <= 12) return [242, 193, 78];
    return [74, 48, 32];
  },
  mapa: (x, y) => { // o mapa do reino: pergaminho, o rio, o caminho pontilhado e o X
    if ((x === 14 || x === 16) && (y === 4 || y === 6) || (x === 15 && y === 5)) return [192, 57, 43];
    if (Math.abs(y - (14 - 3 * Math.sin(x * .45))) < 1) return [111, 176, 232];
    if (x % 3 !== 0 && Math.abs(y - (11 - x * .4)) < .6) return [122, 82, 50];
    if ((x - 5) ** 2 + (y - 5) ** 2 < 7) return [95, 163, 90];
    return (x * 7 + y * 5) % 11 === 0 ? [216, 196, 150] : [236, 218, 172];
  },
  mar: (x, y) => { if (y > 15) return mix([47, 95, 168], [27, 50, 100], (y - 15) / 6); if (x > 6 && x < 13 && y > 5 - (x === 9 || x === 10 ? 3 : 0)) return [216, 196, 162]; return mix([242, 160, 120], [255, 224, 150], y / 15); },
};
/** A placa de madeira em cima da porta de uma casa. */
export function placa(texto) {
  const c = document.createElement('canvas'); c.width = 112; c.height = 28;
  const x = c.getContext('2d');
  x.fillStyle = '#2A1A10'; x.fillRect(0, 0, 112, 28);
  x.fillStyle = '#8A5A32'; x.fillRect(2, 2, 108, 24);
  x.fillStyle = '#FFE8B0'; x.font = "bold 14px 'Trebuchet MS', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(texto, 56, 15, 102);
  return c;
}

export const TEMAS_QUADRO = Object.keys(QUADROS);

/** Estante (casa L): moldura de madeira, três prateleiras e lombadas de cores e alturas variadas. */
export function estante() {
  const madeira = hex('#7A5434'), escura = hex('#4A3020'), cores = ['#C0392B', '#2F5FA8', '#2F8F5A', '#E8B84A', '#6B3FA0', '#B8743A', '#3A4E7A', '#8E2A3A'].map(hex);
  return tex((x, y) => {
    const n = TS, prat = Math.floor(n / 3);
    if (x < 2 || x >= n - 2) return mul(madeira, x & 1 ? 0.85 : 1);
    const yy = y % prat;
    if (yy >= prat - 2) return mul(madeira, yy === prat - 1 ? 0.7 : 1); // a tábua da prateleira
    const livro = Math.floor((x - 2) / 3), k = (livro * 7 + Math.floor(y / prat) * 5) % cores.length;
    const altura = 3 + ((livro * 13 + Math.floor(y / prat) * 3) % 4); // uns livros mais baixos que outros
    if (yy < altura) return escura;
    return mul(cores[k], (x - 2) % 3 === 2 ? 0.7 : yy === altura + 1 ? 1.15 : 1);
  });
}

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

/** Lareira (casa F) vista da sala: boca de pedra com fogo; apagada, só cinza e lenha. */
export function lareira(acesa = true) {
  const pedra = hex('#8A7E6A'), escura = hex('#3A2A22'), fogo = [hex('#FFE08A'), hex('#FFB347'), hex('#E8603A')], cinza = hex('#6A6460'), lenha = hex('#5A3A22');
  return tex((x, y) => {
    const n = TS, dentro = x >= n * 0.2 && x < n * 0.8 && y >= n * 0.35;
    if (!dentro) return ((x >> 2) + (y >> 3)) % 2 ? pedra : mul(pedra, .88);
    if (y > n * 0.85 && (x + y) % 5 < 3) return lenha;
    if (!acesa) return y > n * 0.8 ? cinza : escura;
    const cx = Math.abs(x - n / 2) / (n * 0.3), alto = (n - y) / (n * 0.65) + cx * 0.6 + Math.sin(x * 1.7) * 0.08;
    return alto < 0.45 ? fogo[0] : alto < 0.7 ? fogo[1] : alto < 0.95 ? fogo[2] : escura;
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
  gosma: { altura: .42, cor: 'Lld', pal: { L: '#2F8F5A', l: '#58C98B', w: '#E8FFF2', k: '#14362A', d: '#1F6B45' }, rows: [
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
  armadura: { altura: .95, cor: 'Ww', pal: { W: '#B8BCC8', w: '#6B6F7A', k: '#1B1830', Y: '#E8B84A', r: '#8E6BD0' }, rows: [
    '......r......', '.....rr......', '....WWWWW....', '....WkkkW....', '....WWWWW....', '..WWWWWWWWW..', '.WwWWWYWWWwW.', '.Ww.WWYWW.wW.', '.W..WWWWW..W.', '....WwwwW....', '....WW.WW....', '....WW.WW....', '...WWW.WWW...'] },
  arvore: { altura: 1.5, pal: { L: '#2F6B2C', G: '#5FA35A', l: '#8FD07A', D: '#3E7A3A', T: '#7A5232' }, rows: arvore() },
  fumaca: { altura: .5, pal: { a: '#F4EEF8', b: '#C9C2D6' }, rows: ['...aa...', '.aaaab..', 'aaaabbb.', 'aaabbbba', '.abbbba.', '..bbb...'] },
  // ---------- ala 1 ----------
  rato: { altura: .3, pal: { G: '#8A7A6A', g: '#5A4A3A', k: '#1B1830', p: '#F28CA6' }, rows: ['..pp..........', '.pGGGGGGG.....', 'GGkGGGGGGG....', 'GGGGGGGGGGG..p', '.pGGGGGGGGGGp.', '...g.g..g.g...'] },
  morcego: { altura: .32, voa: .85, pal: { W: '#5B3F98', k: '#3A2C4A', w: '#FFE08A' }, rows: ['W.............W', 'WW...k...k...WW', 'WWW..kkkkk..WWW', 'WWWWkwkkkwkWWWW', '.WWWkkkkkkkWWW.', '..WW.kkkkk.WW..', '.......k.......'] },
  'rei-gosmas': { altura: 1.15, pal: { L: '#2F8F5A', l: '#58C98B', w: '#E8FFF2', k: '#14362A', d: '#1F6B45', Y: '#E8B84A', r: '#C0392B' }, rows: [
    '........Y.Y.Y...', '........YYYYY...', '........YrYrY...', '......LLLL......', '....LLllllLL....', '...LlwwllllllL..', '..LlwwlllllllL..', '.LllllllllllllL.', '.LllkkllllkkllL.', 'LlllkkllllkklllL', 'LllllllllllllllL', 'LlllllddddlllllL', '.LLllllllllllLL.', '..LLLLLLLLLLLL..'] },
  bonecotreino: { altura: .95, pal: { b: '#7A5232', B: '#4A3020', y: '#D8B860', Y: '#B89A50', r: '#C0392B', w: '#F3E3BF' }, rows: [
    '....yyyy....', '...yYyyYy...', '...yyyyyy...', '....yyyy....', '.....bb.....', 'bbbbbbbbbbbb', 'B..yyyyyy..B', '...yrrrry...', '...yrwwry...', '...yrrrry...', '...yyyyyy...', '....YyyY....', '.....bb.....', '.....bb.....', '.....bb.....', '...BBBBBB...'] },
  feno: { altura: .5, cor: 'Y', pal: { Y: '#D8B860', y: '#F0D88A', b: '#A08040' }, rows: ['.YYYYYYYYYYYY.', 'YyYyYyYyYyYyYY', 'YYYYYYYYYYYYYY', 'bbbbbbbbbbbbbb', 'YyYYyYYyYYyYYY', 'YYYYYYYYYYYYYY', 'bbbbbbbbbbbbbb', 'YYyYYyYYyYYyYY', '.YYYYYYYYYYYY.'] },
  flores: { altura: .28, cor: 'F', pal: { F: '#F28CA6', y: '#FFF0A0', G: '#3E7A3A', g: '#5FA35A' }, rows: ['.F...F..F..', 'FyF.FyF.FyF', '.F.G.F.G.F.', '.G.G.G.GG..', 'GgGgGgGgGgG', '.GGgGGgGGG.'] },
  poco: { altura: 1.1, pal: { R: '#A55D45', r: '#C9785A', b: '#7A5232', k: '#4A3020', w: '#9A6A3E', W: '#6FBCEB', S: '#9A8E7A', s: '#B8AA90' }, rows: [
    '.....RRRRRR.....', '...RRrrrrrrRR...', '.RRrrrrrrrrrrRR.', '..b..........b..', '..b.....k....b..', '..b.....k....b..', '..b....www...b..', '..b....wWw...b..', '.SSSSSSSSSSSSSS.', 'SsSSsSSSsSSsSSsS', 'SSSSSSSSSSSSSSSS', 'SsSSSsSSsSSSsSSS', 'SSSSSSSSSSSSSSSS', '.SSSSSSSSSSSSSS.'] },
  jarro: { altura: .28, pal: { k: '#4A3020', W: '#9A6A3E', w: '#7A5232' }, rows: ['.k....k.', '..kkkk..', 'WWWWWWWW', 'wWWWWWWw', '.wWWWWw.', '.wwwwww.'] },
  caixa: { altura: .45, pal: { W: '#5A3A22', w: '#B08050', r: '#C0392B' }, rows: ['.r.r..r.r.', 'WWWWWWWWWW', 'WwwwwwwwwW', 'WwWwwwwWwW', 'WwwWwwWwwW', 'WwwwWWwwwW', 'WwwwWWwwwW', 'WwwWwwWwwW', 'WwWwwwwWwW', 'WWWWWWWWWW'] },
  mesa: { altura: .45, pal: { w: '#B08050', W: '#6A4A2E', c: '#F3E3BF', r: '#C0392B' }, rows: ['...c..rc..c.....', 'wwwwwwwwwwwwwwww', 'WWWWWWWWWWWWWWWW', '.W............W.', '.W............W.', '.W............W.', '.W............W.'] },
  cama: { altura: .4, cor: 'R', pal: { W: '#6A4A2E', w: '#9A6A3E', l: '#F3E3BF', R: '#2F5FA8' }, rows: ['W..............W', 'WwwwwwwwwwwwwwwW', 'WllRRRRRRRRRRRRW', 'WllRRRRRRRRRRRRW', 'WWWWWWWWWWWWWWWW', 'W..............W'] },
  banco: { altura: .3, pal: { w: '#9A6A3E', W: '#5A3A22' }, rows: ['wwwwwwwwwwwwww', 'WWWWWWWWWWWWWW', '.W..........W.', '.W..........W.'] },
  lampiao: { altura: .6, brilha: true, pal: { k: '#3A2C2A', y: '#FFF0A0', Y: '#FFB347' }, rows: ['..kk..', '.kkkk.', 'kyYYyk', 'kYyyYk', 'kyYYyk', '.kkkk.', '..k...', '..k...', '..k...', '..k...', '.kkk..'] },
  carrinho: { altura: .55, pal: { W: '#5A3A22', w: '#9A6A3E', y: '#D8B860', k: '#3A2C2A', K: '#7A7484' }, rows: ['W............', '.W...........', '..WyyyywyyyyW', '..WWWWWWWWWWW', '..WwwwwwwwwwW', '..WWWWWWWWWWW', '....kk...kk..', '...kKKk.kKKk.', '....kk...kk..'] },
  cogumelos: { altura: .22, pal: { R: '#C0392B', r: '#E8705A', w: '#F3E3BF' }, rows: ['.RR....rr.', 'RwRR..rrwr', '.ww....ww.', '.ww..R.ww.', '.ww.RwR...', '.....w....'] },
  pedestal: { altura: .5, pal: { S: '#B8AA90', s: '#9A8E7A' }, rows: ['SSSSSSSS', '.ssssss.', '..SSSS..', '..SsSS..', '..SSsS..', '..SSSS..', '.ssssss.', 'SSSSSSSS'] },
  chave: { altura: .18, brilha: true, pal: { Y: '#C9CED6', y: '#7A7484' }, rows: ['.YYY.......', 'Y...Y......', 'Y...YYYYYYY', 'Y...Y...y.y', '.YYY.......'] },
  'estatua-leao': { altura: .75, pal: { S: '#B8B4AC', s: '#8A867E', G: '#9A8E7A', g: '#7A7060' }, rows: ['..SSSS......', '.SSsSSS.....', 'SSSsSsS.....', 'SSsSSSS.....', '.SSSSSSSSSS.', '..SSSSSSSSSS', '..SSsSSSSsSS', '..SS.SS.SS.S', '..SS.SS.SS..', 'GGGGGGGGGGGG', 'gggggggggggg'] },
  'estatua-rei': { altura: 1.7, pal: { Y: '#E8B84A', S: '#C8C4BC', s: '#8A867E', G: '#9A8E7A', g: '#7A7060' }, rows: [
    '....Y.Y.Y....', '....YYYYY....', '....SSSSS....', '....SsSsS....', '....SSSSS....', '.....sss.....', '...SSSSSSS...', '..SSSSSSSSS..', '.SS.SSSSS.SS.', '.S..SSSSS..S.', '.S..SSSSS..S.', '....SSSSS....', '...SSSSSSS...', '...SSS.SSS...', '...SS...SS...', '...SS...SS...', '..GGGGGGGGG..', '.ggggggggggg.'] },
  estatua: { altura: .85, pal: { S: '#B8B4AC', s: '#8A867E', g: '#7A7060' }, rows: ['.S.......S.', '.S..SSS..S.', '.SSSsSsSSS.', '..SSSSSSS..', '....sss....', '...SSSSS...', '...SSSSS...', '...SSSSS...', '...SS.SS...', '...SS.SS...', '..ggggggg..'] },
  'vaso-flor': { altura: .45, pal: { F: '#F28CA6', y: '#FFF0A0', G: '#3E7A3A', T: '#A55D45', t: '#C9785A' }, rows: ['.F.F..F.', 'FyFGFFyF', '.F.GG.F.', '..GGGG..', '.TTTTTT.', 'TtTTTTtT', '.TTTTTT.', '..TTTT..'] },
  santuario: { altura: .75, brilha: true, pal: { c: '#6FE0FF', C: '#3AA8E0', w: '#E8FFFF', S: '#B8AA90', s: '#9A8E7A', Y: '#E8B84A' }, rows: ['....c....', '...cCc...', '..cCwCc..', '..CwwwC..', '...CwC...', 'SSSSSSSSS', 'SsssssssS', '.SsssssS.', '.SsYsYsS.', '.SsssssS.', 'SSSSSSSSS'] },
  'bau-aberto': { altura: .46, pal: { W: '#5A3A22', w: '#9A6A3E', Y: '#E8B84A', k: '#2B1E1A' }, rows: [
    '.WWWWWWWWWWWW.', 'WwwwwwwwwwwwwW', 'WkkkkkkkkkkkkW', '.kkkkkkkkkkkk.', 'YYYYYYYYYYYYYY', 'WwwwwwYYwwwwwW', 'WwwwwwYkwwwwwW', 'WwwwwwwwwwwwwW', 'YYYYYYYYYYYYYY', '.WWWWWWWWWWWW.'] },
  saco: { altura: .4, brilha: true, pal: { S: '#B08050', s: '#8A6A44', k: '#4A3020', Y: '#E8B84A' }, rows: ['....kk....', '...kYYk...', '....kk....', '..SSSSSS..', '.SSsSSSSS.', 'SSSSSSsSSS', 'SSsSSSSSSS', 'SSSSSSSSsS', '.SSSSSSSS.'] },
  flecha: { altura: .1, brilha: true, pal: { k: '#E8ECF2', b: '#9A6A3E', W: '#C9CED6' }, rows: ['k.........', 'kk......W.', 'bbbbbbbWWW', 'kk......W.', 'k.........'] },
  dardo: { altura: .22, brilha: true, pal: { p: '#8E6BD0', P: '#C9A6FF', w: '#FFFFFF' }, rows: ['..pp..', '.pPPp.', 'pPwwPp', 'pPwwPp', '.pPPp.', '..pp..'] },
  // a Tratadora Lia (loja de pets, marco 14) e os pets: seguem o herói; também têm modelo 3D em monstros3d.js
  tratadora: { altura: 0.92, pal: { h: '#C9782E', p: '#F28CA6', s: '#F1C9A0', k: '#2A1A10', c: '#4A8A5A', C: '#2F6B3C', a: '#F3E3BF', b: '#5A3A22' }, rows: ['...hhhh...', '..hhhhhhp.', '.hhskskhh.', '.hhsssshh.', '.hhsssshh.', '.cccccccc.', 'sccaaaaccs', 'sccaaaaccs', '.ccaaaacc.', '.ccaaaacc.', '.CCCCCCCC.', '.CCCCCCCC.', '..ss..ss..', '..ss..ss..', '..bb..bb..', '.bbb..bbb.'] },
  vagalume: { altura: .22, brilha: true, pal: { y: '#FFF0A0', Y: '#FFD84A', k: '#3A2C2A', w: '#E8FFFF' }, rows: ['.w...w.', 'wwk.kww', '.wkkkw.', '..kYk..', '.yYYYy.', '..yYy..', '...y...'] },
  raposa: { altura: .38, pal: { O: '#E8823A', o: '#C0602A', w: '#FFF4E0', k: '#1B1830' }, rows: ['.O.O.........', 'OOOOO........', 'OkOkO......OO', 'OwwwO.....OOw', '.OkO.OOOOOOOw', '..OOOOOOOOO..', '..OwOOOOOwO..', '..o.o...o.o..'] },
  coruja: { altura: .4, pal: { B: '#8A6A44', b: '#5A4A3A', c: '#E8D8B0', Y: '#F2C14E', k: '#1B1830', o: '#E8823A' }, rows: ['.b.....b.', '.bBBBBBb.', 'BYYBBBYYB', 'BYkBoBkYB', 'BBBBoBBBB', 'bBcccccBb', 'bBcBcBcBb', '.Bcccccb.', '..o...o..'] },
  dragao: { altura: .45, pal: { G: '#6FBF5E', g: '#2F6B2C', w: '#FFFFFF', k: '#1B1830', r: '#F28C3A', Y: '#F2C14E' }, rows: ['..Y..Y......', '..GGGG......', '.GkGGkG.....', '.GGGGGG..rr.', '..GwwG..rrrr', '.GGGGGGGrr..', 'GGrrrrGG....', 'G.rrrrG.GG..', '..G..G...GG.'] },
  // ---- Ato 2 · Floresta (ala 1001): os monstros e o Carvalho Ancião têm também modelo 3D em monstros3d.js ----
  cogumelo: { altura: .5, cor: 'Rr', pal: { R: '#C0392B', r: '#E8705A', w: '#F3E3BF', k: '#1B1830', p: '#F28CA6' }, rows: ['...RRRR...', '..RwRRwR..', '.RRRRRRRR.', 'RRwRRRRwRR', 'RRRRRRRRRR', '..wwwwww..', '..wkwwkw..', '..wwppww..', '..wwwwww..', '.ww....ww.'] },
  lobinho: { altura: .45, cor: 'Gg', pal: { G: '#4F8A3E', g: '#2F6B2C', y: '#E8D060', k: '#1B1830', w: '#FFFFFF' }, rows: ['.G..G.......', 'GGGGG.......', 'GyGyG.....GG', 'GGkGG....GGg', '.GwG.GGGGGG.', '..GGGGgGGGG.', '..GgGGGGgG..', '..g.g...g.g.'] },
  abelha: { altura: .35, voa: .85, pal: { Y: '#F2C14E', k: '#1B1830', w: '#E8FFFF', r: '#F28CA6' }, rows: ['..w....w..', '.www..www.', '..wwYYww..', '.YYkYYkYY.', 'YrYYYYYYrY', 'kkkkkkkkkk', 'YYYYYYYYYY', '.kkkkkkkk.', '..YYYYYY..', '....kk....'] },
  'carvalho-anciao': { altura: 1.6, pal: { B: '#7A5232', b: '#4A3020', L: '#2F6B2C', l: '#5FA35A', k: '#1B1830', w: '#E8E0D0' }, rows: ['...LLLLLLLL...', '..LLlLLLlLLL..', '.LLLLLLLLLLLL.', 'LLlLLLLLLLlLLL', '.LLLLBBBBLLLL.', '..L.BBBBBB.L..', '....BkBBkB....', '....BBBBBB....', '...BBwwwwBB...', '..BBwwwwwwBB..', '.BB.BwwwwB.BB.', 'BB..BBBBBB..BB', 'B...BBbBBB...B', '....BBBBBB....', '....BbBBbB....', '...BBB..BBB...', '..BBB....BBB..', '.bbb......bbb.'] },
  armadilha: { altura: .35, pal: { S: '#D8DCE4', s: '#7A7484', b: '#4A3A2E' }, rows: ['..S...S..', '.SS..SS.S', '.SS.SSS.S', 'sSSsSSSsS', 'bbbbbbbbb', 'bbbbbbbbb'] },
  // ---- Ato 2 · Lago Espelhado (ala 1002) ----
  caranguejo: { altura: .35, cor: 'Rr', pal: { R: '#D8573A', r: '#F28C5A', k: '#1B1830', w: '#FFFFFF' }, rows: ['R..........R', 'RR........RR', '.RR.w..w.RR.', '..RRkRRkRR..', '.RRRRRRRRRR.', 'RRrRRRRRRrRR', '.R.R.RR.R.R.', 'R...R..R...R'] },
  sapo: { altura: .32, cor: 'Gg', pal: { G: '#5FA35A', g: '#3E7A3A', y: '#FFE08A', k: '#1B1830', p: '#F28CA6' }, rows: ['.yy....yy.', 'ykyGGGGyky', 'GGGGGGGGGG', 'GGppppppGG', '.GGGGGGGG.', 'gGgGGGGgGg', 'gg.g..g.gg'] },
  peixe: { altura: .3, voa: .8, cor: 'Bb', pal: { B: '#4A8AC8', b: '#2F5F98', w: '#E8F4FF', k: '#1B1830' }, rows: ['.....ww.....', '....wwww....', '.BBBBBBBB.bb', 'BkBBBBBBBbbb', 'BBBBBBBBB.bb', '.BBBBBBBB...', '....ww......'] },
  tentaculo: { altura: 1.0, pal: { C: '#8FD8E8', c: '#4A9AB8', w: '#E8FFFF' }, rows: ['..CC..', '.CCw..', '.CC...', '..CC..', '..cCC.', '...CC.', '..CCw.', '.CCC..', '.CCc..', 'cCCCC.', 'cCwCCc', 'cccccc'] },
  'kraken-cristal': { altura: 1.5, pal: { C: '#8FD8E8', c: '#4A9AB8', w: '#E8FFFF', k: '#1B1830', y: '#FFE08A' }, rows: ['....wCCCw.....', '...CCCCCCC....', '..CCwCCCCCC...', '..CCCCCCCwC...', '..CykCCCkyC...', '..CCCCCCCCC...', '...CCcccCC....', '.C.C.C.C.C.C..', 'C..C.C.C.C..C.', 'C.C..C.C..C.C.', '.C..C...C..C..', 'cc.cc...cc.cc.'] },
  jato: { altura: .9, brilha: true, pal: { w: '#E8FFFF', b: '#8FD8E8', B: '#4A9AB8' }, rows: ['..w..', '.wbw.', '.bwb.', 'wbBbw', 'bBwBb', 'BbbbB', 'bBBBb'] },
  // ---- Ato 2 · Formigueiro Real (ala 1003) ----
  formiga: { altura: .25, cor: 'Rr', pal: { R: '#A8452A', r: '#C8653A', k: '#1B1830' }, rows: ['.k......k.', '..k....k..', '...RRRR...', '..RkRRkR..', '..RRRRRR..', 'k.RRRRRR.k', '.kRRRRRRk.', 'k..RrrR..k', '..RRRRRR..', '.RRRRRRRR.', '..RRRRRR..', '.k.k..k.k.'] },
  'formiga-soldado': { altura: .42, cor: 'Rr', pal: { R: '#7A2A1A', r: '#A84A2A', y: '#E8D8B0', k: '#1B1830' }, rows: ['y........y', '.y......y.', '..RRRRRR..', '.RkRRRRkR.', '.RRRRRRRR.', 'k.yRRRRy.k', '.kRRRRRRk.', 'k.RRrrRR.k', '..RRRRRR..', '.RRRRRRRR.', 'RRRRRRRRRR', '.RRRRRRRR.', 'k.k.kk.k.k'] },
  besouro: { altura: .45, cor: 'Bb', pal: { B: '#3E6E8A', b: '#8FD0E8', k: '#1B1830' }, rows: ['..k....k..', '...kBBk...', '..BBBBBB..', '.BBbBBbBB.', 'BBBBBBBBBB', 'BbBBBBBBbB', 'BBBBbbBBBB', '.BBBBBBBB.', 'k.k.kk.k.k'] },
  'imperatriz-formigas': { altura: 1.4, pal: { R: '#8A3A2A', r: '#B85A3A', Y: '#F2C14E', k: '#1B1830', y: '#E8D8B0', w: '#E8F0FF' }, rows: ['...Y.Y..Y.Y...', '...YYYYYYYY...', '....RRRRRR....', '...RkRRRRkR...', '...RRRRRRRR...', '.y..RyRRyR..y.', '..y.RRRRRR.y..', '....RRRRRR....', '..wwRRRRRRww..', '.wwwRRRRRRwww.', '.ww.RRrrRR.ww.', '....RRRRRR....', '...RRRRRRRR...', '..RRrRRRRrRR..', '..RRRRRRRRRR..', '.k.k.k..k.k.k.'] },
  acido: { altura: .25, brilha: true, pal: { g: '#8ED86F', G: '#C8F0A0' }, rows: ['.gg.', 'gGGg', 'gGGg', '.gg.'] },
  // ---- Ato 2 · Picos Gelados (ala 1004) ----
  cabra: { altura: .5, cor: 'Ww', pal: { W: '#E8E8E8', w: '#B8B8C0', k: '#1B1830', h: '#8A6A44' }, rows: ['h.h.........', '.hh.........', 'WWWW......W.', 'WkWW....WWWW', '.WWwWWWWWWW.', '..WWWWWWWWW.', '..WwWWWWwW..', '..w.w...w.w.'] },
  'morcego-cristal': { altura: .32, voa: .85, pal: { W: '#8FD8FF', k: '#3A5A8A', w: '#FFFFFF' }, rows: ['W.............W', 'WW...k...k...WW', 'WWW..kkkkk..WWW', 'WWWWkwkkkwkWWWW', '.WWWkkkkkkkWWW.', '..WW.kkkkk.WW..', '.......k.......'] },
  'urso-gelo': { altura: .8, cor: 'Ww', pal: { W: '#F0F4F8', w: '#C8D0DC', k: '#1B1830', b: '#8FB0D8' }, rows: ['.W....W.', 'WWWWWWWW', 'WkWWWWkW', 'WWWbbWWW', '.WWkkWW.', 'WWWWWWWW', 'WWwWWwWW', 'WWWWWWWW', '.WW..WW.', '.ww..ww.'] },
  'dragao-inverno': { altura: 1.5, pal: { B: '#8FB8E8', b: '#5A7AA8', w: '#E8F4FF', k: '#1B1830' }, rows: ['......BB........', '.....BBBB.......', '....BkBBkB......', '....BBBBBB......', '.....BwwB....w..', 'w...BBBBBB..ww..', 'ww.BBBBBBBB.www.', 'wwwBBbbbbBBwww..', '.wwBBbBBbBBww...', '...BBBBBBBB.....', '...BB.BB.BB.....', '..BB...B..BB.BBb', '..bb......bbbb..'] },
  gelo: { altura: .3, brilha: true, pal: { w: '#E8F4FF', b: '#8FD8FF' }, rows: ['.w.', 'wbw', 'wbw', '.b.'] },
  // ---- Ato 2 · Torre dos Espelhos (ala 1005); a armadura espelhada e o Malvar gigante ficam logo depois de SPRITES ----
  reflexo: { altura: .9, pal: { V: '#8C6F9A', v: '#5A3A6A', w: '#E8DFF0', k: '#1B1830' }, rows: ['...vvv...', '..vVVVv..', '..VwVwV..', '..VVVVV..', '...VVV...', '.vVVVVVv.', 'vVVwVwVVv', 'V.VVVVV.V', 'V.VVVVV.V', '..VV.VV..', '..VV.VV..', '..vv.vv..'] },
  gargula: { altura: .5, voa: .8, pal: { S: '#9A9AA8', s: '#6A6A78', y: '#FFE08A', k: '#1B1830' }, rows: ['s..........s', 'ss..s..s..ss', 'sss.SSSS.sss', 'ssssSySySsss', '.sssSSSSsss.', '..ss.SS.ss..', '....S..S....'] },
  'luz-orbe': { altura: .35, brilha: true, pal: { y: '#FFF8D0', Y: '#FFE08A', w: '#FFFFFF' }, rows: ['..yyy..', '.yYYYy.', 'yYwwwYy', 'yYwwwYy', 'yYwwwYy', '.yYYYy.', '..yyy..'] },
  raiz: { altura: .7, pal: { B: '#7A5232', b: '#4A3020', l: '#5FA35A' }, rows: ['...l..', '..Bl..', '..BB..', '.bBB..', '.BBb.l', '.BBBBl', 'bBBBB.', 'BBbBBb'] },
  castanha: { altura: .22, brilha: true, pal: { B: '#7A4A22', b: '#4A2A12', y: '#C9A060' }, rows: ['..yy..', '.yyyy.', 'BBBBBB', 'BbBBBB', 'BBBBbB', '.BBBB.'] },
  // pets novos (2026-12-09): os de enfeite e os que ajudam
  pintinho: { altura: .22, pal: { Y: '#FFE08A', y: '#F2C14E', o: '#E8823A', k: '#1B1830' }, rows: ['..YYY...', '.YkYY...', 'oYYYY...', '.YYYYYY.', '.YyYYYYY', '..YYYYY.', '...o.o..'] },
  gatinho: { altura: .3, pal: { C: '#9A9AA8', c: '#6A6A78', p: '#F28CA6', k: '#1B1830', w: '#FFFFFF' }, rows: ['C.C.......', 'CCC.......', 'kCk.....C.', 'CpC....C..', '.CCCCCCC..', '.CwCCCwC..', '.C.C.C.C..'] },
  coelho: { altura: .32, pal: { W: '#F3F3F3', w: '#D8D8E0', p: '#F28CA6', k: '#1B1830' }, rows: ['.W.W....', '.W.W....', '.WpW....', 'WkWkW...', 'WWpWWWW.', '.WWWWWWW', '.WWWWWWw', '..w..w..'] },
  tartaruga: { altura: .28, pal: { G: '#5FA35A', g: '#3E7A3A', B: '#8A6A44', b: '#5A4A34', k: '#1B1830' }, rows: ['....BBBB....', '..BBbBBbBB..', '.BBBBBBBBBB.', 'GBbBBBBBBbBG', 'kGBBBBBBBBG.', '.G.G....G.G.'] },
  fenix: { altura: .45, brilha: true, pal: { R: '#E8533A', O: '#F2A03A', Y: '#FFE08A', k: '#1B1830' }, rows: ['...YY.....', '..YRRY....', '..RkRR....', '.ORRRR..OO', 'OORRRRRROO', '.OORRRROO.', '..YRRRRY..', '...Y..Y...'] },
  esquilo: { altura: .3, pal: { O: '#C9783A', o: '#8A4A22', w: '#F3E3BF', k: '#1B1830' }, rows: ['.OO.......OO', 'OkO......OOO', 'OOOw....OOOo', '.OO.....OOo.', '.OOOOOOOOO..', 'OwwOOOOOO...', '.O..O.O.O...'] },
  // marco 22: o Capitão Brás, que aluga os mercenários
  capitao: { altura: 1.0, pal: { h: '#3A2A1A', s: '#E8B48A', k: '#1B1830', c: '#7A2A1E', C: '#3A2A1A', a: '#C9CED6', Y: '#E8B84A', b: '#2A1A10' }, rows: ['...hhhh...', '..hhhhhh..', '..hskskh..', '..shhhhs..', '...ssss...', '.aaaaaaaa.', 'saacYcaaas', 'saacccaaas', '.cccccccc.', '.cccccccc.', '.CCCCCCCC.', '.CCCCCCCC.', '..CC..CC..', '..CC..CC..', '..bb..bb..', '.bbb..bbb.'] },
  // Arena dos Desafios: o organizador (cartola listrada, bigode e a trombeta) e o Cristal de Volta, apagado e aceso
  organizador: { altura: 1.05, pal: { h: '#C0392B', y: '#F2C14E', s: '#E8B48A', k: '#1B1830', b: '#3A2416', c: '#2F5FA8', C: '#5A3A22', a: '#EADFC4' }, rows: ['...hhhh...', '...yyyy...', '..hhhhhh..', '..hskskh..', '..sbbbbs..', '...ssss...', '.cccaaccc.', 'sccayyaccs', 'sccaaaacyy', '.ccayyacyy', '.cccccccc.', '.cccccccc.', '..CC..CC..', '..CC..CC..', '..bb..bb..', '.bbb..bbb.'] },
  portal: { altura: 1.1, pal: { S: '#B8AA90', s: '#7A6E5A', c: '#4A6A9A', C: '#7A92B8' }, rows: ['....cc....', '...cCcc...', '..ccCccc..', '..ccCccc..', '...cccc...', '....cc....', '..........', '...SSSS...', '....ss....', '....ss....', '...SSSS...', '..SSSSSS..', '.ssssssss.'] },
  'portal-aceso': { altura: 1.1, brilha: true, pal: { S: '#B8AA90', s: '#7A6E5A', c: '#4FD8FF', C: '#FFFFFF' }, rows: ['....cc....', '...cCcc...', '.CccCcccC.', '..ccCccc..', '...cccc...', '.C..cc..C.', '....CC....', '...SSSS...', '....ss....', '....ss....', '...SSSS...', '..SSSSSS..', '.ssssssss.'] },
  // marco 21: a Mercadora Noturna e os brinquedos do Pipo (só 2D, como a decoração)
  noturna: { altura: 0.95, pal: { H: '#5B3F98', h: '#3A2A5A', s: '#F1C9A0', k: '#2A1A10', y: '#FFE08A', c: '#2A1A3A' }, rows: ['...HHHH...', '..HHHHHH..', '.HHskskHH.', '.HHssssHH.', '.HHHssHHH.', '.HHHHHHHH.', 'yHHHHHHHHs', 'yHhhhhhHHs', '.HhhhhhhH.', '.HhhhhhhH.', '.HHHHHHHH.', '.HHHHHHHH.', '..HH..HH..', '..HH..HH..', '..cc..cc..', '.ccc..ccc.'] },
  urso: { altura: .3, pal: { B: '#A0683A', b: '#7A4A22', k: '#1B1830', r: '#C0392B' }, rows: ['.B....B.', 'BBBBBBBB', '.BkBBkB.', '.BBbbBB.', '..BBBB..', '.rrrrrr.', 'BBBBBBBB', '.BB..BB.'] },
  piao: { altura: .26, pal: { R: '#C0392B', Y: '#F2C14E', W: '#E8ECF2', k: '#5A3A22' }, rows: ['...kk...', '..RRRR..', '.YYYYYY.', 'RRRRRRRR', '.WWWWWW.', '..RRRR..', '...YY...', '....k...'] },
  cavalinho: { altura: .34, pal: { W: '#E8D8B0', w: '#B8A880', k: '#1B1830', r: '#C0392B', b: '#7A5232' }, rows: ['....WW...', '...WkWW..', '..rWWWW..', '..WW.....', '.WWWWWWW.', '.WWWWWWWw', '.b.b.b.b.', 'bbbbbbbbb'] },
  boneca: { altura: .32, pal: { Y: '#E8B84A', s: '#F1C9A0', k: '#1B1830', P: '#F28CA6', w: '#FFFFFF' }, rows: ['..YYYY..', '.YssssY.', '.YskskY.', '..ssss..', '.PPPPPP.', 'PPwPPwPP', '.PPPPPP.', '..s..s..'] },
  mercador: { altura: 0.95, pal: { h: '#6A4A2E', s: '#F1C9A0', k: '#2A1A10', c: '#C0392B', C: '#5A3A22', a: '#EADFC4', b: '#3A2A1A' }, rows: ['...hhhh...', '..hhhhhh..', '..hskskh..', '..ssssss..', '...ssss...', '.cccccccc.', 'sccaaaaccs', 'sccaaaaccs', '.ccaaaacc.', '.ccaaaacc.', '.CCCCCCCC.', '.CCCCCCCC.', '..CC..CC..', '..CC..CC..', '..bb..bb..', '.bbb..bbb.'] },
  ferreira: { altura: 0.95, pal: { h: '#A8432A', s: '#D9A27A', k: '#2A1A10', c: '#5A5A66', C: '#3A3A44', a: '#6A4A2E', b: '#2A1A10' }, rows: ['...hhhh...', '..hhhhhh..', '..hskskh..', '..ssssss..', '...ssss...', '.cccccccc.', 'sccaaaaccs', 'sccaaaaccs', '.ccaaaacc.', '.ccaaaacc.', '.CCCCCCCC.', '.CCCCCCCC.', '..CC..CC..', '..CC..CC..', '..bb..bb..', '.bbb..bbb.'] },
  curandeira: { altura: 0.9, pal: { h: '#E8ECF2', s: '#F1C9A0', k: '#2A1A10', c: '#2F7A55', C: '#2F7A55', a: '#6FD87A', b: '#3A2A1A' }, rows: ['...hhhh...', '..hhhhhh..', '..hskskh..', '..ssssss..', '...ssss...', '.cccccccc.', 'sccaaaaccs', 'sccaaaaccs', '.ccaaaacc.', '.ccaaaacc.', '.CCCCCCCC.', '.CCCCCCCC.', '..CC..CC..', '..CC..CC..', '..bb..bb..', '.bbb..bbb.'] },
  dora: { altura: 0.85, pal: { h: '#C9CED6', s: '#E8B898', k: '#2A1A10', c: '#8C6F9A', C: '#5B3F98', a: '#B8AA90', b: '#3A2A1A' }, rows: ['...hhhh...', '..hhhhhh..', '..hskskh..', '..ssssss..', '...ssss...', '.cccccccc.', 'sccaaaaccs', 'sccaaaaccs', '.ccaaaacc.', '.ccaaaacc.', '.CCCCCCCC.', '.CCCCCCCC.', '..CC..CC..', '..CC..CC..', '..bb..bb..', '.bbb..bbb.'] },
  pipo: { altura: 0.6, pal: { h: '#E8B84A', s: '#F1C9A0', k: '#2A1A10', c: '#2F5FA8', C: '#6A4A2E', a: '#2F5FA8', b: '#3A2A1A' }, rows: ['...hhhh...', '..hhhhhh..', '..hskskh..', '..ssssss..', '...ssss...', '.cccccccc.', 'sccaaaaccs', 'sccaaaaccs', '.ccaaaacc.', '.ccaaaacc.', '.CCCCCCCC.', '.CCCCCCCC.', '..CC..CC..', '..CC..CC..', '..bb..bb..', '.bbb..bbb.'] },
  mural: { altura: 1.2, pal: { W: '#6A4A2E', o: '#B07A48', y: '#F3E3BF', r: '#C0392B', b: '#2F5FA8' }, rows: ['WWWWWWWWWWWW', 'WooooooooooW', 'WoyyoyyyoroW', 'WoyyoyyyoooW', 'WooooooooooW', 'WobboyyyoyyW', 'WoooooyyoyyW', 'WooooooooooW', 'WWWWWWWWWWWW', '.W........W.', '.W........W.', '.W........W.', '.W........W.', 'WW........WW'] },
  fonte: { altura: 1.1, pal: { S: '#B8AA90', s: '#8A7E6A', b: '#6FB0FF', B: '#C9E4FF' }, rows: ['.....bb.....', '....bBBb....', '...b.bb.b...', '.....SS.....', '....SSSS....', '..b..SS..b..', '.b...SS...b.', 'SSSSSSSSSSSS', 'SbBbBbBbBbBS', 'SBbBbBbBbBbS', 'SSSSSSSSSSSS', '.SssssssssS.'] },
  barraca: { altura: 1.2, cor: 'R', pal: { R: '#C0392B', w: '#F3E3BF', P: '#6A4A2E', W: '#5A3A22', o: '#B08050', p: '#C04F8A', g: '#3AA060' }, rows: ['RwRwRwRwRwRw', 'RwRwRwRwRwRw', '.RwRwRwRwRw.', '.P........P.', '.P........P.', '.P........P.', '.WWWWWWWWWW.', '.WpogpogpoW.', '.WooooooooW.', '.WooooooooW.'] },
  bigorna: { altura: .45, pal: { k: '#3A3A44', K: '#6B6F7A', r: '#FF7A30', W: '#5A3A22' }, rows: ['kKKKKKKKKk..', '.kkKKKKKkkkk', '...kKKKk....', '...kkkkk....', '..WWWWWWW...', '..WWWWWWW...'] },
  caldeirao: { altura: .5, brilha: true, pal: { k: '#2A2A30', K: '#4A4A55', g: '#6FD87A', G: '#B8F7A0' }, rows: ['..g.G..g..', '.gGgggGgg.', 'kKKKKKKKKk', 'kKggGggGKk', 'kKKKKKKKKk', '.kKKKKKKk.', '..kkkkkk..', '.k......k.'] },
  armadilha: { altura: .14, pal: { k: '#3A3A44', K: '#8A8A98', W: '#6A4A2E' }, rows: ['K.K.K.K.K.', 'kKkKkKkKkK', 'WWWWWWWWWW'] },
  'bola-fogo': { altura: .32, brilha: true, pal: { r: '#C0392B', o: '#FF7A30', y: '#FFE08A', w: '#FFFFFF' }, rows: ['..rrrr..', '.roooor.', 'roooyyor', 'royywyor', 'royywyor', 'roooyyor', '.roooor.', '..rrrr..'] },
  golem: { altura: .95, cor: 'Ss', pal: { S: '#A8835A', s: '#7A5A3A', k: '#2A1A10', y: '#FFB347' }, rows: ['...SSSS...', '..SSSSSS..', '..SykkyS..', '..SSSSSS..', 'SSSSSSSSSS', 'SsSSSSSSsS', 'SsSSssSSsS', 'SS.SSSS.SS', 'Ss.SSSS.sS', '...SSSS...', '..SS..SS..', '..Ss..sS..', '.sss..sss.'] },
  'cozinheiro-pedra': { altura: 1.35, pal: { S: '#9A8E7A', s: '#6B6050', k: '#2A1A10', y: '#FF7A30', w: '#F3E3BF', W: '#C9B890', r: '#7A2A3A' }, rows: ['...wwwwww...', '..wwwwwwww..', '..wWwwwwWw..', '...SSSSSS...', '..SSykkySS..', '..SSSSSSSS..', '...SrrrrS...', 'SSSwwwwwwSSS', 'SsSwwwwwwSsS', 'SsSwWwwWwSsS', 'SS.wwwwww.SS', 'Ss.wwwwww.sS', '...SSSSSS...', '...SS..SS...', '..sSS..SSs..', '.sss....sss.'] },
  pao: { altura: .22, pal: { b: '#8A6A44', B: '#B08A62', y: '#D8B880' }, rows: ['..bbbb..', '.bByyBb.', 'bByyyyBb', 'bBBBBBBb', '.bbbbbb.'] },
  cozinheiro: { altura: .9, pal: { h: '#E8ECF2', s: '#F1C9A0', k: '#2A1A10', c: '#F3E3BF', C: '#6A4A2E', a: '#FFFFFF', b: '#3A2A1A' }, rows: ['..hhhhhh..', '..hhhhhh..', '..hskskh..', '..ssssss..', '...ssss...', '.cccccccc.', 'sccaaaaccs', 'sccaaaaccs', '.ccaaaacc.', '.ccaaaacc.', '.CCCCCCCC.', '.CCCCCCCC.', '..CC..CC..', '..CC..CC..', '..bb..bb..', '.bbb..bbb.'] },
  alavanca: { altura: .55, pal: { k: '#3A3A44', K: '#8A8A98', r: '#C0392B', W: '#5A3A22' }, rows: ['......rr', '.....rr.', '....kk..', '...kk...', '..kk....', 'WWWWWWWW', 'WKKKKKKW', 'WWWWWWWW'] },
  'mesa-longa': { altura: .45, pal: { w: '#F3E3BF', r: '#7A2A3A', W: '#6A4A2E', y: '#E8B84A' }, rows: ['.y....y.....', 'wwwwwwwwwwww', 'rrrrrrrrrrrr', 'wwwwwwwwwwww', '.W........W.', '.W........W.', '.W........W.'] },
  cadeira: { altura: .5, pal: { W: '#6A4A2E', w: '#9A6A3E', r: '#7A2A3A' }, rows: ['.W....W.', '.WwwwwW.', '.WwrrwW.', '.WwwwwW.', 'WWWWWWWW', 'wrrrrrrw', 'W......W', 'W......W'] },
  candelabro: { altura: .6, brilha: true, pal: { y: '#FFF0A0', Y: '#FFB347', b: '#C9962E' }, rows: ['y...y...y', 'Y...Y...Y', 'b...b...b', 'bbbbbbbbb', '....b....', '....b....', '...bbb...', '..bbbbb..'] },
  armario: { altura: 1.2, pal: { W: '#5A3A22', w: '#9A6A3E', p: '#E8ECF2', b: '#6FB0FF' }, rows: ['WWWWWWWWWW', 'WpbpWpbpbW', 'WWWWWWWWWW', 'WbpbWpbpbW', 'WWWWWWWWWW', 'WwwwWwwwwW', 'WwwwWwwwwW', 'WwwwWwwwwW', 'WWWWWWWWWW', 'W........W'] },
  forno: { altura: .9, brilha: true, pal: { S: '#A8835A', s: '#7A5A3A', k: '#2A1A10', y: '#FFE08A', o: '#FF7A30', r: '#C0392B' }, rows: ['..SSSSSS..', '.SSSSSSSS.', 'SSsSSSSsSS', 'SSkkkkkkSS', 'SkoyyyyokS', 'SkryoyyrkS', 'SkrroorrkS', 'SSkkkkkkSS', 'SSSSSSSSSS', 'ssssssssss'] },
  panelas: { altura: .4, pal: { k: '#3A3A44', K: '#8A8A98', c: '#C9785A', C: '#A55D45' }, rows: ['k...k...k.', 'k...k...k.', 'KK..cc..KK', 'KKK.CCC.KK', 'KKK.CCC.KK', '.K...C...K'] },
  queijos: { altura: .35, pal: { y: '#F2C14E', Y: '#C9962E', w: '#FFE9A8' }, rows: ['....yyyy..', '...ywwyyy.', '...YYYYYY.', 'yyyy......', 'ywwyy.yyyy', 'YYYYY.YwwY', '......YYYY'] },
  'saco-farinha': { altura: .45, pal: { w: '#EADFC4', W: '#C9B890', b: '#8A6A44' }, rows: ['...bb...', '..wwww..', '.wwwwww.', 'wwWwwWww', 'wwwwwwww', 'wWwwwwWw', 'wwwwwwww', '.WWWWWW.'] },
  lencol: { altura: 1.2, pendurado: true, pal: { k: '#5A3A22', w: '#F3E3BF', W: '#D8CCB0', r: '#7A2A3A' }, rows: ['kkkkkkkkkkkkkk', '.wwwwww.wwwww.', '.wWwwww.wwWww.', '.wwwrww.wwwww.', '.wwwwww.wwrww.', '.wwWwww.wWwww.', '.wwwwww.wwwww.', '.wwwww...www..', '..ww......w...'] },
  teia: { altura: .6, pendurado: true, pal: { w: '#E8ECF2' }, rows: ['w.....w.....w', '.w....w....w.', '..w...w...w..', '...wwwwwww...', 'wwww.www.wwww', '...wwwwwww...', '..w...w...w..', '.w....w....w.'] },
  cristal: { altura: .45, brilha: true, pal: { c: '#A8D8F8', C: '#5FA8E0', w: '#FFFFFF' }, rows: ['...c...', '..cwc..', '..cwC..', '.ccwCc.', '.cwcCC.', 'ccwcCCc', '.CCCCC.'] },
  poca: { altura: .04, pal: { b: '#6FB0FF', B: '#3A78C0' }, rows: ['..bbbbbb..', '.bBbbbbbBb', 'bbbbBbbbbb', '.bbbbbbBb.'] },
  'pilha-pratos': { altura: .3, pal: { w: '#F3E3BF', b: '#6FB0FF' }, rows: ['.wwwwww.', 'bbbbbbbb', '.wwwwww.', 'bbbbbbbb', '.wwwwww.', 'bbbbbbbb'] },
  livro: { altura: .45, cor: 'Pp', pal: { P: '#6B3FA0', p: '#4A2A70', w: '#F3E3BF', k: '#1B1830', y: '#E8B84A' }, rows: ['P..........P', 'PP........PP', 'PPP.wwww.PPP', 'PPPwwwwwwPPP', 'pPPwkwwkwPPp', 'pPPwwwwwwPPp', '.pPPwwwwPPp.', '..ppPyyPpp..', '....pyyp....'] },
  sombra: { altura: .95, pal: { k: '#1B1830', K: '#2E2A4A', v: '#B07CFF', V: '#E0C8FF' }, rows: ['...kkkk...', '..kKKKKk..', '.kKKKKKKk.', '.kKvKKvKk.', '.kKVKKVKk.', '.kKKKKKKk.', 'kKKKKKKKKk', 'kKKKKKKKKk', 'kKKKKKKKKk', '.kKKKKKKk.', '.kKKkKKKk.', '..kK.kKk..', '..k...k...'] },
  grimorio: { altura: 1.15, pal: { P: '#6B3FA0', p: '#4A2A70', w: '#F3E3BF', W: '#D8CCB0', k: '#1B1830', y: '#E8B84A', r: '#C0392B', v: '#B07CFF' }, rows: ['PPPPPPP..PPPPPPP', 'PyyyyyP..PyyyyyP', 'PywwwwwwwwwwwwyP', 'PwwwWwwwwwwWwwwP', 'PwwkkwwwwwwkkwwP', 'PwwvkwwwwwwvkwwP', 'PwwwwwwwwwwwwwwP', 'PwwkkkkkkkkkkwwP', 'PwwkwkwkwkwkkwwP', 'PwwkrrrrrrrrkwwP', 'PwwkkwkwkwkkkwwP', 'PwwwwwwwwwwwwwwP', 'PywwwwwWWwwwwwyP', 'PyyyyyPppPyyyyyP', 'pppppppppppppppp'] },
  letra: { altura: .3, brilha: true, pal: { v: '#B07CFF', V: '#E0C8FF' }, rows: ['.vvvv.', 'vVVVVv', 'vV..Vv', 'vVVVVv', 'vV..Vv', 'vv..vv'] },
  selo: { altura: .4, brilha: true, pal: { y: '#FFE08A', Y: '#E8B84A', w: '#FFFFFF', P: '#6B3FA0' }, rows: ['..y..y..', '.yPPPPy.', 'yPwwwwPy', '.PwYYwP.', '.PwYYwP.', 'yPwwwwPy', '.yPPPPy.', '..y..y..'] },
  braseiro: { altura: .7, brilha: true, pal: { y: '#FFE08A', o: '#FF7A30', r: '#C0392B', k: '#3A3A44', K: '#8A8A98' }, rows: ['...y.y...', '..yoyoy..', '.yooroo..', '.ooroooy.', 'KKKKKKKKK', '.KkkkkkK.', '...kKk...', '...kKk...', '..kkKkk..', '.kkkkkkk.'] },
  globo: { altura: .9, pal: { b: '#3A78C0', B: '#6FB0FF', g: '#58C98B', y: '#C9962E', W: '#5A3A22' }, rows: ['...yyyy...', '..ybBBby..', '.ybgBBbBy.', 'ybggBbBBby', 'yBBgbbgBBy', 'ybBBbggBby', '.ybBBgBby.', '..ybbbby..', '...yyyy...', '....WW....', '...WWWW...', '..WWWWWW..'] },
  atril: { altura: .8, pal: { W: '#5A3A22', w: '#9A6A3E', p: '#F3E3BF', k: '#1B1830' }, rows: ['pppp.pppp', 'pkpp.pkpp', 'pppp.pppp', 'WWWWWWWWW', '...WWW...', '....W....', '....W....', '....W....', '...www...', '..wwwww..'] },
  'pilha-livros': { altura: .35, pal: { r: '#C0392B', b: '#2F5FA8', g: '#2F8F5A', y: '#E8B84A', P: '#6B3FA0' }, rows: ['..rrrrr..', '.bbbbbbb.', '..yyyyyy.', 'gggggggg.', '.PPPPPPPP', 'rrrrrrrr.'] },
  'escada-biblioteca': { altura: 1.5, pal: { W: '#7A5434', w: '#A87A4E' }, rows: ['W....W', 'WwwwwW', 'W....W', 'W....W', 'WwwwwW', 'W....W', 'W....W', 'WwwwwW', 'W....W', 'W....W', 'WwwwwW', 'W....W'] },
  telescopio: { altura: 1.1, pal: { y: '#C9962E', Y: '#E8B84A', k: '#3A3A44', b: '#2F5FA8' }, rows: ['.........YY', '........yYy', '.......yYy.', '......yYy..', '.....yYy...', '....bYy....', '...bbb.....', '....k......', '...k.k.....', '..k...k....', '.k.....k...'] },
  bibliotecario: { altura: .9, pal: { s: '#F1C9A0', k: '#2A1A10', g: '#B8B4AC', c: '#3A4E7A', C: '#2A3A5A', y: '#E8B84A', b: '#3A2A1A' }, rows: ['...gggg...', '..gssssg..', '..sksksg..', '..yssssy..', '...gggg...', '.cccccccc.', 'scccyycccs', 'scccccccss', '.cccccccc.', '.cccccccc.', '.CCCCCCCC.', '.CCCCCCCC.', '..CC..CC..', '..CC..CC..', '..bb..bb..', '.bbb..bbb.'] },
  vaso: { altura: .6, pal: { b: '#3A4E7A', B: '#6B7F9E', w: '#E6DCC8' }, rows: ['..bbbb..', '...bb...', '..bBBb..', '.bBwwBb.', 'bBwBBwBb', 'bBBBBBBb', '.bBBBBb.', '..bbbb..'] },
  aranha: { altura: .45, cor: 'Aa', pal: { A: '#A55D45', a: '#7A3E2E', k: '#1B1830', w: '#FFFFFF', y: '#FFE08A' }, rows: ['k...aaaa...k', '.k.aAAAAa.k.', '..aAAAAAAa..', 'kaAwkAAwkAak', '.aAwwAAwwAa.', 'kaAAAAAAAAak', '.kaAAyyAAak.', 'k..aaaaaa..k', '..k......k..'] },
  'rainha-aranha': { altura: 1.2, pal: { A: '#6B3FA0', a: '#4A2A70', k: '#1B1830', w: '#FFFFFF', y: '#E8B84A', Y: '#FFE08A', r: '#F28CA6', v: '#B07CFF' }, rows: ['.....y.Y.y.....', '.....yyyyy.....', '....aAAAAAa....', 'k..aAwkAwkAa..k', '.k.aAwwAwwAa.k.', '..kaAAAAAAAak..', 'k..aAAArAAAa..k', '.kaAAAAAAAAAak.', 'k.aAAvAAAvAAa.k', '.kaAAAvAvAAAak.', 'k..aAAAvAAAa..k', '.k..aAAAAAa..k.', 'k....aaaaa....k', '.k.........k...'] },
  'teia-bola': { altura: .35, brilha: true, pal: { w: '#F3F6FA', W: '#C8D0DC' }, rows: ['.w.w.w.', 'wWwWwWw', '.wWWWw.', 'wWWwWWw', '.wWWWw.', 'wWwWwWw', '.w.w.w.'] },
  tochao: { altura: .9, pal: { k: '#3A3A44', K: '#8A8A98', W: '#5A3A22', w: '#2A1A10' }, rows: ['.wwwww.', 'wWwWwWw', '.KKKKK.', '..kKk..', '...k...', '...k...', '...k...', '...k...', '..kKk..', '.kkkkk.'] },
  'ovos-aranha': { altura: .35, brilha: true, pal: { o: '#E0C8FF', O: '#B07CFF', w: '#FFFFFF' }, rows: ['..oo..oo.', '.owOo.owO', '.oOOo.oOO', 'oo..ooo..', 'owO.owOo.', 'oOO.oOOo.', '.o...oo..'] },
  pedras: { altura: .3, pal: { s: '#8A7A70', S: '#5A4A44', w: '#B8A898' }, rows: ['...ss.....', '..swSs.ss.', '.sSSSsswSs', 'ssSSSSSSSs', 'SSSSSSSSSS'] },
  'ossos-de-peixe': { altura: .2, pal: { w: '#E8E0D0' }, rows: ['w.w.w.w...', '.wwwwwwwww', 'w.w.w.w..w'] },
  picareta: { altura: .55, pal: { k: '#5A5A64', K: '#9A9AA8', W: '#7A5434' }, rows: ['.KKKKKK.', 'Kk..W..k', '....W...', '....W...', '....W...', '....W...', '....W...'] },
  carcereiro: { altura: .92, pal: { s: '#F1C9A0', k: '#2A1A10', b: '#5A3A22', c: '#5A5A64', C: '#3A3A44', y: '#C9962E' }, rows: ['..bbbbbb..', '..bssssb..', '..sksksb..', '..ssssss..', '...bbbb...', '.cccccccc.', 'sccccccccs', 'sccyyyyccs', '.cccccccc.', '.cccccccc.', '.CCCCCCCC.', '.CCCCCCCC.', '..CC..CC..', '..CC..CC..', '..bb..bb..', '.bbb..bbb.'] },
  'armadura-viva': { altura: .95, cor: 'Ww', pal: { W: '#B8BCC8', w: '#6B6F7A', k: '#1B1830', Y: '#E8B84A', r: '#8E6BD0', v: '#D8B0FF' }, rows: [
    '......r......', '.....rr......', '....WWWWW....', '....WvkvW....', '....WWWWW....', '..WWWWWWWWW..', '.WwWWWYWWWwW.', '.Ww.WWYWW.wW.', '.W..WWWWW..WW', '....WwwwW..WW', '....WW.WW..W.', '....WW.WW....', '...WWW.WWW...'] },
  'cavaleiro-onix': { altura: 1.25, pal: { K: '#2A2438', k: '#14101C', w: '#5A5070', r: '#8E6BD0', R: '#B48CF0', v: '#E0C8FF', Y: '#E8B84A', s: '#C9CED6' }, rows: [
    '.......RR......', '......RrR......', '.....rR........', '....KKKKK......', '....KvkvK......', '....KKKKK....s.', '..KKKKKKKKK..s.', '.KwKKKYKKKwK.s.', '.Kw.KKYKK.wKYYY', '.K..KKKKK..K.k.', '....KwwwK......', '....KK.KK......', '....KK.KK......', '...KKK.KKK.....'] },
  'espada-giro': { altura: .5, brilha: true, pal: { s: '#E8F0FF', S: '#9AA4B8', Y: '#E8B84A' }, rows: ['s.....s', '.s...s.', '..sYs..', '..YYY..', '..sYs..', '.s...s.', 's.....s'] },
  'brilho-casa': { altura: .12, brilha: true, pal: { v: '#C9A0FF', V: '#8E6BD0' }, rows: ['VvVvVvVvV', 'vVvVvVvVv'] },
  princesa: { altura: .9, pal: { s: '#F1C9A0', k: '#2A1A10', y: '#E8B84A', Y: '#FFE08A', p: '#C77DD0', P: '#8E4A9E', h: '#8A5A2A' }, rows: ['....y.y.y..', '....yyyyy..', '...hhhhhhh.', '...hsksksh.', '...hsssssh.', '....hsssh..', '.....ppp...', '....ppYpp..', '...sppppps.', '...ppppppp.', '..pppPpppP.', '..ppppppppp', 'pppPpppPppp', 'ppppppppppp'] },
  // ---------- a casa dos heróis (marco 34) e os livros (marco 35) ----------
  'placa-venda': { altura: .62, pal: { W: '#5A3A22', w: '#B08050', y: '#E8B84A', Y: '#FFE08A', k: '#3A2418' }, rows: [
    'WWWWWWWWWW', 'WwwwyywwwW', 'WwwyYYywwW', 'WwwyYkywwW', 'WwwwyywwwW', 'WWWWWWWWWW', '....WW....', '....WW....', '....WW....', '..WWWWWW..'] },
  'livro-monstros': { altura: .62, pal: { W: '#5A3A22', w: '#9A6A3E', r: '#A8243A', y: '#E8B84A', p: '#F3E3BF', g: '#58C98B', k: '#1B1830' }, rows: [
    'yrrrrrrry', 'rrrgggrrr', 'rrgkgkgrr', 'rrgggggrr', 'yrrrrrrry', 'ppppppppp', 'WWWWWWWWW', '...www...', '...www...', '..wwwww..'] },
  'livro-pets': { altura: .62, pal: { W: '#5A3A22', w: '#9A6A3E', c: '#2F7A55', y: '#E8B84A', Y: '#FFE08A', p: '#F3E3BF' }, rows: [
    'ycccccccy', 'ccYcccYcc', 'YcccccccY', 'cccYYYccc', 'yccYYYccy', 'ppppppppp', 'WWWWWWWWW', '...www...', '...www...', '..wwwww..'] },
  caminha: { altura: .25, cor: 'Clc', pal: { C: '#C9A040', l: '#E8C468', c: '#8A6A22', w: '#F3E3BF' }, rows: ['.ll......ll.', 'CCCwwwwwwCCC', 'CCCCCCCCCCCC', '.cccccccccc.'] },
  poltrona: { altura: .7, cor: 'Clc', pal: { C: '#2F7A55', l: '#58A880', c: '#1F5A3E', W: '#5A3A22' }, rows: [
    '..llllll..', '.CCCCCCCC.', '.CCccccCC.', '.CCccccCC.', 'llCCCCCCll', 'CcllllllcC', 'CcCCCCCCcC', 'cccccccccc', '.W......W.'] },
  relogio: { altura: 1.15, cor: 'Wlw', pal: { W: '#7A5232', l: '#9A6A3E', w: '#5A3A22', p: '#F3E3BF', k: '#1B1830', y: '#E8B84A' }, rows: [
    '..yyyy..', '.llllll.', '.WppppW.', '.WpkppW.', '.WpkkpW.', '.WppppW.', '.llllll.', '..WwwW..', '..WyyW..', '..WwyW..', '..WwwW..', '.WWWWWW.', '.wwwwww.'] },
  piano: { altura: .75, pal: { k: '#1B1830', K: '#3A3448', w: '#F4F0E8', Y: '#E8B84A' }, rows: ['KKKKKKKKKKKK.', 'KkkkkkkkkkkKK', 'KYYYYYYYYYYKK', 'wkwkwwkwkwkwK', 'wwwwwwwwwwwwK', 'KKKKKKKKKKKKK', '.K........K..', '.K........K..'] },
  harpa: { altura: .9, pal: { Y: '#E8B84A', y: '#B88A2A', w: '#F3E3BF' }, rows: ['YYYYY...', 'Y.w.yY..', 'Y.w.w.Y.', 'Y.w.w.wY', 'Y.w.w.wY', 'Y.w.w.Y.', 'Y.w.wY..', 'Y.wY....', 'YYY.....', 'yyyy....'] },
  arbusto: { altura: .5, pal: { L: '#2F6B2C', G: '#5FA35A', g: '#7BC86A', p: '#C77DD0' }, rows: ['...GGGG...', '.GGgGGpGG.', 'GGpGGGgGGG', 'GgGGLGGGpG', 'GGGLGGgGGG', '.LGGGLGGL.', '..LLLLLL..'] },
  penteadeira: { altura: .75, pal: { W: '#9A6A3E', w: '#6A4A2E', E: '#C8D8F0', e: '#A8B8D0', Y: '#E8B84A' }, rows: ['..YYYYY..', '..YEeEY..', '..YeEeY..', '..YEeEY..', '..YYYYY..', 'WWWWWWWWW', 'WwYwWwYwW', 'WWWWWWWWW', 'W.......W', 'w.......w'] },
  borboleta: { altura: .25, brilha: true, pal: { p: '#F28CA6', y: '#FFE08A', k: '#1B1830' }, rows: ['pp.k.pp', 'ppykypp', '.ppkpp.', '.p.k.p.'] },
  malvar: { altura: 1.15, pal: { s: '#F1C9A0', k: '#1B1830', b: '#3A2418', y: '#E8B84A', Y: '#FFE08A', p: '#6B3FA0', P: '#4A2A70', r: '#A8243A', g: '#4FD08A', w: '#F3E3BF' }, rows: [
    '.....yYy.......', '....sssss......', '...sksksks.....', '...sssssss.....', '..bbbsssbbb....', '.b...bbb...b...', '....sssss......', '...ppppppp..g..', '..ppPwwwPpp.y..', '.pppPwwwPppppy.', '.ppPPwwwPPpp.y.', 'pppPPrrrPPpp.y.', 'ppPPPrrrPPPp.y.', 'pPPPPPPPPPPPp..', 'PPPP.....PPPP..', '..kk.....kk....'] },
  rei: { altura: 1.0, pal: { s: '#F1C9A0', k: '#1B1830', w: '#F3F6FA', y: '#E8B84A', Y: '#FFE08A', r: '#A8243A', R: '#7A1A2A' }, rows: [
    '..y.Y.y.Y.y..', '..yyyyyyyyy..', '...sssssss...', '...sksssks...', '...sssssss...', '..wwwssswww..', '..wwwwwwwww..', '.rrrwwwwwrrr.', 'rrRrrrYrrrRrr', 'rrRrrrYrrrRrr', 'rrRrrrrrrrRrr', 'rRRrrrrrrrRRr', '.RR.......RR.', '.kk.......kk.'] },
  'espelho-grande': { altura: 1.6, pal: { s: '#C9CED6', S: '#8A8E98', e: '#A8B8D0', E: '#E8F0FF' }, rows: ['..sssss..', '.sEeeeEs.', 'sEeeeeeEs', 'seEeeeeEs', 'seeEeeeEs', 'seeeEeees', 'seeeeEees', 'seeeeeEes', 'seeeeeeEs', 'seeeeeees', 'sSSSSSSSs', '.s.....s.'] },
  'espelho-malvar': { altura: 1.6, brilha: true, pal: { s: '#C9CED6', S: '#8A8E98', e: '#A8B8D0', p: '#8E6BD0', P: '#6B3FA0', y: '#E8B84A', k: '#1B1830' }, rows: ['..sssss..', '.seeyees.', 'seeekeees', 'seepppees', 'sepPPPpes', 'sePPPPPes', 'sePPPPPes', 'seePPPees', 'seeP.Pees', 'seeeeeees', 'sSSSSSSSs', '.s.....s.'] },
  orbe: { altura: .3, brilha: true, pal: { v: '#C9A0FF', V: '#8E6BD0', w: '#FFFFFF' }, rows: ['.VVV.', 'VvwvV', 'VvvvV', 'VvvvV', '.VVV.'] },
  'raio-verde': { altura: .25, brilha: true, pal: { g: '#4FD08A', w: '#E0FFE8' }, rows: ['.g.', 'gwg', '.g.'] },
  onda: { altura: .3, brilha: true, pal: { r: '#D8344A', R: '#A8243A', y: '#F2C14E' }, rows: ['..rr..rr..', '.rRRrrRRr.', 'rRRRRRRRRr', 'yyyyyyyyyy'] },
  'coroa-caida': { altura: .3, brilha: true, pal: { y: '#E8B84A', Y: '#FFE08A', r: '#D8344A' }, rows: ['y..Y..y', 'yy.Y.yy', 'yYyryYy', 'yyyyyyy'] },
  'sombra-chao': { altura: .08, pal: { k: '#1B1830' }, rows: ['..kkkkk..', 'kkkkkkkkk', '..kkkkk..'] },
  placar: { altura: .9, pal: { W: '#9A6A3E', w: '#6A4A2E', y: '#E8B84A', k: '#3A2A1A', p: '#F3E3BF' }, rows: ['WWWWWWWWWW', 'WppppppppW', 'WpkkpyyppW', 'WppppppppW', 'WpkkkpyypW', 'WppppppppW', 'WpkkpkkppW', 'WppppppppW', 'WWWWWWWWWW', '....w.....', '....w.....', '...www....'] },
  morador: { altura: .88, cor: 'Cc', pal: { s: '#F1C9A0', k: '#2A1A10', h: '#7A4A2A', C: '#4A8A5A', c: '#2F6B3C', w: '#F3E3BF', b: '#5A3A22' }, rows: [
    '...hhhh...', '..hhhhhh..', '..hsssshh.', '..skssks..', '..ssssss..', '...ssss...', '..CCwwCC..', '.CCCwwCCC.', 'sCCCCCCCCs', 's.CCCCCC.s', '..CCCCCC..', '..cccccc..', '..cc..cc..', '..cc..cc..', '..bb..bb..', '.bbb..bbb.'] },
  destrocos: { altura: .16, pal: { W: '#5A3A22', w: '#9A6A3E', Y: '#6B6F7A' }, rows: ['..w....W..', '.Ww..wW...', 'WwYwwWwYw.', 'wWwWYwwWwW'] },
  cacos: { altura: .1, pal: { k: '#4A3020', W: '#9A6A3E', F: '#C9785A' }, rows: ['.W...F..', 'WkF.WkW.', 'kWFkWFkW'] },
  toco: { altura: .3, pal: { b: '#5A3A22', B: '#7A5232', y: '#C9A06A', L: '#2F6B2C' }, rows: ['.yyyyyy.', 'byyBByyb', 'bBbBBbBb', 'bBbBBbBb', 'LbBbbBbL'] },
  escombros: { altura: .25, pal: { S: '#B8B4AC', s: '#8A867E', k: '#5A5650' }, rows: ['...SS.....', '.SSsk..S..', 'SsskSSSsS.', 'skSssksSsk'] },
  // o bando de passarinhos que cruza o céu: asas para cima e para baixo (dois desenhos, trocados ao voar)
  'passaro-a': { altura: .3, pal: { k: '#2A2A3A' }, rows: ['k.....k', '.k...k.', '..kkk..'] },
  'passaro-b': { altura: .3, pal: { k: '#2A2A3A' }, rows: ['..kkk..', '.k...k.', 'k.....k'] },
  pergaminho: { altura: .18, pal: { w: '#F3E3BF', W: '#C9A870', k: '#8A6A44' }, rows: ['.wwwwwwww.', 'WkkkkkkkkW', 'Wwwwwwwwww', 'WkkkkkkwwW', '.wwwwwwww.'] },
  // ---- o lago da Vila (marco 30): os peixes (tabelas.pesca.peixes), as tralhas, a boia e o Tião, o pescador do píer ----
  lambari: { altura: .14, pal: { B: '#B8C8D4', b: '#E8F0F4', F: '#E05050', k: '#1B1830', w: '#FFFFFF' }, rows: ['...FF.......', '.BBBBBBBB.FF', 'BkwBBBBBBBFF', '.bbbbbbbb.FF', '...F........'] },
  tilapia: { altura: .2, pal: { B: '#6A7A8A', b: '#A8B4BC', F: '#4A5A6A', k: '#1B1830' }, rows: ['....FFFFF....', '..BBBBBBBBB.F', '.BkBBbBBbBBFF', 'BBBBBbBBbBBFF', '.bbbbbbbbbbFF', '..bbbbbbbb..F', '....F..F.....'] },
  baiacu: { altura: .2, pal: { B: '#E8C860', b: '#FFF2C8', F: '#C8A040', y: '#8A6A2A', p: '#F28CA6', k: '#1B1830' }, rows: ['..y.y.y...', '.BBBBBBB..', 'BBkBBBBBBF', 'BpBBBBBBFF', 'bbbbbbbbFF', 'bbbbbbbbbF', '.bbbbbbb..', '..y.y.y...'] },
  truta: { altura: .18, pal: { B: '#6F9A5A', b: '#E8E0C0', r: '#F28CA6', F: '#5A7A4A', k: '#1B1830' }, rows: ['.....FFF......', '..BBBBBBBBBB.F', '.BkBBBBBBBBBFF', 'BrrrrrrrrrrrFF', '.bbbbbbbbbbb.F', '....F...F.....'] },
  pacu: { altura: .2, pal: { B: '#5A6A80', r: '#D86A4A', F: '#3A4A60', k: '#1B1830' }, rows: ['....FFF....', '..BBBBBBB..', '.BkBBBBBBBF', 'BBBBBBBBBFF', 'BBBBBBBBBFF', '.rrrrrrrrrF', '..rrrrrr...', '...F..F....'] },
  carpa: { altura: .2, pal: { B: '#E8902A', b: '#F2C14E', F: '#C05A1A', k: '#1B1830' }, rows: ['.....FFFF.....', '..BBBBBBBBB..F', '.BkBBBBBBBBBFF', 'BBBBBBBBBBBBFF', '.bbbbbbbbbbbFF', '..bbbbbbbbb..F', '....F...F.....'] },
  traira: { altura: .18, pal: { B: '#6A5A3A', b: '#A89060', F: '#4A3A2A', k: '#1B1830' }, rows: ['......FFF......', '.BBBBBBBBBBBB.F', 'BkBBBBBBBBBBBFF', 'BBbBBbBBbBBBBFF', '.bbbbbbbbbbbb.F', '.....F...F.....'] },
  bagre: { altura: .18, pal: { B: '#5A5048', b: '#A8988A', F: '#3A3028', w: '#C8B8A8', k: '#1B1830' }, rows: ['....FFFF........', '.BBBBBBBBBBBBB.F', 'BkBBBBBBBBBBBBFF', 'BBBBBBBBBBBBBBFF', 'wbbbbbbbbbbbbb.F', 'w.w.............'] },
  enguia: { altura: .12, pal: { B: '#3A4E7A', b: '#9AB8E8', F: '#6FE0FF', k: '#1B1830' }, rows: ['..FFFFFFFFFFFFFF..', 'BkBBBBBBBBBBBBBBBF', 'BBBBBBBBBBBBBBBBFF', '.bbbbbbbbbbbbbbb.F'] },
  'peixe-lua': { altura: .24, pal: { B: '#C8D0F0', b: '#E8ECFF', w: '#FFF0A0', F: '#8C9AD8', k: '#1B1830' }, rows: ['....F.....', '...FFF....', '.BBBBBBB..', 'BkBBBBBBF.', 'BBBwwBBBFF', 'BBBwwBBBF.', '.bbbbbbb..', '...FFF....', '....F.....'] },
  dourado: { altura: .2, pal: { B: '#F2C14E', b: '#FFE8A0', F: '#E08A1A', k: '#1B1830' }, rows: ['......FFFFF.....', '...BBBBBBBBBB..F', '.BBkBBBBBBBBBBFF', 'BBBBBBBBBBBBBBFF', '.bbbbbbbbbbbbbFF', '...bbbbbbbbbb..F', '.....F....F.....'] },
  'carpa-coroada': { altura: .26, pal: { B: '#D84A3A', b: '#F2E0C0', F: '#A8243A', Y: '#F2C14E', k: '#1B1830' }, rows: ['...Y.Y.Y......', '...YYYYY......', '..BBBBBBBBB..F', '.BkBBBBBBBBBFF', 'BBBBBBBBBBBBFF', '.bbbbbbbbbbbFF', '..bbbbbbbbb..F', '....F...F.....'] },
  bota: { altura: .3, pal: { W: '#4A3020', w: '#7A5232' }, rows: ['..WWWWW..', '..WwwwW..', '..WwwwW..', '..WwwwW..', '..WwwwWW.', '.WwwwwwWW', 'WwwwwwwwW', 'WWWWWWWWW'] },
  'chapeu-malvar': { altura: .26, pal: { P: '#7E3A8E', Y: '#F2C14E' }, rows: ['.......Y.', '......PP.', '....PPPP.', '...PPPPP.', '..PPPPPP.', '.YYYYYYYY', 'PPPPPPPPP'] },
  chaleira: { altura: .26, pal: { S: '#9FA8B8', s: '#6B6F7A', k: '#6FB0FF' }, rows: ['...ss....', '..SSSS...', '.SSSSSS.s', 'SSSSSSSSs', 'SSSSSSSs.', '.SSSSSS..', '..k.k....'] },
  boia: { altura: .2, pal: { r: '#E04040', w: '#F4F0E8', k: '#2A1A14' }, rows: ['..k..', '.rrr.', 'rrrrr', 'wwwww', '.www.'] },
  pescador: { altura: .9, pal: { y: '#E8C860', r: '#8A6A44', s: '#F1C9A0', k: '#2A1A10', h: '#C9CED6', C: '#2F5FA8', c: '#5A4A3A', w: '#F3E3BF', b: '#5A3A22' }, rows: [
    '...yyyy....r', '.yyyyyyyy.r.', '...hsssh..r.', '..skssks..r.', '..ssssss..r.', '...ssss...r.', '..CCwwCC..r.', '.CCCwwCCCsr.', 'sCCCCCCCC.r.', 's.CCCCCC..r.',
    '..CCCCCC....', '..cccccc....', '..cc..cc....', '..cc..cc....', '..bb..bb....', '.bbb..bbb...'] },
};

export const ESPADA = { pal: { w: '#E8ECF2', W: '#9FA8B8', Y: '#E8B84A', h: '#F1C9A0', b: '#7A5232' }, rows: [
  '..............wW', '.............wWw', '............wWw.', '...........wWw..', '..........wWw...', '.........wWw....', '........wWw.....', '.......wWw......', '...Y..wWw.......',
  '...YYwWw........', '....YYw.........', '...YYYYY........', '..hhb.YY........', '.hhhhb.Y........', 'hhhhhhb.........', 'hhhhhhh.........', 'hhhhhhh.........'] };

// Os amigos no cooperativo: um desenho só de herói, com as cores e o chapéu de cada classe.
const CORPO = ['...hhhhhh...', '...hehheh...', '...hhhhhh...', '....hhhh....', '..TTTTTTTT..', '.TTTTttTTTT.', 'hTTTTttTTTTh', 'hTTTTttTTTTh',
  'h.BBBBBBBB.h', '..TTTTTTTT..', '..TTT..TTT..', '..LLL..LLL..', '..LLL..LLL..', '..FFF..FFF..'];
const heroi = (chapeu, cores) => ({ altura: .95, pal: { h: '#F1C9A0', e: '#2A1A14', B: '#5A3A22', F: '#4A3020', ...cores }, rows: [...chapeu, ...CORPO] });
const ELMO = ['....HHHH....', '...HHHHHH...'];
export const HEROIS = {
  guerreiro: heroi(ELMO, { H: '#9FA8B8', T: '#B5402F', t: '#7A2A1E', L: '#6B6F7A' }),
  guardiao: heroi(ELMO, { H: '#E8B84A', T: '#2F5FA8', t: '#1F3F78', L: '#6B6F7A' }),
  arqueiro: heroi(['...HHHHHH...', '..HHHHHHHH..'], { H: '#3E7A3A', T: '#5FA052', t: '#3E7A3A', L: '#7A5232' }),
  mago: heroi(['.....HH.....', '....HHHH....', '..HHHHHHHH..'], { H: '#5B3F98', T: '#7E5BC0', t: '#5B3F98', L: '#7E5BC0' }),
};
for (const [k, v] of Object.entries(HEROIS)) SPRITES['heroi-' + k] = v;

/** As armas na mão (desenhadas por cima da cena, no canto de baixo à direita) e o escudo do Guardião (à esquerda). */
export const ARMAS = {
  espada: ESPADA,
  maca: { pal: { k: '#4A4A55', K: '#8A8A98', b: '#7A5232', h: '#F1C9A0' }, rows: [
    '.........kk.k..', '........kKKkKk.', '.......kKKKKKk.', '......kkKKKKKkk', '.......kKKKKKk.', '........kKKKk..', '.......b.kkk...', '......b........', '.....b.........', '....b..........', '..hhb..........', '.hhhhb.........', 'hhhhhhb........', 'hhhhhhh........', 'hhhhhhh........'] },
  arco: { pal: { b: '#7A5232', s: '#E8ECF2', h: '#F1C9A0' }, rows: [
    '....bb.....', '...b..s....', '..b...s....', '.b....s....', '.b....s....', 'b.....s....', 'b....hhh...', 'b...hhhhh..', 'b....hhh...', '.b....s....', '.b....s....', '..b...s....', '...b..s....', '....bb.....'] },
  cajado: { pal: { c: '#6FE0FF', C: '#3AA8E0', w: '#FFFFFF', b: '#7A5232', h: '#F1C9A0' }, rows: [
    '.....ccc', '....cCwC', '....cCCc', '.....cc.', '....b...', '...b....', '...b....', '..b.....', '..b.....', '.hhb....', 'hhhhb...', 'hhhhh...', 'hhhhh...'] },
  // a vara de pescar, no lugar da arma enquanto pesca (marco 30)
  vara: { pal: { b: '#9A6A3E', R: '#6B6F7A', h: '#F1C9A0', w: '#E8ECF2' }, rows: [
    '...........w', '..........b.', '.........b..', '........b...', '.......b....', '......b.....', '.....b......', '....b.......', '...Rb.......', '..hhb.......', '.hhhhb......', 'hhhhhh......', 'hhhhhh......'] },
  escudo: { pal: { Y: '#E8B84A', B: '#2F5FA8' }, rows: ['.YYYYYYYY.', 'YBBBBBBBBY', 'YBBBYYBBBY', 'YBBYYYYBBY', 'YBBBYYBBBY', 'YBBBBBBBBY', '.YBBBBBBY.', '..YBBBBY..', '...YBBY...', '....YY....'] },
};

/** Desenha um sprite em texto num canvas (1 pixel por letra), com contorno escuro de 1 pixel. */
// a Armadura Espelhada é a armadura de enfeite em prata-violeta; o Malvar, o Magnífico, é o Malvar (o combate o faz gigante)
SPRITES['armadura-espelhada'] = { ...SPRITES.armadura, cor: undefined, pal: { ...SPRITES.armadura.pal, W: '#D8C8F0', w: '#8C6F9A', r: '#C9A6FF', v: '#C9A6FF' } };
SPRITES['malvar-magnifico'] = SPRITES.malvar;
SPRITES.malvarzinho = SPRITES.malvar; // o pet do fim do Ato 2: o Malvar pequenininho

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

export { hex };
