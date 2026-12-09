// Os Guardiões do Ato 2 (alas 1001 a 1005). Cada um é um monstro com coroa (a vida é do grupo, somada no servidor) e um
// roteiro: passo(dt), rotulo() (o que aparece ao lado do nome na barra) e, se quiser, dano(valor, fogo) (o que dói mais).
// O combate.js chama criarChefe2(nome, ctx) depois dos Guardiões da história. Os números ficam em tabelas.php (guardioes).

/** Um aviso no chão: um círculo escuro que vai escurecendo até o golpe. */
function aviso({ THREE, mundo }, x, z, raio) {
  const s = new THREE.Mesh(new THREE.CircleGeometry(raio, 18), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0, depthWrite: false }));
  s.rotation.x = -Math.PI / 2;
  s.position.set(x, mundo.alturaEm(x, z) + 0.03, z);
  mundo.cena.add(s);
  return s;
}

/**
 * Golpes com aviso: cada um tem um círculo no chão por 'dura' segundos e então cai. Com 'de' e 'desenho', o desenho voa em arco
 * de 'de' até o alvo (castanhas, bolas); sem 'de', o desenho brota do chão no fim (raízes, tentáculos). passo(dt) devolve os que caíram.
 */
function golpes(ctx) {
  const lista = [], brotos = [];
  return {
    lancar(x, z, { raio, dura, dano, desenho = null, de = null }) {
      const g = { x, z, raio, dura, dano, de, t: 0, s: aviso(ctx, x, z, raio), sp: de && desenho ? ctx.mundo.criarSprite(desenho, ...de) : null, desenho };
      lista.push(g);
    },
    passo(dt) {
      const caiu = [];
      for (const b of [...brotos]) if ((b.t -= dt) <= 0) { b.s.removeFromParent(); brotos.splice(brotos.indexOf(b), 1); }
      for (const g of [...lista]) {
        g.t += dt;
        const k = Math.min(1, g.t / g.dura), chao = ctx.mundo.alturaEm(g.x, g.z);
        g.s.material.opacity = 0.12 + 0.4 * k;
        if (g.sp) g.sp.position.set(g.de[0] + (g.x - g.de[0]) * k, chao + 0.3 + (1 - k) * 1.2 + Math.sin(k * Math.PI) * 2.2, g.de[1] + (g.z - g.de[1]) * k);
        if (k < 1) continue;
        lista.splice(lista.indexOf(g), 1); g.s.removeFromParent(); g.sp?.removeFromParent();
        if (!g.de && g.desenho) brotos.push({ s: ctx.mundo.criarSprite(g.desenho, g.x, g.z), t: 0.7 });
        caiu.push(g);
      }
      return caiu;
    },
    limpar() { for (const g of [...lista, ...brotos]) { g.s.removeFromParent(); g.sp?.removeFromParent(); } lista.length = 0; brotos.length = 0; },
  };
}

/** Chama ajudantes perto do chefe (contam como do chefe: somem quando ele cai). */
function chamar(ctx, m, tipo, n, nivel, max) {
  const { T, monstros, criarMonstro, mundo, casaDe } = ctx;
  if (monstros.filter((o) => o.doChefe && o.vida > 0).length >= max) return 0;
  let feitos = 0;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, x = m.x + Math.cos(a) * 1.6, z = m.z + Math.sin(a) * 1.6;
    if (!mundo.andavelMonstro(...casaDe(x, z))) continue;
    const o = criarMonstro(tipo, T.monstros[tipo], nivel, x, z, { tamanho: 0.9 });
    o.doChefe = true; o.estado = 'vem'; feitos++;
  }
  return feitos;
}

/** O herói está na arena do chefe? */
const naArena = (ctx) => ctx.mundo.salaDe(...ctx.casaDe(ctx.h.x, ctx.h.z))?.letra === ctx.arena;

// ---------- Floresta (1001): Carvalho Ancião ----------
function carvalhoAnciao(ctx) {
  const { T, g, go, h, f, criarMonstro, acordar, ferirHeroi, comNivel, toast, som, fumaca } = ctx;
  const m = criarMonstro(go.nome, { ...T.monstros.cogumelo, nome: g.nome, velocidade: g.velocidade, alcance: 1.7, recarga: 1.6, aviso: 0.7, raio: 0.6 }, g.nivel, go.x + 0.5, go.y + 0.5,
    { vida: g.vida, dano: g.dano, tamanho: 1.7, desenho: go.nome, chefe: 'carvalho', coroa: true });
  const gs = golpes(ctx);
  const c = { fase: 1, m, t: 2, tc: g.castanhas.cada, tl: g.lobinhos.cada / 2, rotulo: () => (c.fase === 2 ? 'jogando castanhas' : '') };
  c.dano = (valor, fogo) => valor * (fogo ? g.fogo : 1); // fraqueza: fogo
  c.passo = (dt) => {
    for (const p of gs.passo(dt)) {
      if (!p.de) som('quebrar', p); else { fumaca(p.x, p.z, ctx.mundo.alturaEm(p.x, p.z) + 0.2); som('pao', p); }
      if (m.vida > 0 && Math.hypot(h.x - p.x, h.z - p.z) < p.raio && !(p.de && h.noAr)) ferirHeroi(comNivel(p.dano, g.nivel, f.nivel), m);
    }
    if (m.vida <= 0) { gs.limpar(); return; }
    if (m.estado === 'dorme') { if (naArena(ctx)) { acordar(m); toast('O Carvalho Ancião abriu os olhos: "Quem pisa nas minhas raízes?" Fogo dói mais nele.', 4); } return; }
    if (c.fase === 1 && m.vida <= m.vidaMax * g.fase2) { c.fase = 2; toast('O Carvalho Ancião sacudiu a copa: castanhas e lobinhos!', 2.5); som('dividir', m); }
    // raízes: uma onde o herói está e outras em volta, com aviso
    if ((c.t -= dt) <= 0 && naArena(ctx)) {
      c.t = g.raizes.cada * (c.fase === 2 ? 1.3 : 1);
      for (let i = 0; i < g.raizes.n; i++) {
        const a = Math.random() * Math.PI * 2, r = i ? g.raizes.espalha * (0.5 + Math.random() * 0.5) : 0;
        gs.lancar(h.x + Math.cos(a) * r, h.z + Math.sin(a) * r, { raio: g.raizes.raio, dura: g.raizes.aviso, dano: g.raizes.dano, desenho: 'raiz' });
      }
      som('aviso-goblin', m);
    }
    if (c.fase < 2) return;
    if ((c.tc -= dt) <= 0) { // castanhas em arco: a sombra mostra onde caem
      c.tc = g.castanhas.cada;
      gs.lancar(h.x + (Math.random() - 0.5), h.z + (Math.random() - 0.5), { raio: g.castanhas.raio, dura: g.castanhas.voo, dano: g.castanhas.dano, desenho: 'castanha', de: [m.x, m.z] });
    }
    if ((c.tl -= dt) <= 0) { c.tl = g.lobinhos.cada; if (chamar(ctx, m, 'lobinho', g.lobinhos.n, g.nivel - 2, g.lobinhos.max)) toast('Lobinhos de folha!', 1.2); }
  };
  return c;
}

const CHEFES = { 'carvalho-anciao': carvalhoAnciao };

/** O chefe do Ato 2 desta ala, ou null se o nome não é de um deles. */
export function criarChefe2(nome, ctx) {
  return CHEFES[nome] ? CHEFES[nome](ctx) : null;
}
