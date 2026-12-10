// Andar à toa dos pets e dos moradores. Só as contas: quem chama (combate.js) desenha. Números: tabelas.php.

const entre = ([a, b], sorte) => a + sorte() * (b - a);

/** Um passo de p até (tx, tz), escorregando na parede. Devolve quanto andou. */
const andar = (p, tx, tz, maximo, livre) => {
  const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz);
  if (d <= 0.15) return 0;
  const k = Math.min(d, maximo), nx = p.x + dx / d * k, nz = p.z + dz / d * k;
  const ir = [[nx, nz], [nx, p.z], [p.x, nz]].find(([x, z]) => livre(x, z));
  if (!ir) return 0;
  const andou = Math.hypot(ir[0] - p.x, ir[1] - p.z);
  [p.x, p.z] = ir;
  return andou;
};

/** Um ponto sorteado a `passo` casas de (x, z), ou null se não der para ir. */
const sortear = (x, z, passo, serve, sorte) => {
  const a = sorte() * Math.PI * 2, px = x + Math.cos(a) * passo, pz = z + Math.sin(a) * passo;
  return serve(px, pz) ? [px, pz] : null;
};

/**
 * O pet segue o dono como o mercenário: até a 'folga' passeia por onde está; mais longe, vem até ficar a 'perto'.
 * Preso a mais de 'longe', aparece em `atras`. Devolve quanto andou.
 */
export function passoPet(p, dono, atras, P, dt, livre, sorte = Math.random) {
  let d = Math.hypot(p.x - dono.x, p.z - dono.z);
  if (d > P.longe) { [p.x, p.z] = livre(...atras) ? atras : [dono.x, dono.z]; p.alvo = null; d = Math.hypot(p.x - dono.x, p.z - dono.z); }
  p.seguindo = d > P.folga || (p.seguindo && d > P.perto + 0.3);
  if (p.seguindo) {
    p.alvo = null;
    return andar(p, dono.x + (p.x - dono.x) / d * P.perto, dono.z + (p.z - dono.z) / d * P.perto, P.velocidade * (d > P.folga + 1 ? 1.6 : 1) * dt, livre);
  }
  if ((p.toaT = (p.toaT ?? 0) - dt) <= 0) {
    p.toaT = entre(P.toa, sorte);
    p.alvo = sortear(p.x, p.z, P.passo, (x, z) => { const k = Math.hypot(x - dono.x, z - dono.z); return k > 1.2 && k < P.folga && livre(x, z); }, sorte);
  }
  return p.alvo ? andar(p, ...p.alvo, P.velocidade * 0.3 * dt, livre) : 0;
}

/** O morador anda até 'raio' casas do lugar dele (p.lar) e fica parado com o herói a menos de 'parar'. Devolve quanto andou. */
export function passoMorador(p, heroi, M, dt, livre, sorte = Math.random) {
  p.lar ||= [p.x, p.z];
  p.toaT ??= entre(M.toa, sorte); // cada um sai numa hora
  if (Math.hypot(p.x - heroi.x, p.z - heroi.z) < M.parar) { p.alvo = null; return 0; }
  if ((p.toaT -= dt) <= 0) {
    p.toaT = entre(M.toa, sorte);
    p.alvo = sortear(...p.lar, sorte() * M.raio, livre, sorte);
  }
  return p.alvo ? andar(p, ...p.alvo, M.velocidade * dt, livre) : 0;
}
