// A pescaria no lago da Vila (marco 30): as contas, sem tela nem 3D (combate.js mostra a boia e app.js a barra).
// Os números ficam em tabelas.pesca (P). Usar lança a linha; a boia afunda depois de uns segundos ("!") e há pouco tempo para
// apertar Atacar (ou Usar): acertou o momento, o peixe sai.

const entre = ([min, max], r) => min + (max - min) * r;

/** O que vem no anzol: { tralha } ou { peixe, tamanho em cm }. r: três sorteios de 0 a 1. Os da noite só mordem à noite. */
export function sortearPeixe(P, noite, [r1, r2, r3]) {
  if (r1 < P.tralha) { const ids = Object.keys(P.tralhas); return { tralha: ids[Math.min(ids.length - 1, Math.floor(r2 * ids.length))] }; }
  const ids = Object.keys(P.peixes).filter((id) => noite || !P.peixes[id].noite);
  let k = r2 * ids.reduce((t, id) => t + P.peixes[id].chance, 0), peixe = ids[ids.length - 1];
  for (const id of ids) { k -= P.peixes[id].chance; if (k < 0) { peixe = id; break; } }
  return { peixe, tamanho: Math.round(entre(P.peixes[peixe].tamanho, r3 * r3)) }; // r3²: os grandes são raros
}

/** O ouro de um peixe (a mesma conta de Mundo::peixe). */
export const precoPeixe = (P, id, cm) => Math.round(P.peixes[id].ouro[0] + P.peixes[id].ouro[1] * cm);

/**
 * Uma pescada, do lançar até o fim. passo(dt, apertando) devolve null enquanto segue, 'pegou' (o.vem diz o quê) ou 'escapou'
 * (não apertou a tempo). fisgar() é o aperto avulso (o botão Usar): true se pegou. Apertar antes da hora assusta o peixe e a
 * espera recomeça (o.cedo fica positivo por um instante). sorteio: Math.random (os testes passam um fixo).
 */
export function criarPesca(P, noite, sorteio = Math.random) {
  const o = { estado: 'espera', t: entre(P.espera, sorteio()), cedo: 0, vem: null };
  let antes = true; // só vale apertar de novo: segurar Atacar desde antes não fisga sozinho
  o.fisgar = () => {
    if (o.estado !== 'fisgou') return false;
    o.estado = 'fim';
    o.vem = sortearPeixe(P, noite, [sorteio(), sorteio(), sorteio()]);
    return true;
  };
  o.passo = (dt, apertando) => {
    const apertou = apertando && !antes;
    antes = apertando;
    o.cedo = Math.max(0, o.cedo - dt);
    if (o.estado === 'espera') {
      if (apertou) { o.t = entre(P.espera, sorteio()); o.cedo = 1.2; }
      else if ((o.t -= dt) <= 0) { o.estado = 'fisgou'; o.t = P.fisgar; }
      return null;
    }
    if (o.estado !== 'fisgou') return null;
    if (apertou) { o.fisgar(); return 'pegou'; }
    if ((o.t -= dt) <= 0) { o.estado = 'fim'; return 'escapou'; }
    return null;
  };
  return o;
}
