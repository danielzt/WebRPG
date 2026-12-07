// Sons gerados no navegador (Web Audio), sem arquivos: tons e ruído com envelope (docs/plano-acesso-e-sons.md, parte 2).
// som('acerto', { x, z }) toca no lugar: o volume cai com a distância e o som vai para o lado de onde vem.
// O navegador só deixa tocar depois de um toque ou tecla: ligar() é chamado nesses eventos.

const LONGE = 12; // casas: mais longe que isso, não toca
let ctx = null, saida = null, ruidoBuf = null;
let mudo = localStorage.getItem('lume.mudo') === '1';
let ouvinte = { x: 0, z: 0, a: 0 };
/** Os últimos sons tocados (para os testes automáticos). */
export const historico = [];

export function ligar() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    saida = ctx.createGain();
    saida.gain.value = 0.5;
    saida.connect(ctx.destination);
    ruidoBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = ruidoBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') ctx.resume();
}
export const ligado = () => !mudo;
export function alternar() { mudo = !mudo; localStorage.setItem('lume.mudo', mudo ? '1' : '0'); return !mudo; }
/** Onde o herói está e para onde olha (a cada quadro). */
export function ouvir(x, z, a) { ouvinte = { x, z, a }; }

// ---------- peças ----------
/** Envelope: sobe rápido e cai até quase zero em dur segundos. */
function envelope(t, dur, vol, ataque = 0.005) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + ataque);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  return g;
}
/** Um tom que escorrega de f1 para f2. */
function tom(dest, t, { f1, f2 = f1, dur = 0.1, tipo = 'square', vol = 0.2, ataque }) {
  const o = ctx.createOscillator(), g = envelope(t, dur, vol, ataque);
  o.type = tipo;
  o.frequency.setValueAtTime(f1, t);
  if (f2 !== f1) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  o.connect(g).connect(dest);
  o.start(t); o.stop(t + dur + 0.02);
}
/** Ruído filtrado (sopro, pancada, pedra arrastando). */
function ruido(dest, t, { dur = 0.1, f1 = 1000, f2 = f1, filtro = 'lowpass', q = 1, vol = 0.3, ataque }) {
  const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = envelope(t, dur, vol, ataque);
  s.buffer = ruidoBuf; s.loop = true;
  fl.type = filtro; fl.Q.value = q;
  fl.frequency.setValueAtTime(f1, t);
  if (f2 !== f1) fl.frequency.exponentialRampToValueAtTime(f2, t + dur);
  s.connect(fl).connect(g).connect(dest);
  s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
}
/** Notas em sequência (arpejos, avisos). */
const notas = (dest, t, fs, passo, extra) => fs.forEach((f, i) => tom(dest, t + i * passo, { f1: f, dur: passo * 1.6, ...extra }));

// ---------- os sons (v = pequena variação de tom a cada vez) ----------
const SONS = {
  espada: (d, t, v) => ruido(d, t, { dur: 0.13, f1: 2200 * v, f2: 600, filtro: 'bandpass', q: 2, vol: 0.45 }),
  maca: (d, t, v) => { tom(d, t, { f1: 150 * v, f2: 60, dur: 0.14, tipo: 'triangle', vol: 0.4 }); ruido(d, t, { dur: 0.08, f1: 500, vol: 0.3 }); },
  flecha: (d, t, v) => { tom(d, t, { f1: 750 * v, f2: 280, dur: 0.09, vol: 0.15 }); ruido(d, t + 0.02, { dur: 0.12, f1: 3000, f2: 1200, filtro: 'bandpass', vol: 0.15 }); },
  dardo: (d, t, v) => tom(d, t, { f1: 500 * v, f2: 1500, dur: 0.2, tipo: 'sine', vol: 0.25 }),
  acerto: (d, t, v) => { ruido(d, t, { dur: 0.07, f1: 1400 * v, vol: 0.4 }); tom(d, t, { f1: 230 * v, f2: 110, dur: 0.06, vol: 0.18 }); },
  'aviso-gosma': (d, t, v) => notas(d, t, [170 * v, 250 * v], 0.07, { tipo: 'sine', vol: 0.3 }),
  'aviso-rato': (d, t, v) => tom(d, t, { f1: 1500 * v, f2: 2300, dur: 0.09, vol: 0.12 }),
  'aviso-morcego': (d, t, v) => { tom(d, t, { f1: 2500 * v, f2: 1700, dur: 0.12, vol: 0.12 }); tom(d, t + 0.13, { f1: 2400 * v, f2: 1600, dur: 0.1, vol: 0.1 }); },
  'aviso-goblin': (d, t, v) => tom(d, t, { f1: 130 * v, f2: 85, dur: 0.22, tipo: 'sawtooth', vol: 0.2 }),
  dano: (d, t, v) => { ruido(d, t, { dur: 0.12, f1: 700, vol: 0.4 }); tom(d, t, { f1: 190 * v, f2: 80, dur: 0.2, tipo: 'sawtooth', vol: 0.2 }); },
  bloqueio: (d, t, v) => { tom(d, t, { f1: 900 * v, dur: 0.12, vol: 0.15 }); tom(d, t, { f1: 1370 * v, dur: 0.15, tipo: 'triangle', vol: 0.15 }); },
  esquiva: (d, t, v) => ruido(d, t, { dur: 0.16, f1: 700 * v, f2: 2400, filtro: 'bandpass', q: 1.5, vol: 0.3, ataque: 0.04 }),
  pulo: (d, t, v) => tom(d, t, { f1: 280 * v, f2: 560, dur: 0.09, vol: 0.12 }),
  'monstro-cai': (d, t, v) => ruido(d, t, { dur: 0.3, f1: 1200 * v, f2: 180, vol: 0.35 }),
  'heroi-cai': (d, t) => notas(d, t, [440, 330, 247, 165], 0.16, { tipo: 'square', vol: 0.15 }),
  nivel: (d, t) => notas(d, t, [523, 659, 784, 1047, 1319], 0.08, { tipo: 'square', vol: 0.13 }),
  ouro: (d, t, v) => notas(d, t, [988 * v, 1319 * v], 0.06, { vol: 0.1 }),
  bau: (d, t, v) => { ruido(d, t, { dur: 0.25, f1: 400 * v, filtro: 'bandpass', q: 6, vol: 0.3, ataque: 0.05 }); notas(d, t + 0.22, [988, 1319, 1568], 0.06, { vol: 0.1 }); },
  pocao: (d, t, v) => { tom(d, t, { f1: 320 * v, f2: 210, dur: 0.12, tipo: 'sine', vol: 0.3 }); tom(d, t + 0.13, { f1: 300 * v, f2: 190, dur: 0.12, tipo: 'sine', vol: 0.3 }); },
  chave: (d, t, v) => notas(d, t, [1568 * v, 2093 * v, 2637 * v], 0.07, { tipo: 'sine', vol: 0.15 }),
  grade: (d, t, v) => { ruido(d, t, { dur: 0.6, f1: 320 * v, filtro: 'bandpass', q: 8, vol: 0.35, ataque: 0.1 }); tom(d, t, { f1: 70 * v, f2: 55, dur: 0.6, tipo: 'sawtooth', vol: 0.08 }); },
  passagem: (d, t, v) => ruido(d, t, { dur: 0.9, f1: 260 * v, f2: 140, vol: 0.45, ataque: 0.2 }),
  santuario: (d, t) => [523, 659, 784].forEach((f) => tom(d, t, { f1: f, dur: 1.2, tipo: 'sine', vol: 0.1, ataque: 0.15 })),
  'rei-pula': (d, t, v) => tom(d, t, { f1: 140 * v, f2: 520, dur: 0.45, tipo: 'square', vol: 0.12 }),
  'rei-cai': (d, t, v) => { ruido(d, t, { dur: 0.6, f1: 380 * v, f2: 80, vol: 0.7 }); tom(d, t, { f1: 90 * v, f2: 38, dur: 0.5, tipo: 'sine', vol: 0.5 }); },
  dividir: (d, t, v) => notas(d, t, [300 * v, 200 * v, 420 * v, 250 * v, 350 * v], 0.06, { tipo: 'sine', vol: 0.3 }),
  ajuda: (d, t) => notas(d, t, [880, 0.0001, 880, 1175], 0.1, { tipo: 'square', vol: 0.12 }),
  quebrar: (d, t, v) => { ruido(d, t, { dur: 0.22, f1: 1600 * v, f2: 300, filtro: 'bandpass', q: 1.2, vol: 0.45 }); tom(d, t, { f1: 160 * v, f2: 70, dur: 0.12, tipo: 'triangle', vol: 0.25 }); },
  pao: (d, t, v) => ruido(d, t, { dur: 0.35, f1: 500 * v, f2: 1400, filtro: 'bandpass', q: 2, vol: 0.25, ataque: 0.08 }),
  panelas: (d, t, v) => { for (const k of [0, 0.16]) { tom(d, t + k, { f1: 1180 * v, dur: 0.25, tipo: 'square', vol: 0.12 }); tom(d, t + k, { f1: 1730 * v, dur: 0.3, tipo: 'triangle', vol: 0.12 }); ruido(d, t + k, { dur: 0.1, f1: 4000, filtro: 'highpass', vol: 0.2 }); } },
  forno: (d, t, v) => ruido(d, t, { dur: 0.7, f1: 3000 * v, f2: 6000, filtro: 'highpass', vol: 0.25, ataque: 0.05 }),
  letra: (d, t, v) => tom(d, t, { f1: 900 * v, f2: 1800, dur: 0.08, tipo: 'triangle', vol: 0.1 }),
  pagina: (d, t, v) => { for (const k of [0, 0.07, 0.15]) ruido(d, t + k, { dur: 0.08, f1: 3500 * v, filtro: 'highpass', vol: 0.25 }); },
  runas: (d, t, v) => [220, 277, 330].forEach((f) => tom(d, t, { f1: f * v, f2: f * v * 1.5, dur: 0.9, tipo: 'sine', vol: 0.08, ataque: 0.2 })),
  teia: (d, t, v) => { ruido(d, t, { dur: 0.25, f1: 2500 * v, f2: 700, filtro: 'bandpass', q: 3, vol: 0.3 }); tom(d, t, { f1: 400 * v, f2: 200, dur: 0.15, tipo: 'sine', vol: 0.15 }); },
  clique: (d, t) => tom(d, t, { f1: 620, dur: 0.035, vol: 0.08 }),
};
SONS['aviso-rei-gosmas'] = SONS['aviso-gosma'];
SONS['aviso-livro'] = SONS.pagina;
SONS['aviso-armadura-viva'] = SONS['aviso-cavaleiro-onix'] = SONS.bloqueio;
SONS['aviso-aranha'] = SONS['aviso-rainha-aranha'] = (d, t, v) => tom(d, t, { f1: 1900 * v, f2: 2600, dur: 0.1, tipo: 'square', vol: 0.08 });
SONS['aviso-sombra'] = (d, t, v) => tom(d, t, { f1: 300 * v, f2: 90, dur: 0.35, tipo: 'sine', vol: 0.25, ataque: 0.05 });
SONS['aviso-golem'] = SONS['aviso-cozinheiro-pedra'] = (d, t, v) => { tom(d, t, { f1: 70 * v, f2: 50, dur: 0.3, tipo: 'sawtooth', vol: 0.25 }); ruido(d, t, { dur: 0.25, f1: 300, vol: 0.3 }); };

/** Toca um som. onde = { x, z } dá volume pela distância e lado; vol multiplica (amigos mais baixos). */
export function som(nome, onde = null, vol = 1) {
  if (mudo || !ctx || ctx.state !== 'running' || !SONS[nome]) return;
  const g = ctx.createGain(), p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
  let v = vol;
  if (onde) {
    const dx = onde.x - ouvinte.x, dz = onde.z - ouvinte.z, d = Math.hypot(dx, dz);
    if (d > LONGE) return;
    v *= Math.max(0.15, 1 - d / LONGE);
    if (p && d > 0.3) p.pan.value = Math.sin(Math.atan2(dx, -dz) - ouvinte.a) * 0.8; // direita positiva
  }
  g.gain.value = v;
  historico.push(nome); if (historico.length > 30) historico.shift();
  if (p) g.connect(p).connect(saida); else g.connect(saida);
  SONS[nome](g, ctx.currentTime + 0.005, 1 + (Math.random() - 0.5) * 0.12);
  setTimeout(() => g.disconnect(), 2000);
}
