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
export function golpes(ctx) {
  const lista = [], brotos = [];
  return {
    lancar(x, z, { raio, dura, dano, desenho = null, de = null, pula = false }) { // pula: pulando, escapa (ondas de choque)
      const g = { x, z, raio, dura, dano, de, pula, t: 0, s: aviso(ctx, x, z, raio), sp: de && desenho ? ctx.mundo.criarSprite(desenho, ...de) : null, desenho };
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

// ---------- Lago (1002): Kraken de Cristal ----------
function krakenCristal(ctx) {
  const { T, g, go, h, f, mundo, monstros, criarMonstro, acordar, ferirHeroi, comNivel, casaDe, toast, som } = ctx;
  const m = criarMonstro(go.nome, { ...T.monstros.tentaculo, nome: g.nome, raio: 0.9, alcance: 2.4 }, g.nivel, go.x + 0.5, go.y + 0.5,
    { vida: g.vida, dano: g.dano, tamanho: 2.2, desenho: go.nome, chefe: 'kraken', coroa: true });
  m.voando = true; // não sai do poço: a IA comum não mexe nele, só o roteiro
  const gs = golpes(ctx);
  const c = { fase: 1, m, tj: 2, exposto: 0, tents: [] };
  const vivos = () => c.tents.filter((t) => t.vida > 0).length;
  c.rotulo = () => (c.exposto > 0 ? 'exposto!' : c.fase === 2 ? 'o redemoinho' : '');
  c.dano = (valor) => valor * (c.exposto > 0 ? g.exposto.mais : vivos() ? g.protegido : 1); // com tentáculos, quase não sente
  const soltar = () => {
    c.tents = [];
    for (let i = 0; i < g.tentaculos.n; i++) {
      const a = (i / g.tentaculos.n) * Math.PI * 2 + Math.random() * 0.6, x = m.x + Math.cos(a) * g.tentaculos.raio, z = m.z + Math.sin(a) * g.tentaculos.raio;
      if (!mundo.andavelMonstro(...casaDe(x, z))) continue;
      const t = criarMonstro('tentaculo', T.monstros.tentaculo, g.nivel - 1, x, z, { vida: g.tentaculos.vida, dano: g.tentaculos.dano, tamanho: 1.3 });
      t.doChefe = true; t.estado = 'vem'; c.tents.push(t);
    }
    toast('Tentáculos saíram da água! Corte todos para expor o Kraken.', 2.5); som('dividir', m);
  };
  c.passo = (dt) => {
    for (const p of gs.passo(dt)) {
      som('quebrar', p);
      if (m.vida > 0 && Math.hypot(h.x - p.x, h.z - p.z) < p.raio) ferirHeroi(comNivel(p.dano, g.nivel, f.nivel), m);
    }
    if (m.vida <= 0) { gs.limpar(); return; }
    if (m.estado === 'dorme') { if (naArena(ctx)) { acordar(m); soltar(); toast('O Kraken de Cristal saiu do poço!', 3); } return; }
    if (c.fase === 1 && m.vida <= m.vidaMax * g.fase2) { c.fase = 2; toast('O Kraken girou a água: o redemoinho puxa para o poço!', 2.5); }
    if (c.exposto > 0) { if ((c.exposto -= dt) <= 0) soltar(); }
    else if (c.tents.length && !vivos()) { c.exposto = g.exposto.dura; toast('Os tentáculos caíram: o Kraken está exposto!', 2.5); som('rei-cai', m); }
    if ((c.tj -= dt) <= 0) { // jatos de água onde o herói está, com aviso
      c.tj = g.jatos.cada * (c.fase === 2 ? 0.7 : 1);
      for (let i = 0; i < g.jatos.n; i++) gs.lancar(h.x + (i ? (Math.random() - 0.5) * g.jatos.espalha * 2 : 0), h.z + (i ? (Math.random() - 0.5) * g.jatos.espalha * 2 : 0), { raio: g.jatos.raio, dura: g.jatos.aviso, dano: g.jatos.dano, desenho: 'jato' });
    }
    if (c.fase === 2 && !h.noAr && naArena(ctx)) { // o redemoinho: puxa o herói para o poço, sem entrar na água nem na parede
      const dx = m.x - h.x, dz = m.z - h.z, d = Math.hypot(dx, dz);
      if (d > 1.6 && d < g.redemoinho.raio) {
        const nx = h.x + (dx / d) * g.redemoinho.forca * dt, nz = h.z + (dz / d) * g.redemoinho.forca * dt;
        if (!mundo.parede(nx, nz) && mundo.casa(...casaDe(nx, nz)) !== '~') { h.x = nx; h.z = nz; }
      }
    }
    // de perto, o Kraken bate com os braços
    if ((c.tb = (c.tb ?? 1.5) - dt) <= 0 && Math.hypot(h.x - m.x, h.z - m.z) < 2.4) { c.tb = 1.6; ferirHeroi(comNivel(g.dano, g.nivel, f.nivel), m); som('golpe-pesado', m); }
  };
  return c;
}

// ---------- Formigueiro (1003): Imperatriz das Formigas ----------
function imperatrizFormigas(ctx) {
  const { T, g, go, h, f, mundo, criarMonstro, acordar, ferirHeroi, comNivel, toast, som, fumaca } = ctx;
  const m = criarMonstro(go.nome, { ...T.monstros['formiga-soldado'], nome: g.nome, velocidade: g.velocidade, alcance: 1.8, raio: 0.7, artigo: 'a' }, g.nivel, go.x + 0.5, go.y + 0.5,
    { vida: g.vida, dano: g.dano, tamanho: 2.0, desenho: go.nome, chefe: 'imperatriz', coroa: true });
  const gs = golpes(ctx);
  const c = { fase: 1, m, to: g.ondas.cada / 2, ta: g.acido.cada, tc: g.cava.cada, cavando: 0, sai: null };
  c.rotulo = () => (c.cavando > 0 ? 'debaixo da terra' : c.fase === 2 ? 'cavando' : '');
  c.dano = (valor) => (c.cavando > 0 ? 0 : valor); // debaixo da terra, nada a alcança
  c.passo = (dt) => {
    for (const p of gs.passo(dt)) {
      if (p.de) som('quebrar', p); else { fumaca(p.x, p.z, mundo.alturaEm(p.x, p.z) + 0.2); som('rei-cai', p); h.tremor = 0.25; }
      if (m.vida > 0 && Math.hypot(h.x - p.x, h.z - p.z) < p.raio && !(p.de && h.noAr)) ferirHeroi(comNivel(p.dano, g.nivel, f.nivel), m);
    }
    if (m.vida <= 0) { gs.limpar(); return; }
    if (m.estado === 'dorme') { if (naArena(ctx)) { acordar(m); toast('A Imperatriz das Formigas se levantou do trono: "Quem roubou a minha geleia?"', 3.5); } return; }
    if (c.fase === 1 && m.vida <= m.vidaMax * g.fase2) { c.fase = 2; toast('A Imperatriz começou a cavar!', 2); }
    if (c.cavando > 0) { // some e sai onde o tremor marcou
      if ((c.cavando -= dt) <= 0) { m.x = c.sai[0]; m.z = c.sai[1]; m.sprite.visible = true; m.investindo = false; m.estado = 'vem'; fumaca(m.x, m.z, mundo.alturaEm(m.x, m.z) + 0.4); }
      return;
    }
    if ((c.to -= dt) <= 0) { c.to = g.ondas.cada; if (chamar(ctx, m, 'formiga', g.ondas.n, g.nivel - 3, g.ondas.max)) { toast('Mais operárias!', 1.2); som('dividir', m); } }
    if ((c.ta -= dt) <= 0) { // ácido em arco: a sombra mostra onde cai
      c.ta = g.acido.cada;
      for (let i = 0; i < g.acido.n; i++) gs.lancar(h.x + (i ? (Math.random() - 0.5) * 3 : 0), h.z + (i ? (Math.random() - 0.5) * 3 : 0), { raio: g.acido.raio, dura: g.acido.voo, dano: g.acido.dano, desenho: 'acido', de: [m.x, m.z] });
    }
    if (c.fase === 2 && (c.tc -= dt) <= 0) { // cava: some e marca no chão onde vai sair
      c.tc = g.cava.cada; c.cavando = g.cava.dura; m.sprite.visible = false; m.investindo = true;
      const a = Math.random() * Math.PI * 2;
      c.sai = [h.x + Math.cos(a) * 1.2, h.z + Math.sin(a) * 1.2];
      if (!mundo.andavelMonstro(...ctx.casaDe(...c.sai))) c.sai = [h.x, h.z];
      gs.lancar(c.sai[0], c.sai[1], { raio: g.cava.raio, dura: g.cava.dura, dano: g.cava.dano });
      fumaca(m.x, m.z, mundo.alturaEm(m.x, m.z) + 0.4); toast('Ela sumiu na terra... o chão está tremendo!', 1.5);
    }
  };
  return c;
}

// ---------- Picos (1004): Dragão do Inverno ----------
function dragaoInverno(ctx) {
  const { T, g, go, h, f, mundo, criarMonstro, acordar, ferirHeroi, comNivel, toast, som, fumaca } = ctx;
  const m = criarMonstro(go.nome, { ...T.monstros['urso-gelo'], nome: g.nome, velocidade: g.velocidade, alcance: 2.0, raio: 0.8, artigo: 'o' }, g.nivel, go.x + 0.5, go.y + 0.5,
    { vida: g.vida, dano: g.dano, tamanho: 2.3, desenho: go.nome, chefe: 'dragao', coroa: true });
  const gs = golpes(ctx), cx = go.x + 0.5, cz = go.y + 0.5;
  // os braseiros acesos do ninho: perto deles o Dragão sente mais
  const braseiros = mundo.objetos.filter((v) => v.o.nome === 'braseiro' && mundo.salaDe(Math.floor(v.o.x), Math.floor(v.o.y))?.letra === ctx.arena);
  const c = { fase: 1, m, ts: 2.5, tv: 3, voando: 0, ang: 0, tc: 0 };
  const pertoDoFogo = () => braseiros.some((b) => Math.hypot(b.x - m.x, b.z - m.z) < g.fogo.raio);
  c.rotulo = () => (c.voando > 0 ? 'voando' : pertoDoFogo() ? 'derretendo!' : c.fase === 2 ? 'furioso' : '');
  c.dano = (valor, fogo) => valor * (pertoDoFogo() ? g.fogo.mais : 1) * (fogo ? 1.3 : 1) * (c.voando > 0 ? g.voo.protege : 1);
  c.passo = (dt) => {
    for (const p of gs.passo(dt)) {
      som('quebrar', p);
      if (m.vida > 0 && Math.hypot(h.x - p.x, h.z - p.z) < p.raio && !(p.de && h.noAr)) ferirHeroi(comNivel(p.dano, g.nivel, f.nivel), m);
    }
    if (m.vida <= 0) { gs.limpar(); return; }
    if (m.estado === 'dorme') { if (naArena(ctx)) { acordar(m); toast('O Dragão do Inverno acordou! Atraia-o para perto dos braseiros: o fogo o enfraquece.', 4); } return; }
    if (pertoDoFogo()) m.quente = 0.3; // vermelho, derretendo
    if (c.fase === 1 && m.vida <= m.vidaMax * g.fase2) { c.fase = 2; c.tv = 1; toast('O Dragão do Inverno abriu as asas!', 2); }
    if (c.voando > 0) { // voa em volta do ninho e faz chover gelo onde o herói está
      c.ang += dt * 0.8; m.x = cx + Math.cos(c.ang) * g.voo.raio; m.z = cz + Math.sin(c.ang) * g.voo.raio;
      if ((c.tc -= dt) <= 0) { c.tc = g.voo.chuva; gs.lancar(h.x + (Math.random() - 0.5), h.z + (Math.random() - 0.5), { raio: 0.9, dura: 0.9, dano: g.voo.dano, desenho: 'gelo', de: [m.x, m.z] }); }
      if ((c.voando -= dt) <= 0) { m.voo = 0; m.investindo = false; m.tonto = g.voo.tonto; m.estado = 'vem'; fumaca(m.x, m.z, mundo.alturaEm(m.x, m.z) + 0.5); som('rei-cai', m); h.tremor = 0.3; toast('Pousou tonto: agora!', 1.5); }
      return;
    }
    if (c.fase === 2 && (c.tv -= dt) <= 0) { c.tv = g.voo.cada; c.voando = g.voo.dura; m.voo = 1.6; m.investindo = true; c.ang = Math.atan2(m.z - cz, m.x - cx); toast('O Dragão levantou voo: chuva de gelo!', 2); return; }
    if ((c.ts -= dt) <= 0 && !(m.tonto > 0)) { // o sopro de gelo em leque, na direção do herói
      c.ts = g.sopro.cada * (c.fase === 2 ? 0.8 : 1);
      const a = Math.atan2(h.x - m.x, h.z - m.z);
      for (const d of [-g.sopro.abertura, 0, g.sopro.abertura]) for (const r of [1.8, 3.2, 4.6]) {
        gs.lancar(m.x + Math.sin(a + d) * r, m.z + Math.cos(a + d) * r, { raio: g.sopro.raio, dura: g.sopro.aviso, dano: g.sopro.dano, desenho: 'gelo' });
      }
      som('aviso-goblin', m);
    }
  };
  return c;
}

// ---------- Torre (1005): Malvar, o Magnífico (o fim do Ato 2) ----------
function malvarMagnifico(ctx) {
  const { T, g, go, h, f, mundo, criarMonstro, acordar, ferirHeroi, comNivel, casaDe, toast, som, fumaca } = ctx;
  const m = criarMonstro(go.nome, { ...T.monstros['armadura-espelhada'], nome: g.nome, velocidade: g.velocidade, alcance: 2.4, raio: 0.9, disfarce: undefined, artigo: '' }, g.nivel, go.x + 0.5, go.y + 0.5,
    { vida: g.vida, dano: g.dano, tamanho: 3.0, desenho: go.nome, chefe: 'magnifico', coroa: true });
  const gs = golpes(ctx);
  const c = { fase: 1, m, tp: g.pisao.cada, tpose: g.pose.cada, posando: 0, tr: g.reflexos.cada / 2, tz: g.raios.cada };
  c.rotulo = () => (c.fase === 3 ? 'fugindo!' : c.posando > 0 ? 'fazendo a Pose' : c.fase === 2 ? 'com os reflexos' : '');
  c.dano = (valor) => valor * (c.posando > 0 ? g.pose.mais : 1) * (c.fase === 3 ? g.fuga.mais : 1);
  c.passo = (dt) => {
    for (const p of gs.passo(dt)) {
      if (!p.desenho) { fumaca(p.x, p.z, mundo.alturaEm(p.x, p.z) + 0.3); h.tremor = 0.3; som('rei-cai', p); } else som('quebrar', p);
      if (m.vida > 0 && Math.hypot(h.x - p.x, h.z - p.z) < p.raio && !(p.pula && h.noAr)) ferirHeroi(comNivel(p.dano, g.nivel, f.nivel), m);
    }
    if (m.vida <= 0) { gs.limpar(); return; }
    if (m.estado === 'dorme') { if (naArena(ctx)) { acordar(m); toast('Malvar cresceu até o céu: "Contemplem o MAGNÍFICO!" Pule as ondas de choque.', 4); } return; }
    if (c.fase === 1 && m.vida <= m.vidaMax * g.fase2) { c.fase = 2; toast('"Meus reflexos, ataquem!"', 2); }
    if (c.fase === 2 && m.vida <= m.vidaMax * g.fase3) { // encolhe e foge
      c.fase = 3; c.posando = 0; m.investindo = true; m.escala.multiplyScalar(0.45);
      fumaca(m.x, m.z, mundo.alturaEm(m.x, m.z) + 0.5); som('dividir', m);
      toast('Malvar encolheu! "Minha coroa! Minha capa! Minha dignidade!" Pegue-o!', 3.5);
    }
    if (c.fase === 3) { // foge para longe do herói, sem atravessar parede
      const dx = m.x - h.x, dz = m.z - h.z, d = Math.hypot(dx, dz) || 1;
      if (d < 7) for (const giro of [0, 0.8, -0.8, 1.6, -1.6]) {
        const a = Math.atan2(dz, dx) + giro, k = g.fuga.velocidade * dt, nx = m.x + Math.cos(a) * k, nz = m.z + Math.sin(a) * k;
        if (mundo.andavelMonstro(...casaDe(nx, nz))) { m.x = nx; m.z = nz; break; }
      }
      return;
    }
    if (c.posando > 0) { if ((c.posando -= dt) <= 0) { m.investindo = false; m.estado = 'vem'; } return; }
    if ((c.tpose -= dt) <= 0) { c.tpose = g.pose.cada; c.posando = g.pose.dura; m.investindo = true; toast('Malvar parou para se admirar no espelho: a Pose! Agora!', 2); return; }
    if ((c.tp -= dt) <= 0) { c.tp = g.pisao.cada; gs.lancar(m.x, m.z, { raio: g.pisao.raio, dura: g.pisao.aviso, dano: g.pisao.dano, pula: true }); som('aviso-goblin', m); }
    if (c.fase < 2) return;
    if ((c.tr -= dt) <= 0) { c.tr = g.reflexos.cada; if (chamar(ctx, m, 'reflexo', g.reflexos.n, g.nivel - 2, g.reflexos.max)) toast('Reflexos!', 1.2); }
    if ((c.tz -= dt) <= 0) { // raios em linha, na direção do herói
      c.tz = g.raios.cada;
      const a = Math.atan2(h.x - m.x, h.z - m.z);
      for (let r = 2; r <= 9; r += 1.6) gs.lancar(m.x + Math.sin(a) * r, m.z + Math.cos(a) * r, { raio: g.raios.raio, dura: g.raios.aviso, dano: g.raios.dano, desenho: 'dardo' });
    }
  };
  return c;
}

const CHEFES = { 'carvalho-anciao': carvalhoAnciao, 'kraken-cristal': krakenCristal, 'imperatriz-formigas': imperatrizFormigas, 'dragao-inverno': dragaoInverno, 'malvar-magnifico': malvarMagnifico };

/** O chefe do Ato 2 desta ala, ou null se o nome não é de um deles. */
export function criarChefe2(nome, ctx) {
  return CHEFES[nome] ? CHEFES[nome](ctx) : null;
}
