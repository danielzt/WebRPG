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
// a música de fundo liga e desliga à parte (os sons do jogo continuam)
let semMusica = localStorage.getItem('lume.musica') === '0';
export const musicaLigada = () => !semMusica;
export function alternarMusica() { semMusica = !semMusica; localStorage.setItem('lume.musica', semMusica ? '0' : '1'); return !semMusica; }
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
  espada2: (d, t, v) => ruido(d, t, { dur: 0.15, f1: 1600 * v, f2: 450, filtro: 'bandpass', q: 2, vol: 0.45 }),
  espada3: (d, t, v) => ruido(d, t, { dur: 0.22, f1: 1200 * v, f2: 250, filtro: 'bandpass', q: 1.5, vol: 0.5 }),
  'golpe-pesado': (d, t, v) => { tom(d, t, { f1: 110 * v, f2: 45, dur: 0.2, tipo: 'triangle', vol: 0.45 }); ruido(d, t, { dur: 0.12, f1: 400, vol: 0.35 }); },
  'escudo-batida': (d, t, v) => { tom(d, t, { f1: 220 * v, f2: 120, dur: 0.12, tipo: 'square', vol: 0.25 }); ruido(d, t, { dur: 0.1, f1: 900, vol: 0.3 }); },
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

// ---------- música de fundo: um tema por ala ([ala] musica =), gerado aqui, baixinho e em loop ----------
// Cada tema: escala (semitons a partir da tônica), tônica em Hz, andamento, compasso, timbre e quão cheia é a melodia.
// A melodia sai de uma semente fixa por tema: o loop de 32 tempos é sempre o mesmo naquela ala.
const TEMAS = {
  vila: { escala: [0, 2, 4, 5, 7, 9, 11], tonica: 262, bpm: 96, compasso: 4, timbre: 'triangle', cheia: 0.7 },
  patio: { escala: [0, 2, 4, 7, 9], tonica: 294, bpm: 112, compasso: 4, timbre: 'square', cheia: 0.65 },
  cozinhas: { escala: [0, 2, 4, 5, 7, 9, 10], tonica: 247, bpm: 124, compasso: 4, timbre: 'square', cheia: 0.75 },
  biblioteca: { escala: [0, 2, 3, 5, 7, 9, 10], tonica: 220, bpm: 76, compasso: 4, timbre: 'sine', cheia: 0.5 },
  subterraneo: { escala: [0, 2, 3, 5, 7, 8, 10], tonica: 165, bpm: 68, compasso: 4, timbre: 'triangle', cheia: 0.35 },
  saloes: { escala: [0, 2, 4, 5, 7, 9, 11], tonica: 262, bpm: 132, compasso: 3, timbre: 'triangle', cheia: 0.7 },
  trono: { escala: [0, 2, 3, 5, 7, 8, 11], tonica: 196, bpm: 92, compasso: 4, timbre: 'square', cheia: 0.6 },
  catacumbas: { escala: [0, 1, 3, 5, 7, 8, 10], tonica: 147, bpm: 64, compasso: 4, timbre: 'triangle', cheia: 0.3 },
  // ---- Ato 2: melodias escritas (graus da escala, null é pausa), uma por lugar ----
  // Mata Profunda: Ré dórico, flauta (triangle) em 6/8 que balança como folha
  mata: { escala: [0, 2, 3, 5, 7, 9, 10], tonica: 294, bpm: 104, compasso: 3, timbre: 'triangle',
    notas: [4, null, 5, 7, 5, 4, 2, null, 4, 3, null, null, 4, null, 5, 7, 9, 7, 8, null, 7, 4, null, null, 7, 5, 4, 2, 4, null, 0, null] },
  // Lago Espelhado: Fá maior pentatônico, devagar e cheio de eco, como água ao entardecer
  lago: { escala: [0, 2, 4, 7, 9], tonica: 349, bpm: 72, compasso: 4, timbre: 'sine',
    notas: [5, null, 7, null, 6, 5, null, null, 4, null, 5, 3, null, null, 2, null, 5, null, 7, 8, null, 7, 6, null, 5, null, 3, null, 4, null, null, null] },
  // Formigueiro Real: Mi frígio, staccato apressado, sempre em marcha (com bumbo e caixa)
  formigueiro: { escala: [0, 1, 3, 5, 7, 8, 10], tonica: 165, bpm: 138, compasso: 4, timbre: 'square', pulso: true, baixos: [0, 1, 0, 6],
    notas: [7, 7, null, 8, 7, null, 5, null, 7, 7, null, 8, 10, null, 8, null, 7, 8, 10, 8, 7, null, 5, 4, 5, null, 4, null, 2, 1, 0, null] },
  // Picos Gelados: Lá menor natural, sininhos altos e espaçados sobre o vento
  picos: { escala: [0, 2, 3, 5, 7, 8, 10], tonica: 220, bpm: 84, compasso: 4, timbre: 'sine',
    notas: [11, null, 9, null, 7, null, null, null, 9, null, 10, null, 11, null, 13, null, 12, null, 11, null, 9, null, 7, null, 8, null, 7, null, 4, null, null, null] },
  // Torre dos Espelhos: Si menor harmônico, valsa pomposa e vaidosa do Malvar
  torre: { escala: [0, 2, 3, 5, 7, 8, 11], tonica: 247, bpm: 120, compasso: 3, timbre: 'square',
    notas: [7, 9, 11, 12, null, 11, 9, null, 7, 6, null, null, 7, 9, 11, 12, null, 14, 13, null, 11, 12, null, null, 11, 9, 7, 6, 4, null, 7, null] },
  // a luta com o Guardião: lá menor harmônico, rápida, melodia escrita (não sorteada), baixo pulsando, bumbo e caixa
  chefe: {
    escala: [0, 2, 3, 5, 7, 8, 11], tonica: 220, bpm: 150, compasso: 4, timbre: 'square', pulso: true,
    baixos: [0, 5, 3, 4], // um por compasso: Lá menor, Fá, Ré menor, Mi
    notas: [7, null, 7, 9, 11, null, 9, 7, 12, null, 11, 9, 12, 11, 9, null,
      10, null, 9, 10, 12, null, 10, 9, 11, null, 13, null, 11, 10, 9, 8],
  },
};
let trilha = null, tema = null, passoMus = 0, proxima = 0, relogioMus = null, melodia = null;
const semente = (s) => () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
/** Toca o tema da ala (null para). Só começa a soar depois de ligar() (um toque ou tecla). */
export function musica(nome) {
  if (nome === tema?.nome) return;
  tema = TEMAS[nome] ? { nome, ...TEMAS[nome] } : null;
  if (!tema) return;
  // a melodia: um passeio pela escala, com pausas, sempre igual para o mesmo tema
  const r = semente([...nome].reduce((t, c) => t * 31 + c.charCodeAt(0), 7));
  let grau = 7;
  melodia = tema.notas || Array.from({ length: 32 }, (_, i) => {
    if (i % tema.compasso !== 0 && r() > tema.cheia) return null;
    grau = Math.max(0, Math.min(13, grau + Math.round((r() - 0.5) * 4)));
    return grau;
  });
  passoMus = 0; proxima = 0;
  if (!relogioMus) relogioMus = setInterval(agendar, 100);
}
const freq = (grau) => { const e = tema.escala, oit = Math.floor(grau / e.length); return tema.tonica * 2 ** ((e[grau % e.length] + 12 * oit) / 12); };
function nota(f, t, dur, vol, tipo) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = tipo; o.frequency.value = f;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(trilha); o.start(t); o.stop(t + dur + 0.05);
}
/** Agenda as melodia dos próximos 0,3 s (o setInterval sozinho atrasa). */
function agendar() {
  if (!ctx || !tema || ctx.state !== 'running') return;
  if (!trilha) { trilha = ctx.createGain(); trilha.connect(saida); }
  trilha.gain.value = mudo || semMusica ? 0 : 0.11;
  const tempo = 60 / tema.bpm / 2; // colcheias
  if (proxima < ctx.currentTime) proxima = ctx.currentTime + 0.05;
  while (proxima < ctx.currentTime + 0.3) {
    const i = passoMus % melodia.length;
    if (melodia[i] !== null) nota(freq(melodia[i]), proxima, tempo * 1.8, 0.35, tema.timbre);
    if (tema.pulso) {
      const b = freq(tema.baixos[Math.floor(i / 8) % tema.baixos.length]);
      nota(b / (i % 2 ? 2 : 4), proxima, tempo * 0.9, 0.3, 'sawtooth'); // colcheias, oitava sim, oitava não
      if (i % 4 === 0) tom(trilha, proxima, { f1: 150, f2: 45, dur: 0.15, tipo: 'sine', vol: 0.7 }); // bumbo
      if (i % 4 === 2) ruido(trilha, proxima, { dur: 0.1, f1: 1800, filtro: 'bandpass', vol: 0.4 }); // caixa
    } else if (i % (tema.compasso * 2) === 0) nota(freq(0) / 2, proxima, tempo * tema.compasso * 1.6, 0.4, 'sine'); // o baixo, na tônica
    else if (tema.compasso === 3 && i % 2 === 0) nota(freq(4) / 2, proxima, tempo, 0.18, 'sine'); // a valsa: tum-pá-pá
    passoMus++; proxima += tempo;
  }
}
