// Os golpes de cada arma (combate.js, a arma na mão em app.js e o boneco em bonecos.js usam as mesmas contas).
// Cada passo do combo: quanto dura (s) e em que fração dele a arma corta (o dano entra e a flecha sai nesse instante).
// O guerreiro faz 3 cortes de espada, o guardião 2 de maça e uma batida de escudo; arqueiro e mago têm um movimento só.
export const GOLPES = {
  espada: [{ dura: 0.3, corte: 0.45 }, { dura: 0.3, corte: 0.45 }, { dura: 0.44, corte: 0.6 }],
  maca: [{ dura: 0.34, corte: 0.5 }, { dura: 0.34, corte: 0.5 }, { dura: 0.38, corte: 0.45 }],
  arco: [{ dura: 0.36, corte: 0.45 }],
  cajado: [{ dura: 0.36, corte: 0.4 }],
};
/** Quanto tempo depois de um golpe ainda dá para puxar o próximo do combo (s, além da recarga). */
export const JANELA = 0.5;
/** O passo (1, 2, 3...) do combo daquela arma; 0 = golpe de habilidade, que usa o primeiro movimento. */
export const passo = (arma, combo) => { const g = GOLPES[arma] || GOLPES.espada; return g[Math.max(0, (combo || 1) - 1) % g.length]; };
export const passos = (arma) => (GOLPES[arma] || GOLPES.espada).length;
