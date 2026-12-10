// A casa do grupo, dentro da Vila (marcos 31 e 32): os móveis comprados (tabelas.casa, do grupo em G.casa), um troféu de cada
// Guardião vencido num pedestal (o modelo 3D, ou o desenho 2D no modo simples) e o aquário com os peixes recordes (G.recordes).
// O que está dentro fica num grupo só, escondido com o herói longe (desempenho); de longe a porta da casa fica fechada, para
// ninguém ver a sala vazia pela porta aberta. No quintal (marco 36) passeiam os pets do herói que não estão com ele.
import * as THREE from '../vendor/three-0.187.0/three.module.min.js';
import * as arte from './arte.js';
import { textura } from './mundo3d.js';
import { criarMonstro3d, modo } from './monstros3d.js';

const VIZ = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const GIRO = { sul: 0, leste: Math.PI / 2, norte: Math.PI, oeste: -Math.PI / 2 }; // para onde a frente do móvel olha
const PERTO_DA_PORTA = 2.5; // casas: daqui a porta abre e o que está dentro aparece
const VE_O_QUINTAL = 10;    // casas: daqui os pets aparecem por cima da cerca
const TROFEU = 0.45;        // altura da miniatura do Guardião
const AQUARIO = { largo: 0.6, alto: 0.6, comprido: 1.1, pe: 0.4 }; // o vidro (x, y, z) em cima de um móvel de 'pe' de altura

export function criarCasa({ mundo, ala, T, G, f, novoPet }) {
  const cantos = ala.objetos.filter((o) => o.tipo === 'movel');
  if (!cantos.length) return null;
  const dentro = new THREE.Group();
  mundo.cena.add(dentro);
  const daCasa = (x, z) => !!mundo.props(Math.floor(x), Math.floor(z)).casa;
  const chao = (x, z) => mundo.alturaEm(x, z);
  const plano = (l, a, mapa, x, y, z, giroX, giroY) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(l, a), new THREE.MeshBasicMaterial({ map: mapa, alphaTest: 0.5, side: THREE.DoubleSide }));
    m.material.color.setRGB(...mundo.luzEm(x, z));
    m.position.set(x, y, z); m.rotation.set(giroX, giroY, 0, 'YXZ');
    return m;
  };

  // as portas que dão para fora da casa: uma folha de tábuas no meio da passagem
  const madeira = textura(arte.parede('madeira'));
  const portas = [];
  for (let y = 0; y < mundo.altura; y++) for (let x = 0; x < mundo.largura; x++) {
    if (mundo.casa(x, y) !== 'D' || !daCasa(x, y)) continue;
    const fora = VIZ.find(([dx, dy]) => !daCasa(x + dx, y + dy) && '.,r'.includes(mundo.casa(x + dx, y + dy)));
    if (!fora) continue;
    const folha = plano(1, 1.6, madeira, x + 0.5, chao(x, y) + 0.8, y + 0.5, 0, fora[0] ? Math.PI / 2 : 0);
    mundo.cena.add(folha);
    portas.push({ x: x + 0.5, z: y + 0.5, folha });
  }

  // o quintal: o chão livre onde os pets passeiam
  const canteiros = [];
  for (let y = 0; y < mundo.altura; y++) for (let x = 0; x < mundo.largura; x++) if (mundo.props(x, y).quintal && mundo.casa(x, y) === '.' && !mundo.ocupa(x, y) && !(mundo.casa(x - 1, y) === 'H' && mundo.casa(x + 1, y) === 'H') /* o vão do portão */) canteiros.push([x + 0.5, y + 0.5]);
  const meioQuintal = canteiros.length ? canteiros[canteiros.length >> 1] : null;

  let assinatura = '', trofeus = [], peixes = [], pets = [];
  /** Monta de novo o que está dentro quando os móveis, os Guardiões vencidos ou os recordes mudam (ou o modo simples). */
  const atualizar = (forcar = false) => {
    const nova = JSON.stringify([G.casa, G.guardioes, G.recordes, f.pets, f.pet, modo.simples, modo.detalhado]);
    if (nova === assinatura && !forcar) return;
    assinatura = nova;
    for (const c of [...dentro.children]) c.removeFromParent();
    trofeus = []; peixes = [];
    // os pets de casa, espalhados pelo quintal
    const meus = canteiros.length ? (f.pets || []).filter((id) => id !== f.pet && T.pets[id]) : [];
    pets = meus.map((id, i) => {
      const [x, z] = canteiros[Math.floor((i + 0.5) * canteiros.length / meus.length)];
      const adulto = (f.petVitorias?.[id] || 0) >= T.petAdulto.vitorias, p = novoPet(id, x, z, adulto);
      p.corpo.tingir(...mundo.luzEm(x, z));
      dentro.add(p.corpo);
      return Object.assign(p, { cx: x, cz: z, fase: i * 1.9, vel: 0.35 + ((i * 0.41) % 1) * 0.35 });
    });
    const casa = G.casa || {};
    for (const o of cantos) {
      const x = o.x + 0.5, z = o.y + 0.5, op = T.casa.moveis[o.nome]?.opcoes[casa[o.nome]];
      if (op?.tapete) {
        const [cor, franja] = op.tapete.split(':');
        dentro.add(plano(3, 2, textura(arte.tapete(cor, franja), false), x, chao(x, z) + 0.01, z, -Math.PI / 2, 0));
      } else if (op?.quadro) {
        const giro = { norte: 0, sul: Math.PI, leste: -Math.PI / 2, oeste: Math.PI / 2 }[o.props.olha] ?? 0;
        dentro.add(plano(0.8, 0.8, textura(arte.quadro(op.quadro), false), x - Math.sin(giro) * 0.47, chao(x, z) + 1.3, z - Math.cos(giro) * 0.47, 0, giro));
      } else { // sem móvel: a plaquinha de venda marca o canto
        const m = mundo.criarObjeto(op?.desenho || 'placa-venda', x, z, op?.cor);
        dentro.add(m);
        o.placa = op ? null : m;
        if (!m.isSprite) m.rotation.y = GIRO[o.props.olha] ?? (o.x < 4 ? Math.PI / 2 : o.x > 7 ? -Math.PI / 2 : 0); // a frente para o meio do cômodo
      }
      if (op) o.placa = null;
    }
    // troféus: a miniatura de cada Guardião vencido em cima do pedestal dele
    for (const o of ala.objetos) {
      if (o.nome !== 'pedestal' || !o.props.trofeu || !G.guardioes.includes(o.props.trofeu)) continue;
      const x = o.x + 0.5, z = o.y + 0.5, y = chao(x, z) + arte.SPRITES.pedestal.altura + TROFEU / 2;
      const g = !modo.simples && criarMonstro3d(o.props.trofeu);
      const corpo = g || mundo.criarSprite(o.props.trofeu, x, z);
      corpo.scale.multiplyScalar(TROFEU / corpo.scale.y);
      corpo.position.set(x, y, z);
      if (g) g.tingir(...mundo.luzEm(x, z).map((v) => Math.min(1, v))); // a lareira estourava o cristal do Kraken em branco
      dentro.add(corpo);
      trofeus.push(corpo);
    }
    // o aquário: vidro azul num móvel de madeira, e um peixe de cada recorde nadando de um lado para o outro
    const aq = ala.objetos.find((o) => o.nome === 'aquario');
    if (aq) {
      const x = aq.x + 0.5, z = aq.y + 0.5, y0 = chao(x, z), A = AQUARIO;
      const pe = new THREE.Mesh(new THREE.BoxGeometry(A.largo + 0.1, A.pe, A.comprido + 0.1), new THREE.MeshBasicMaterial({ color: new THREE.Color('#6A4A2E').multiply(new THREE.Color(...mundo.luzEm(x, z))) }));
      pe.position.set(x, y0 + A.pe / 2, z);
      const vidro = new THREE.Mesh(new THREE.BoxGeometry(A.largo, A.alto, A.comprido), new THREE.MeshBasicMaterial({ color: '#6FB0E8', transparent: true, opacity: 0.35, depthWrite: false }));
      vidro.position.set(x, y0 + A.pe + A.alto / 2, z);
      vidro.renderOrder = 1; // depois dos peixes, para eles aparecerem através do vidro
      dentro.add(pe, vidro);
      Object.entries(G.recordes || {}).forEach(([id, r], i) => {
        const d = T.pesca.peixes[id];
        if (!d || !arte.SPRITES[id]) return;
        const s = mundo.criarObjeto(id, x, z), k = (r.tamanho - d.tamanho[0]) / (d.tamanho[1] - d.tamanho[0]);
        s.scale.multiplyScalar((0.1 + 0.12 * k) / s.scale.y);
        dentro.add(s);
        peixes.push({ s, x, z, y: y0 + A.pe + 0.12 + ((i * 0.37) % 1) * (A.alto - 0.24), fase: i * 1.7, vel: 0.5 + ((i * 0.53) % 1) * 0.5, larg: s.scale.x });
      });
    }
  };

  /** A cada quadro: mostra o que está dentro só com o herói na casa ou perto da porta (que abre), e anima troféus e peixes. */
  const passo = (h, t) => {
    // móvel no chão bloqueia a passagem (tapete e quadro não), mas só depois que o herói sai de cima, para não prender
    for (const o of cantos) {
      const op = T.casa.moveis[o.nome]?.opcoes[(G.casa || {})[o.nome]];
      const bloqueia = !!op && !op.tapete && !op.quadro; // a plaquinha não atrapalha a passagem
      if (!bloqueia || Math.abs(h.x - o.x - 0.5) > 0.75 || Math.abs(h.z - o.y - 0.5) > 0.75) mundo.ocupar(o.x, o.y, bloqueia);
    }
    const perto = daCasa(h.x, h.z) || portas.some((p) => Math.hypot(p.x - h.x, p.z - h.z) < PERTO_DA_PORTA)
      || (!!meioQuintal && Math.hypot(meioQuintal[0] - h.x, meioQuintal[1] - h.z) < VE_O_QUINTAL);
    dentro.visible = perto;
    for (const p of portas) p.folha.visible = !perto;
    if (!perto) return;
    for (const c of trofeus) { c.mexer?.(t * 3, t); if (c.isGroup) c.rotation.y = t * 0.6; }
    // um "oito" pequeno em volta do canteiro de cada um: não sai da casa dele, então não precisa de colisão
    for (const p of pets) {
      const a = t * p.vel + p.fase;
      p.x = p.cx + Math.sin(a) * 0.35; p.z = p.cz + Math.sin(a * 2) * 0.2;
      const voa = p.d.voa ? p.d.voa + Math.sin(t * 3 + p.fase) * 0.06 : Math.abs(Math.sin(t * 6 * p.vel + p.fase)) * 0.05;
      p.corpo.position.set(p.x, chao(p.x, p.z) + p.corpo.scale.y / 2 + voa, p.z);
      if (p.corpo.isGroup) p.corpo.rotation.y = Math.atan2(Math.cos(a) * 0.35, Math.cos(a * 2) * 0.4);
      p.corpo.mexer?.(a * 8, t);
    }
    for (const p of peixes) {
      const a = t * p.vel + p.fase, meio = AQUARIO.comprido / 2 - 0.15;
      p.s.position.set(p.x + Math.sin(a * 0.7) * 0.12, p.y + Math.sin(a * 1.3) * 0.03, p.z + Math.sin(a) * meio);
      // o desenho e o modelo olham para a esquerda: o desenho espelha, o modelo gira para onde nada
      if (p.s.isSprite) p.s.scale.x = Math.cos(a) > 0 ? -p.larg : p.larg; else p.s.rotation.y = Math.cos(a) > 0 ? Math.PI / 2 : -Math.PI / 2;
    }
  };

  /** O canto de móvel mais perto (até 1,5 casa), para o Usar. */
  const cantoPerto = (h) => {
    let melhor = null, d0 = 1.5;
    for (const o of cantos) { const d = Math.hypot(o.x + 0.5 - h.x, o.y + 0.5 - h.z); if (d < d0) { melhor = o; d0 = d; } }
    return melhor;
  };

  /** O pet do quintal para onde o herói está olhando (o mais no meio da vista), até `alcance` casas; null fora dali. */
  const petOlhado = (h, alcance = 2) => {
    let melhor = null, nota = Infinity;
    if (dentro.visible) for (const p of pets) {
      const dx = p.x - h.x, dz = p.z - h.z, d = Math.hypot(dx, dz), vira = Math.cos(Math.atan2(dx, -dz) - h.angulo);
      if (d > alcance || (vira < 0.85 && !(d < 1.2 && vira > 0.6))) continue;
      const n = (1 - vira) * 8 + d * 0.2; // o do meio da tela ganha de um colado de lado
      if (n < nota) { melhor = p; nota = n; }
    }
    return melhor;
  };
  /** O nome e o que o pet faz, em cima do que o herói está olhando. */
  const nomePet = (h) => {
    const p = petOlhado(h, 5);
    if (!p) return [];
    const mais = p.adulto && !p.d.enfeite ? ` Adulto: ajuda ${Math.round((T.petAdulto.mais - 1) * 100)}% mais.` : '';
    return [{ m: { x: p.x, z: p.z, sprite: p.corpo }, texto: `${p.d.nome}${p.adulto ? ' · adulto' : ''}`, funcao: `${p.d.texto}${mais}`, cor: 'npc pet' }];
  };

  /** O nome em cima das plaquinhas mais perto (no máximo 3), para ficar claro o que dá para comprar ali. */
  const placas = (h) => (!daCasa(h.x, h.z) || mundo.props(Math.floor(h.x), Math.floor(h.z)).quintal ? [] : cantos.filter((o) => o.placa)
    .map((o) => ({ o, d: Math.hypot(o.x + 0.5 - h.x, o.y + 0.5 - h.z) })).filter((p) => p.d < 3.2).sort((a, b) => a.d - b.d).slice(0, 3)
    .map(({ o }) => {
      const m = T.casa.moveis[o.nome], precos = Object.values(m.opcoes).map((op) => op.preco);
      return { m: { x: o.x + 0.5, z: o.y + 0.5, sprite: o.placa }, texto: `${m.nome} à venda`, funcao: `de ${Math.min(...precos)} a ${Math.max(...precos)} ouro`, cor: 'npc' };
    }));

  atualizar(true);
  return { atualizar, passo, cantoPerto, placas, petOlhado, nomePet };
}
