// O jogo de uma ala, solo (marco 4): o herói, os monstros, os projéteis, baús, chaves, santuários, o saco e o Guardião.
// Os números vêm de api/tabelas (src/mundo/tabelas.php). A ficha do herói é a do servidor: este arquivo muda
// a ficha e chama salvar(); a tela (app.js) só desenha a câmera e o painel a partir de jogo.heroi e jogo.painel().
// O mundo da campanha (monstros, portas, santuários, Guardiões) vem de api/mundo: paraEnviar() diz o que mudou, receber() aplica a resposta.
import * as THREE from '../vendor/three-0.187.0/three.module.min.js';
import { ARENA, defChefe, desafiaveis } from './arena.js';
import * as I from './itens.js';
import { criarBoneco } from './bonecos.js';
import { NPCS } from './balcao.js';
import { criarMonstro3d, modo } from './monstros3d.js';
import * as GP from './golpes.js';
import { CORES_MAGIA } from './magias.js';
import { criarChefe2, golpes } from './chefes2.js';
import { criarCasa } from './casa.js';
import { criarPesca, precoPeixe } from './pesca.js';
import { passoPet, passoMorador } from './passeio.js';
import { GENTE_NOMES } from './objetos3d.js';
import { horaDe } from './mundo3d.js';
/** Número de ala que é um andar das Catacumbas (7 a 999); de 1001 em diante é o Ato 2. */
const catacumba = (n) => n >= 7 && n <= 999;

const VIZ8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
const VIZ_CRUZ = VIZ8.slice(0, 4);
const porNivel = ([base, por], n) => base + por * n;
// o que o botão USAR diz perto de cada objeto (a tocha da Toca, nome 'tochao', é "acender")
const ACAO_USAR = { portal: 'voltar à Vila', brinquedo: 'pegar', bau: 'abrir baú', pergaminho: 'ler', estatua: 'olhar', santuario: 'santuário', npc: 'falar', alavanca: 'puxar' };
const SOM_ATAQUE = { arco: 'espada', golpe: 'maca', flecha: 'flecha', dardo: 'dardo' };
const angDif = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/** O que cada morador diz quando volta a ser gente (as estátuas sem vira=). */
const FALA_MORADOR = {
  bocejando: 'Que sono... Dormi quanto tempo? Um ano?!', 'escovando-cavalo': 'O cavalo ficou de pedra comigo. Agora ele quer cenoura.',
  'tirando-agua': 'O balde ainda está cheio! Obrigada.', 'colher-na-boca': 'A sopa esfriou, mas eu como assim mesmo.',
  brindando: 'Um brinde aos heróis!', 'cochilando-na-sopa': 'Hmm? Ah! Estou com sopa no nariz.', 'cortando-o-assado': 'Alguém quer um pedaço? Está um pouco duro.',
  'servindo-vinho': 'Derramei tudo quando virei pedra. Que vergonha.', 'lambendo-o-prato': 'Não contem para ninguém o que eu estava fazendo.',
};
const CORES_MORADOR = ['#4A8A5A', '#4A6FA5', '#A55D45', '#8C6F9A', '#C98A4A', '#6A8A9A'];
const NOME_CHAVE = { sombrio: 'Marca da Sombra', estrela: 'Estrela do Magnífico', cristal: 'Cristal do Gelo', geleia: 'Geleia Real', farol: 'Chave do Farol', espelho1: 'Espelho Verde', espelho2: 'Espelho Azul', espelho3: 'Espelho Dourado', espelho4: 'Espelho Branco', coroa: 'Chave das Catacumbas', 'fita-rosa': 'Fita Rosa', 'fita-dourada': 'Fita Dourada', 'fita-azul': 'Fita Azul', dourada: 'Chave da Porta Dourada', real: 'Chave Real', despensa: 'Chave da Despensa', onix: 'Chave de Ônix', selo1: 'Página do Saber', selo2: 'Página da Memória', selo3: 'Página Proibida' };
/**
 * A ficha de um Guardião: os das tabelas e as Sombras das Catacumbas ('sombrio-<andar>') e do Desafio da Semana ('desafio-<semana>'),
 * feitas de um chefe do Ato 2. A mesma conta de Campanhas::guardiao (o servidor usa a vida e o ouro dela).
 */
export function defGuardiao(T, nome) {
  if (T.guardioes[nome]) return T.guardioes[nome];
  const m = /^(sombrio|desafio)-(\d{1,6})$/.exec(nome || '');
  if (!m) return null;
  const s = T.sombrio, n = +m[2], desafio = m[1] === 'desafio';
  const vez = desafio ? s.desafio.vez : Math.max(1, Math.floor(n / s.cada));
  const roteiro = s.bases[(desafio ? n : vez - 1) % s.bases.length], b = T.guardioes[roteiro], k = (p) => p[0] + p[1] * vez;
  const de = (b.artigo ?? 'o') === 'a' ? 'da' : (b.artigo ?? 'o') === '' ? 'de' : 'do';
  const { final, fimAto2, fragmento, chave, ...resto } = b;
  // o PHP arredonda meio para cima (round): Math.round faz o mesmo nos positivos
  return { ...resto, nome: `Sombra ${de} ${b.nome}`, artigo: 'a', roteiro, sombrio: true, desafio, nivel: desafio ? s.desafio.nivel : 15 + n + s.nivel,
    vida: Math.round(b.vida * k(s.vida)), dano: Math.round(b.dano * k(s.dano) * 10) / 10, xp: Math.round(b.xp * k(s.xp)), ouro: Math.round(b.ouro * k(s.ouro)), chave: 'sombrio' };
}
const nomeChave = (id) => NOME_CHAVE[id] || 'Chave de ' + id[0].toUpperCase() + id.slice(1);
/** A chave com o artigo certo: "o Espelho Verde", "o Cristal do Gelo", "a Chave do Farol". */
const masculina = (id) => id === 'cristal' || id.startsWith('espelho');
const aChave = (id) => `${masculina(id) ? 'o' : 'a'} ${nomeChave(id)}`;
const daChave = (id) => `${masculina(id) ? 'do' : 'da'} ${nomeChave(id)}`;
/** Número fixo a partir de um texto: o baú dá sempre o mesmo ouro, sem sorteio. */
const hash = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) / 4294967296; };

export function criarJogo({ mundo, ala, tabelas, heroi: dados, efeitos, olho, estado, assistindo = null }) { // assistindo: o id do herói que a Gestão segue
  const T = tabelas, TH = T.heroi, classe = T.classes[dados.classe], f = dados.ficha;
  f.mochila ||= []; f.arma ??= null; f.armadura ??= null; // fichas de antes do marco 7
  f.pets ||= []; f.pet ??= null; // e de antes do marco 14
  f.reliquias ||= []; f.reliquia ??= null;
  for (const k of ['petVitorias', 'missoes', 'contas']) if (!f[k] || Array.isArray(f[k])) f[k] = {}; // marcos 18 e 21 (o PHP devolve [] quando vazio)
  f.lidos ||= []; f.achados ||= []; // marco 21: pergaminhos lidos e brinquedos achados
  f.mercenarios = (f.mercenarios || []).slice(0, T.mercenarios.max); // marco 22; se o máximo caiu, fica o primeiro // e do 17 (as peças novas ficam undefined até equipar)
  const { toast, numero, ferido, salvar, sincronizar, som } = efeitos;
  const G = estado.grupo; // do grupo: abertas, acesos, guardioes, baus, quebrados
  G.quebrados ||= [];
  let ouro = estado.ouro;  // o ouro deste herói, guardado na campanha: todo ouro encontrado vai inteiro para cada herói
  const eventos = [], danos = []; // ainda não enviados ao servidor
  const amigos = new Map();        // id → amigo na mesma ala (cooperativo)
  let pedirAjuda = false, ajudaEm = 0, alvoAjuda = null;
  const ajudasVistas = new Set();
  /** Ouro encontrado: o servidor dá a mesma quantia a todos os heróis da campanha. */
  const ganharOuro = (n) => { if (n > 0) { eventos.push({ ouro: n }); sincronizar(); } };
  /** O ouro na tela: o do servidor mais o que ainda não foi enviado. */
  const ouroAgora = () => ouro + eventos.reduce((t, e) => t + (e.ouro || 0) + (e.receber || 0) - (e.gastar || 0) - (e.presente ? e.valor || 0 : 0), 0);
  const doGrupo = (lista, valor, ev) => { if (!G[lista].includes(valor)) { G[lista].push(valor); eventos.push(ev); sincronizar(); } };
  const nivelAla = parseInt(String(ala.info.nivel || '1'), 10) || 1;
  // Arena dos Desafios: os monstros vêm do servidor, onda a onda (arenaAgora é o último resumo que chegou)
  const naArena = ala.numero === ARENA;
  let arenaAgora = estado.arena, arenaRodada = estado.arena?.rodada ?? 0, ondaVista = 0, caidoT = 0, sairT = 0;
  const chaveAla = (o) => `${ala.numero}:${Math.floor(o.x)},${Math.floor(o.y)}`;
  const casaDe = (x, z) => [Math.floor(x), Math.floor(z)];

  // ---------- herói ----------
  const at = () => f.atributos;
  const vidaMax = () => TH.vida[0] + TH.vida[1] * at().vig + TH.vida[2] * f.nivel + eq().vida;
  const eq = () => I.bonusEquipado(T, f); // o que a arma e a armadura somam
  const manaMax = () => TH.mana[0] + TH.mana[1] * at().int + TH.mana[2] * f.nivel + eq().mana;
  const [cx, cy] = String(ala.info.chegada).split(',').map(Number);
  const olharAla = { norte: 0, leste: Math.PI / 2, sul: Math.PI, oeste: -Math.PI / 2 }[ala.info.olhar] ?? 0;
  // a Vila já mudou de planta: quem ficou salvo onde agora há parede volta para a chegada
  const p0 = f.ala === ala.numero && f.pos && !(ala.numero === 0 && !mundo.podeEstar(f.pos.x, f.pos.z, mundo.alturaEm(f.pos.x, f.pos.z))) ? f.pos : { x: cx + 0.5, z: cy + 0.5, a: olharAla };
  const h = {
    x: p0.x, z: p0.z, angulo: p0.a ?? olharAla, olhar: 0, y: 0, vy: 0, noAr: false, passo: 0, andando: false,
    vida: f.vida > 0 ? f.vida : f.vida === 0 ? Math.ceil(vidaMax() / 2) : vidaMax(), mana: f.mana ?? manaMax(), // 0: fechou o jogo caído
    recAtaque: 0, recEsq: 0, esquiva: null, escudo: false, provoca: 0, furia: 0, bloqueio: 0, muralha: 0, segunda: 0, invisivel: 0, escudoArcano: 0, escudoArcanoT: 0, golpe: -1, combo: 0, comboT: 0, parada: 0, pendente: null, morto: 0, tremor: 0, golpes: 0,
  };
  h.y = mundo.alturaEm(h.x, h.z);
  f.ala = ala.numero;

  const ganharXp = (xp) => {
    f.xp += xp;
    let subiu = false;
    while (f.nivel < TH.nivelAgora && f.xp >= TH.xpPorNivel * f.nivel ** 2) {
      f.xp -= TH.xpPorNivel * f.nivel ** 2;
      f.nivel++; f.pontos += TH.pontosPorNivel; subiu = true;
    }
    if (subiu) {
      som('nivel'); h.vida = vidaMax(); h.mana = manaMax();
      const nova = classe.habilidades.findIndex((hb) => hb.nivel === f.nivel);
      const melhor = TH.melhora && classe.habilidades.find((hb) => hb.nivel + TH.melhora.niveis === f.nivel);
      toast(`Subiu para o nível ${f.nivel}!${nova >= 0 ? ` Nova habilidade: ${classe.habilidades[nova].nome} (tecla ${nova + 1}).` : ''}${melhor ? ` ${melhor.nome} melhorou: ${melhor.nome}+!` : ''} Aperte I para usar os pontos.`, 5);
      salvar(true);
    }
  };
  /** Dano com a diferença de nível: +10% por nível a favor de quem é mais forte. */
  const comNivel = (dano, nivelDe, nivelContra) => dano * Math.max(0.3, 1 + TH.difNivel * (nivelDe - nivelContra));

  // ---------- monstros ----------
  const monstros = [];
  /** O monstro que leva uma chave caiu: a chave é do grupo, então vai para quem está na ala, tenha acertado ou não. */
  const pegarChave = (m) => {
    if (!m.leva || f.chaves.includes(m.leva)) return;
    f.chaves.push(m.leva);
    toast(`${m.def.artigo === 'a' ? 'A' : 'O'} ${m.nome} deixou cair ${aChave(m.leva)}!`, 3); som('chave');
    salvar(true);
  };
  /**
   * O corpo do monstro (m.sprite): o modelo 3D (monstros3d.js) ou, no modo simples e nos que ainda não têm 3D, o desenho 2D.
   * Os dois têm o tamanho do desenho 2D (o acerto é o mesmo) e a mesma interface: tingir, piscar, trocar, opacidade e mexer.
   */
  const criarCorpo = (desenho, x, z, cor) => {
    const s = mundo.criarSprite(desenho, x, z, cor), g = !modo.simples && criarMonstro3d(desenho, cor);
    if (g) { g.scale.setScalar(s.scale.y); g.position.copy(s.position); s.removeFromParent(); mundo.cena.add(g); return g; }
    let d = desenho, branco = false;
    s.tingir = (r, gg, b) => s.material.color.setRGB(r, gg, b);
    s.piscar = (sim) => { branco = sim; s.material.map = mundo.spriteTex(d, sim, cor); };
    s.trocar = (n) => { d = n; s.piscar(branco); };
    s.opacidade = (v) => { s.material.transparent = true; s.material.opacity = v; };
    s.mexer = () => {};
    return s;
  };
  const criarMonstro = (tipo, def, nivel, x, z, extra = {}) => {
    const desenho = extra.desenho || tipo;
    const m = {
      tipo, def, nivel, x, z, desenho, nome: extra.nome || def.nome,
      vidaMax: extra.vida ?? Math.round(porNivel(def.vida, nivel)), dano: extra.dano ?? porNivel(def.dano, nivel),
      estado: 'dorme', t: 0, rec: 0, grupo: extra.grupo || null, tamanho: extra.tamanho || 1,
      cor: extra.cor || null, sprite: criarCorpo(desenho, x, z, extra.cor), pisca: 0, alvo: null, chefe: extra.chefe || null, coroa: !!extra.coroa, acertou: false,
    };
    m.vida = m.vidaMax;
    m.escala = m.sprite.scale.clone().multiplyScalar(m.tamanho);
    m.sprite.scale.copy(m.escala);
    monstros.push(m);
    return m;
  };
  /** O modo simples ligou ou desligou: troca o corpo de todos os monstros. */
  const refazerCorpos = () => {
    mundo.refazerObjetos(); // moradores, baús e cenário
    mostrarSaco();
    for (const v of quebraveis) if (v.resto) { const visto = v.resto.visible; v.resto.removeFromParent(); v.resto = mundo.criarObjeto(T.quebraveis[v.o.nome].resto, v.x, v.z); v.resto.visible = visto; }
    for (const e of espinhos) { e.y = e.v.sprite.position.y; e.alto = e.v.sprite.scale.y; }
    for (const m of monstros) {
      const visto = m.sprite.visible;
      m.sprite.removeFromParent();
      m.sprite = criarCorpo(m.desenho, m.x, m.z, m.cor); m.sprite.visible = visto;
      m.escala = m.sprite.scale.clone().multiplyScalar(m.tamanho);
      posicionar(m);
    }
    trocarPet(); // os pets também
    for (const a of amigos.values()) if (a.pet) { a.pet.corpo.removeFromParent(); a.pet = novoPet(a.pet.id, a.x, a.z, a.pet.adulto); }
    casa?.atualizar(); // e os troféus da casa do grupo
  };
  // grupo grande (estado.herois, decidido pelo servidor ao entrar na ala): mais vida e mais dano, a mesma conta de Mundo.php
  const grupo = Math.max(1, Math.min(T.grupo.max, estado.herois || 1));
  const maisVida = 1 + T.grupo.vida * (grupo - 1), maisDano = 1 + T.grupo.dano * (grupo - 1);
  // o servidor só manda os monstros fora do normal; os outros estão cheios na casa de origem
  const doServidor = new Map(estado.monstros.map((s) => [s.id, s]));
  for (const o of ala.objetos) {
    if (o.tipo !== 'monstro' || !T.monstros[o.nome]) continue;
    const nv = parseInt(o.props.nivel, 10) || nivelAla, dm = T.monstros[o.nome], el = o.props.elite ? T.elite : null; // elite: marcado pelo servidor (Ala::comElites)
    const m = criarMonstro(o.nome, dm, nv, o.x + 0.5, o.y + 0.5, { vida: Math.round(Math.round(Math.round(porNivel(dm.vida, nv)) * (el?.vida ?? 1)) * maisVida), dano: porNivel(dm.dano, nv) * maisDano * (el?.dano ?? 1), tamanho: el?.tamanho, grupo: o.props.grupo, cor: o.props.cor, desenho: T.monstros[o.nome].disfarce ? 'armadura' : undefined, nome: o.props.nome || (o.props.leva ? `${T.monstros[o.nome].nome} Ladrão` : undefined) });
    m.leva = o.props.leva || null;
    if (el) { m.elite = true; m.nome += ' Elite'; }
    m.id = `${o.x},${o.y}`; m.origem = [m.x, m.z];
    const s = doServidor.get(m.id);
    if (s) { m.x = s.x; m.z = s.z; m.vida = s.vida; m.sprite.visible = s.vida > 0; }
    if (s && s.vida <= 0 && m.leva && !f.chaves.includes(m.leva)) f.chaves.push(m.leva); // caiu antes de eu chegar: a chave já é minha (salva no próximo salvar)
    m.enviado = { x: m.x, z: m.z, vida: m.vida };
  }

  // mapa de distâncias (em casas) até o herói: os monstros descem por ele e contornam paredes e cercas
  const L = mundo.largura, A = mundo.altura, dist = new Int16Array(L * A);
  let casaHeroi = '';
  const recalcular = () => {
    const [hx, hz] = casaDe(h.x, h.z);
    if (casaHeroi === `${hx},${hz}`) return;
    casaHeroi = `${hx},${hz}`;
    dist.fill(-1);
    if (hx < 0 || hz < 0 || hx >= L || hz >= A) return;
    const fila = [hx + hz * L];
    dist[fila[0]] = 0;
    for (let i = 0; i < fila.length; i++) {
      const c = fila[i], x = c % L, y = (c - x) / L, d = dist[c];
      if (!naArena && d >= T.monstroDesiste + 4) continue;
      for (const [dx, dy] of VIZ8) {
        const nx = x + dx, ny = y + dy, n = nx + ny * L;
        if (nx < 0 || ny < 0 || nx >= L || ny >= A || dist[n] >= 0 || !mundo.andavelMonstro(nx, ny)) continue;
        if (dx && dy && (!mundo.andavelMonstro(x + dx, y) || !mundo.andavelMonstro(x, y + dy))) continue; // sem cortar quina
        dist[n] = d + 1; fila.push(n);
      }
    }
  };
  const distEm = (x, z) => { const [cx2, cz] = casaDe(x, z); return cx2 < 0 || cz < 0 || cx2 >= L || cz >= A ? -1 : dist[cx2 + cz * L]; };
  /** Para onde o monstro anda: direto ao herói se perto, senão para a casa vizinha mais perto dele. */
  const rumo = (m) => {
    const d = Math.hypot(h.x - m.x, h.z - m.z);
    if (d < 1.6) return [(h.x - m.x) / d, (h.z - m.z) / d];
    const [mx, mz] = casaDe(m.x, m.z);
    let melhor = distEm(m.x, m.z), alvo = null;
    for (const [dx, dy] of VIZ8) {
      const v = distEm(mx + dx + 0.5, mz + dy + 0.5);
      if (v >= 0 && (melhor < 0 || v < melhor)) { melhor = v; alvo = [mx + dx + 0.5, mz + dy + 0.5]; }
    }
    if (!alvo) return null;
    const ax = alvo[0] - m.x, az = alvo[1] - m.z, n = Math.hypot(ax, az) || 1;
    return [ax / n, az / n];
  };
  const acordar = (m) => {
    if (m.estado !== 'dorme') return;
    for (const o of monstros) if (o === m || (m.grupo && o.grupo === m.grupo)) if (o.estado === 'dorme') {
      o.estado = 'vem';
      if (o.def.disfarce && o.desenho !== o.tipo) { o.desenho = o.tipo; o.sprite.trocar(o.tipo); som('aviso-armadura-viva', o); } // a armadura de enfeite acorda
    }
  };

  const ferirHeroi = (dano, de) => {
    if (h.morto || h.esquiva) return;
    let d = dano * (1 - TH.defesaPorVigor * at().vig) * (1 - eq().defesa);
    if (h.provoca > 0) d *= 1 - hab('provocar').protege;
    if (h.bloqueio > 0) { // Bloqueio Perfeito: nada passa, e metade volta em quem bateu
      if (de && de.vida > 0) ferirMonstro(de, dano * hab('bloqueio').devolve);
      toast('Bloqueio Perfeito!', 0.6); som('bloqueio'); return;
    }
    if (h.muralha > 0) d *= 1 - hab('muralha').protege;
    d *= 1 - (T.pets[f.pet]?.defesa || 0); // a Tartaruguinha segura parte
    if (h.escudoArcano > 0) { const a = Math.min(h.escudoArcano, d); h.escudoArcano -= a; d -= a; if (d <= 0.01) { som('bloqueio'); return; } }
    const bloqueou = h.escudo && de && Math.abs(angDif(Math.atan2(de.x - h.x, -(de.z - h.z)) - h.angulo)) < 1.2;
    if (bloqueou) { d *= 1 - classe.escudo; toast('Bloqueou!', 0.6); }
    som(bloqueou ? 'bloqueio' : 'dano');
    d = Math.max(1, Math.round(d));
    h.vida -= d; h.tremor = 0.18;
    ferido(d);
    if (h.vida <= 0 && h.segunda > 0) { h.vida = Math.ceil(vidaMax() * hab('segundaChance').volta); h.segunda = 0; toast('Segunda Chance! De pé de novo.', 2); som('nivel'); }
    if (h.vida <= 0) morrer();
  };

  /** Afasta o herói do monstro até a distância min (sem atravessar parede). */
  const empurrar = (m, min) => {
    let dx = h.x - m.x, dz = h.z - m.z, d = Math.hypot(dx, dz);
    if (d >= min) return;
    if (d < 0.01) { dx = -Math.sin(h.angulo); dz = Math.cos(h.angulo); d = 1; } // bem em cima: para trás
    const k = (min - Math.min(d, min)) / d, chao = mundo.alturaEm(h.x, h.z);
    if (mundo.podeEstar(h.x + dx * k, h.z, chao, h.y)) h.x += dx * k;
    if (mundo.podeEstar(h.x, h.z + dz * k, chao, h.y)) h.z += dz * k;
  };

  // ---------- o Guardião ----------
  const guardiaoObj = ala.objetos.find((o) => o.tipo === 'guardiao');
  const gDef = guardiaoObj && defGuardiao(T, guardiaoObj.nome);
  let chefe = null; // { fase, m (o rei, na fase 1), sombra, estado, t, de, para }
  const arena = guardiaoObj?.props.arena;
  if (gDef && guardiaoObj.nome === 'rei-gosmas' && !G.guardioes.includes(guardiaoObj.nome)) {
    const m = criarMonstro(guardiaoObj.nome, { ...T.monstros.gosma, nome: gDef.nome }, gDef.nivel, guardiaoObj.x + 0.5, guardiaoObj.y + 0.5,
      { vida: gDef.vida, dano: gDef.dano, tamanho: 1.6, desenho: guardiaoObj.nome, chefe: 'rei', coroa: true });
    const sombra = new THREE.Mesh(new THREE.CircleGeometry(gDef.ondaRaio, 20), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0, depthWrite: false }));
    sombra.rotation.x = -Math.PI / 2;
    mundo.cena.add(sombra);
    chefe = { fase: 1, m, sombra, estado: 'espera', t: 1 };
  }
  const passoChefe = (dt) => {
    const c = chefe, m = c.m, g = gDef;
    if (c.fase !== 1 || m.vida <= 0) return;
    const naArena = mundo.salaDe(...casaDe(h.x, h.z))?.letra === arena;
    if (m.estado === 'dorme') { if (naArena) { m.estado = 'luta'; toast(`${g.nome}!`, 2); } return; }
    c.t -= dt;
    if (c.estado === 'espera' && c.t <= 0) {
      // escolhe onde cair: em cima do herói. A sombra cresce no chão durante o aviso.
      c.estado = 'pulo'; c.t = g.avisoPulo; c.de = [m.x, m.z]; c.para = [h.x, h.z];
      som('rei-pula', m);
      c.sombra.position.set(h.x, mundo.alturaEm(h.x, h.z) + 0.03, h.z);
    } else if (c.estado === 'pulo') {
      const k = 1 - Math.max(0, c.t) / g.avisoPulo;
      c.sombra.material.opacity = 0.15 + 0.4 * k; c.sombra.scale.setScalar(0.4 + 0.6 * k);
      m.x = c.de[0] + (c.para[0] - c.de[0]) * k; m.z = c.de[1] + (c.para[1] - c.de[1]) * k;
      m.voo = Math.sin(k * Math.PI) * 2.2;
      if (c.t <= 0) {
        m.voo = 0; c.sombra.material.opacity = 0;
        som('rei-cai', m);
        h.tremor = 0.3;
        if (Math.hypot(h.x - m.x, h.z - m.z) < g.ondaRaio && !h.noAr) ferirHeroi(comNivel(g.dano, gDef.nivel, f.nivel), m);
        empurrar(m, g.ondaRaio); // a onda joga o herói para fora de baixo do rei
        c.estado = 'cansado'; c.t = g.descanso;
      }
    } else if (c.estado === 'cansado' && c.t <= 0) { c.estado = 'espera'; c.t = 0.5; }
  };
  /**
   * O Cozinheiro de Pedra (ala 2). Anda e bate como um golem (a IA normal dos monstros); por cima disto:
   * fase 1, pães de pedra em arco (a sombra mostra onde caem) e, a cada tantos pães, o caldeirão solta gosmas;
   * fase 2 (metade da vida), investida com as panelas: avisa, corre reto, e fica tonto se errar.
   * Perto de um forno aceso fica vermelho e lento (a fraqueza).
   */
  const fornos = ala.objetos.filter((o) => o.tipo === 'decor' && o.nome === 'forno').map((o) => [o.x + 0.5, o.y + 0.5]);
  const caldeirao = ala.objetos.find((o) => o.tipo === 'decor' && o.nome === 'caldeirao' && mundo.salaDe(o.x, o.y)?.letra === arena);
  if (gDef && guardiaoObj.nome === 'cozinheiro-pedra' && !G.guardioes.includes(guardiaoObj.nome)) {
    const g = gDef;
    const m = criarMonstro(guardiaoObj.nome, { ...T.monstros.golem, nome: g.nome, velocidade: g.velocidade }, g.nivel, guardiaoObj.x + 0.5, guardiaoObj.y + 0.5,
      { vida: g.vida, dano: g.dano, tamanho: 1.5, desenho: guardiaoObj.nome, chefe: 'cozinheiro', coroa: true });
    const paes = [];
    const c = { fase: 1, m, t: g.pao.intervalo, jogados: 0, estado: 'anda', rotulo: () => (c.fase === 2 ? 'com as panelas' : '') };
    const jogarPao = () => {
      const para = [h.x + (Math.random() - 0.5) * 0.8, h.z + (Math.random() - 0.5) * 0.8];
      const sombra = new THREE.Mesh(new THREE.CircleGeometry(g.pao.raio, 16), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0, depthWrite: false }));
      sombra.rotation.x = -Math.PI / 2;
      sombra.position.set(para[0], mundo.alturaEm(...para) + 0.03, para[1]);
      mundo.cena.add(sombra);
      paes.push({ s: mundo.criarObjeto('pao', m.x, m.z), sombra, de: [m.x, m.z], para, t: 0 });
      som('pao', m);
    };
    const soltarGosmas = () => {
      if (!caldeirao || monstros.filter((o) => o.doCaldeirao && o.vida > 0).length >= 6) return;
      for (let i = 0; i < g.caldeirao.gosmas; i++) {
        const a = Math.random() * Math.PI * 2, x = caldeirao.x + 0.5 + Math.cos(a) * 1.1, z = caldeirao.y + 0.5 + Math.sin(a) * 1.1;
        if (!mundo.andavelMonstro(...casaDe(x, z))) continue;
        const gosma = criarMonstro('gosma', T.monstros.gosma, g.nivel - 2, x, z, { vida: g.caldeirao.vida, dano: g.caldeirao.dano, tamanho: 0.6 });
        gosma.doCaldeirao = true; gosma.estado = 'vem';
      }
      toast('O caldeirão borbulhou: gosmas!', 1.2); som('dividir', caldeirao && { x: caldeirao.x, z: caldeirao.y });
    };
    c.passo = (dt) => {
      for (const p of [...paes]) { // pães no ar: sobem e caem onde a sombra está
        p.t += dt;
        const k = Math.min(1, p.t / g.pao.voo);
        p.s.position.set(p.de[0] + (p.para[0] - p.de[0]) * k, mundo.alturaEm(...p.para) + 0.25 + (1 - k) * 1.3 + Math.sin(k * Math.PI) * 2.2, p.de[1] + (p.para[1] - p.de[1]) * k);
        p.sombra.material.opacity = 0.15 + 0.35 * k;
        if (k < 1) continue;
        paes.splice(paes.indexOf(p), 1); p.s.removeFromParent(); p.sombra.removeFromParent();
        fumaca(p.para[0], p.para[1], mundo.alturaEm(...p.para) + 0.2); som('quebrar', { x: p.para[0], z: p.para[1] });
        if (m.vida > 0 && Math.hypot(h.x - p.para[0], h.z - p.para[1]) < g.pao.raio && !h.noAr) ferirHeroi(comNivel(g.pao.dano, g.nivel, f.nivel), m);
      }
      if (m.vida <= 0) return;
      const naArena = mundo.salaDe(...casaDe(h.x, h.z))?.letra === arena;
      if (m.estado === 'dorme') { if (naArena) { acordar(m); toast(`${g.nome}! Perto dos fornos ele fica lento.`, 3); } return; }
      if (fornos.some(([x, z]) => Math.hypot(m.x - x, m.z - z) < g.forno.raio)) {
        if (!(m.quente > 0)) { toast('O forno esquentou o Cozinheiro: vermelho e lento!', 1.5); som('forno', m); }
        m.quente = g.forno.dura; m.lento = g.forno.dura;
      }
      if (m.quente > 0) m.quente -= dt;
      if (c.fase === 1 && m.vida <= m.vidaMax / 2) { c.fase = 2; c.estado = 'anda'; c.t = g.investida.intervalo; toast('O Cozinheiro pegou as panelas!', 2); som('panelas', m); }
      c.t -= dt * (m.quente > 0 ? g.forno.lento : 1);
      if (c.fase === 1) {
        if (c.t <= 0 && naArena) { c.t = g.pao.intervalo; jogarPao(); if (++c.jogados % g.caldeirao.cada === 0) soltarGosmas(); }
        return;
      }
      if (c.estado === 'anda' && c.t <= 0 && naArena && !(m.tonto > 0)) {
        const d = Math.hypot(h.x - m.x, h.z - m.z) || 1;
        c.estado = 'aviso'; c.t = g.investida.aviso; c.dir = [(h.x - m.x) / d, (h.z - m.z) / d];
        m.investindo = true; m.estado = 'aviso'; som('panelas', m);
      } else if (c.estado === 'aviso' && c.t <= 0) { c.estado = 'investe'; c.t = g.investida.dura; c.acertou = false; }
      else if (c.estado === 'investe') {
        const k = g.investida.velocidade * dt * (m.quente > 0 ? g.forno.lento : 1), nx = m.x + c.dir[0] * k, nz = m.z + c.dir[1] * k;
        const bateu = !mundo.andavelMonstro(...casaDe(nx, nz));
        if (!bateu) { m.x = nx; m.z = nz; }
        if (!c.acertou && Math.hypot(h.x - m.x, h.z - m.z) < 1.2) { c.acertou = true; ferirHeroi(comNivel(g.investida.dano, g.nivel, f.nivel), m); empurrar(m, 1.8); }
        if (bateu || c.t <= 0) {
          m.investindo = false; m.estado = 'vem'; c.estado = 'anda'; c.t = g.investida.intervalo;
          if (!c.acertou) { m.tonto = g.investida.tonto; toast('Errou a investida e ficou tonto!', 1.5); }
          som('rei-cai', m); h.tremor = 0.2;
        }
      }
    };
    chefe = c;
  }
  /**
   * O Grimório Vivo (ala 3). Ele mesmo anda (voando); a IA normal não mexe nele (m.voando).
   * Fase 1: círculo em volta do atril, letras em fila mirando onde o herói estava, e páginas que viram livros.
   * Fase 2 (60%): pousa no atril e lê; os anéis de runas acendem alternados (o aceso queima). Leva mais dano (aberto).
   * Fase 3 (25%): mais rápido, e a capa fecha com uma onda de choque (a sombra cresce; pular escapa).
   */
  if (gDef && guardiaoObj.nome === 'grimorio' && !G.guardioes.includes(guardiaoObj.nome)) {
    const g = gDef;
    const atril = ala.objetos.find((o) => o.tipo === 'decor' && o.nome === 'atril' && mundo.salaDe(o.x, o.y)?.letra === arena);
    const [ax, az] = atril ? [atril.x + 0.5, atril.y + 0.5] : [guardiaoObj.x + 0.5, guardiaoObj.y + 0.5];
    const m = criarMonstro(guardiaoObj.nome, { ...T.monstros.livro, nome: g.nome, comportamento: 'chefe', raio: 0.45 }, g.nivel, guardiaoObj.x + 0.5, guardiaoObj.y + 0.5,
      { vida: g.vida, dano: g.dano, tamanho: 1.3, desenho: guardiaoObj.nome, chefe: 'grimorio', coroa: true });
    m.voando = true;
    const alt = mundo.alturaEm(ax, az);
    const plano = (geo, cor) => { const x = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })); x.rotation.x = -Math.PI / 2; x.position.set(ax, alt + 0.04, az); mundo.cena.add(x); return x; };
    const L = g.runas.largura;
    const aneis = [0, 1, 2].map((i) => plano(new THREE.RingGeometry(i ? i * L : 0.01, (i + 1) * L, 40), 0x9a6bff));
    const choque = plano(new THREE.CircleGeometry(g.choque.raio, 32), 0x000000);
    const letras = [];
    const c = { fase: 1, m, ang: 0, t: g.letras.cada, fila: 0, voleios: 0, runa: { lado: 0, estado: 'espera', t: 1 }, ch: g.choque.cada, rotulo: () => (c.fase === 2 ? 'lendo o feitiço' : c.fase === 3 ? 'furioso' : '') };
    const atirarLetra = () => {
      const d = Math.hypot(h.x - m.x, h.z - m.z) || 1;
      const s = mundo.criarSprite('letra', m.x, m.z);
      letras.push({ s, x: m.x, z: m.z, y: m.sprite.position.y, dx: (h.x - m.x) / d, dz: (h.z - m.z) / d, resta: g.letras.alcance });
      som('letra', m);
    };
    const arrancarPaginas = () => {
      if (monstros.filter((o) => o.doChefe && o.vida > 0).length >= 6) return;
      for (let i = 0; i < g.paginas.livros; i++) {
        const a = Math.random() * Math.PI * 2, x = m.x + Math.cos(a) * 0.8, z = m.z + Math.sin(a) * 0.8;
        if (!mundo.andavelMonstro(...casaDe(x, z))) continue;
        const l = criarMonstro('livro', T.monstros.livro, g.nivel - 3, x, z, { vida: g.paginas.vida, dano: g.paginas.dano, tamanho: 0.7 });
        l.doChefe = true; l.estado = 'vem';
      }
      toast('Páginas arrancadas viraram livros!', 1.2); som('pagina', m);
    };
    const apagar = () => { for (const a of aneis) a.material.opacity = 0; choque.material.opacity = 0; };
    c.passo = (dt) => {
      for (const l of [...letras]) { // letras em voo reto: desvie de lado
        const k = g.letras.velocidade * dt;
        l.x += l.dx * k; l.z += l.dz * k; l.resta -= k;
        l.s.position.set(l.x, l.y, l.z);
        const acertou = m.vida > 0 && Math.hypot(h.x - l.x, h.z - l.z) < 0.45 && !h.noAr;
        if (acertou) ferirHeroi(comNivel(g.letras.dano, g.nivel, f.nivel), m);
        if (acertou || l.resta <= 0 || mundo.parede(l.x, l.z)) { l.s.removeFromParent(); letras.splice(letras.indexOf(l), 1); }
      }
      if (m.vida <= 0) { apagar(); return; }
      const naArena = mundo.salaDe(...casaDe(h.x, h.z))?.letra === arena;
      if (m.estado === 'dorme') { if (naArena) { m.estado = 'vem'; toast(`${g.nome}! Fogo o machuca em dobro.`, 3); som('pagina', m); } return; }
      const frac = m.vida / m.vidaMax;
      if (c.fase === 1 && frac <= g.fase2) { c.fase = 2; toast('O Grimório pousou no atril e lê um feitiço! Fique nas runas apagadas.', 3); som('runas', m); }
      if (c.fase === 2 && frac <= g.fase3) { c.fase = 3; apagar(); toast('O Grimório fechou a capa, furioso!', 2.5); som('rei-cai', m); }
      if (c.fase === 2) { // parado no atril, aberto
        m.x += (ax - m.x) * Math.min(1, dt * 3); m.z += (az - m.z) * Math.min(1, dt * 3); m.voo = 0.2;
        const r = c.runa;
        r.t -= dt;
        if (r.estado === 'espera' && r.t <= 0) { r.estado = 'aviso'; r.t = g.runas.aviso; r.lado = 1 - r.lado; som('runas', m); }
        else if (r.estado === 'aviso' && r.t <= 0) {
          r.estado = 'queima'; r.t = g.runas.queima;
          const anel = Math.floor(Math.hypot(h.x - ax, h.z - az) / L);
          if (anel < 3 && anel % 2 === r.lado && !h.noAr) ferirHeroi(comNivel(g.runas.dano, g.nivel, f.nivel), m);
        } else if (r.estado === 'queima' && r.t <= 0) { r.estado = 'espera'; r.t = 0.5; }
        aneis.forEach((a, i) => { a.material.opacity = i % 2 !== r.lado ? 0.06 : r.estado === 'aviso' ? 0.2 + 0.15 * Math.sin(performance.now() / 60) : r.estado === 'queima' ? 0.75 : 0.06; });
        return;
      }
      // fases 1 e 3: voa em círculo em volta do atril
      const rapido = c.fase === 3 ? g.rapido : 1;
      c.ang += g.giro * rapido * dt;
      const nx = ax + Math.cos(c.ang) * g.raioVoo, nz = az + Math.sin(c.ang) * g.raioVoo;
      m.x += (nx - m.x) * Math.min(1, dt * 2); m.z += (nz - m.z) * Math.min(1, dt * 2);
      m.voo = 0.45 + Math.sin(performance.now() / 400) * 0.1;
      c.t -= dt * rapido;
      if (c.fila > 0) { c.filaT -= dt; if (c.filaT <= 0) { atirarLetra(); c.fila--; c.filaT = g.letras.entre; } }
      else if (c.t <= 0 && naArena) {
        c.t = g.letras.cada; c.fila = g.letras.n; c.filaT = 0;
        if (++c.voleios % g.paginas.cada === 0) arrancarPaginas();
      }
      if (c.fase === 3) {
        c.ch -= dt;
        if (c.ch <= g.choque.aviso && c.ch > 0) { // a sombra da onda cresce em volta dele
          const k = 1 - c.ch / g.choque.aviso;
          choque.position.set(m.x, mundo.alturaEm(m.x, m.z) + 0.05, m.z); choque.material.opacity = 0.15 + 0.4 * k; choque.scale.setScalar(0.3 + 0.7 * k);
        } else if (c.ch <= 0) {
          c.ch = g.choque.cada; choque.material.opacity = 0; som('rei-cai', m); h.tremor = 0.3;
          if (Math.hypot(h.x - m.x, h.z - m.z) < g.choque.raio && !h.noAr) { ferirHeroi(comNivel(g.choque.dano, g.nivel, f.nivel), m); empurrar(m, g.choque.raio); }
        }
      }
    };
    chefe = c;
  }
  /**
   * A Rainha Aranha (ala 4). Fase 1: anda pela borda da toca (m.voando: a IA normal não mexe nela), para, incha e
   * cospe teia (prende o herói). Fase 2 (metade): desce, chama aranhas e caça como um monstro comum.
   * Fraqueza: perto de uma tocha acesa (tochas da toca, acesas com Usar) fica tonta.
   */
  const tochas = ala.objetos.filter((o) => o.tipo === 'decor' && o.nome === 'tochao').map((o) => ({ x: o.x + 0.5, z: o.y + 0.5, acesa: false }));
  if (gDef && guardiaoObj.nome === 'rainha-aranha' && !G.guardioes.includes(guardiaoObj.nome)) {
    const g = gDef;
    const sala = mundo.salaDe(guardiaoObj.x, guardiaoObj.y), [sx, sy, sw, sh] = [sala.x, sala.y, sala.l ?? sala.largura ?? 18, sala.a ?? sala.altura ?? 16];
    const borda = 0.9, x0 = sx + borda, x1 = sx + sw - borda, z0 = sy + borda, z1 = sy + sh - borda, volta = 2 * (x1 - x0 + z1 - z0);
    const naBorda = (s) => { s = ((s % volta) + volta) % volta; const a = x1 - x0, b = z1 - z0;
      return s < a ? [x0 + s, z0] : s < a + b ? [x1, z0 + s - a] : s < 2 * a + b ? [x1 - (s - a - b), z1] : [x0, z1 - (s - 2 * a - b)]; };
    const m = criarMonstro(guardiaoObj.nome, { ...T.monstros.aranha, nome: g.nome, velocidade: g.velocidade, alcance: 1.3, raio: 0.5 }, g.nivel, ...naBorda(0),
      { vida: g.vida, dano: g.dano, tamanho: 1.4, desenho: guardiaoObj.nome, chefe: 'rainha', coroa: true });
    m.voando = true; m.estado = 'dorme';
    const teias = [];
    const c = { fase: 1, m, s: 0, t: g.teia.cada, estado: 'anda', filhasT: 0, luzT: 0, rotulo: () => (c.fase === 2 ? 'no chão' : '') };
    const cuspir = () => {
      const d = Math.hypot(h.x - m.x, h.z - m.z) || 1;
      teias.push({ s: mundo.criarSprite('teia-bola', m.x, m.z), x: m.x, z: m.z, y: m.sprite.position.y - 0.2, dx: (h.x - m.x) / d, dz: (h.z - m.z) / d, resta: g.teia.alcance });
      som('teia', m);
    };
    const chamarFilhas = () => {
      if (monstros.filter((o) => o.doChefe && o.vida > 0).length >= 6) return;
      for (let i = 0; i < g.filhas.n; i++) {
        const a = Math.random() * Math.PI * 2, x = m.x + Math.cos(a) * 1.2, z = m.z + Math.sin(a) * 1.2;
        if (!mundo.andavelMonstro(...casaDe(x, z))) continue;
        const f2 = criarMonstro('aranha', T.monstros.aranha, g.nivel - 3, x, z, { vida: g.filhas.vida, dano: g.filhas.dano, tamanho: 0.7 });
        f2.doChefe = true; f2.estado = 'vem';
      }
      toast('Os ovos racharam: aranhas!', 1.5); som('pagina', m);
    };
    c.passo = (dt) => {
      for (const t of [...teias]) {
        const k = g.teia.velocidade * dt;
        t.x += t.dx * k; t.z += t.dz * k; t.resta -= k; t.s.position.set(t.x, t.y, t.z);
        const acertou = m.vida > 0 && Math.hypot(h.x - t.x, h.z - t.z) < 0.45 && !h.noAr;
        if (acertou) { ferirHeroi(comNivel(g.teia.dano, g.nivel, f.nivel), m); if (!h.morto) { h.preso = g.teia.prende; toast('Preso na teia!', 1); } }
        if (acertou || t.resta <= 0 || mundo.parede(t.x, t.z)) { t.s.removeFromParent(); teias.splice(teias.indexOf(t), 1); }
      }
      if (m.vida <= 0) return;
      const naArena = mundo.salaDe(...casaDe(h.x, h.z))?.letra === arena;
      if (m.estado === 'dorme') { if (naArena) { m.estado = 'vem'; toast(`${g.nome}! Acenda as tochas da toca (Usar): a luz a deixa tonta.`, 4); } return; }
      // fraqueza: a luz das tochas acesas
      c.luzT -= dt;
      if (c.luzT <= 0 && (tochas.some((t) => t.acesa && Math.hypot(t.x - m.x, t.z - m.z) < g.luz.raio) || (luzOrbe && Math.hypot(luzOrbe.x - m.x, luzOrbe.z - m.z) < luzOrbe.raio))) {
        m.tonto = g.luz.tonta; c.luzT = g.luz.espera; m.voo = 0; toast('A luz da tocha deixou a Rainha tonta!', 1.5); som('forno', m);
      }
      if (c.fase === 1 && m.vida <= m.vidaMax / 2) { c.fase = 2; m.voando = false; m.voo = 0; m.estado = 'vem'; c.filhasT = 0; toast('A Rainha desceu ao chão!', 2); }
      if (c.fase === 2) { c.filhasT -= dt; if (c.filhasT <= 0) { c.filhasT = g.filhas.cada; chamarFilhas(); } return; }
      if (m.tonto > 0) { m.tonto -= dt; return; } // tonta: para e fica ao alcance (desce da parede)
      m.voo = 0.5;
      c.t -= dt;
      if (c.estado === 'anda') {
        c.s += g.velocidade * dt * (Math.sin(performance.now() / 4000) > -0.3 ? 1 : -1); // às vezes volta
        [m.x, m.z] = naBorda(c.s);
        if (c.t <= 0 && naArena) { c.estado = 'aviso'; c.t = g.teia.aviso; m.estado = 'aviso'; m.sprite.scale.multiplyScalar(1.15); }
      } else if (c.t <= 0) { // incha e cospe
        m.sprite.scale.copy(m.escala); m.estado = 'vem'; cuspir(); c.estado = 'anda'; c.t = g.teia.cada;
      }
    };
    chefe = c;
  }
  /**
   * O Cavaleiro de Ônix (ala 5). Anda em passos de valsa só pelas casas escuras (',') do salão: três tempos parado,
   * no quarto avança (fase 1: duas casas em cruz; fase 2: uma na diagonal). Golpe em cruz com aviso nas casas;
   * investida em linha reta, e se bater num espelho fica tonto e de guarda aberta. Fase 2 joga a espada; fase 3 chama par.
   */
  if (gDef && guardiaoObj.nome === 'cavaleiro-onix' && !G.guardioes.includes(guardiaoObj.nome)) {
    const g = gDef;
    const m = criarMonstro(guardiaoObj.nome, { ...T.monstros['armadura-viva'], nome: g.nome, raio: 0.45 }, g.nivel, guardiaoObj.x + 0.5, guardiaoObj.y + 0.5,
      { vida: g.vida, dano: g.dano, tamanho: 1.35, desenho: guardiaoObj.nome, chefe: 'cavaleiro', coroa: true });
    m.voando = true; m.voo = 0; m.estado = 'dorme';
    const escura = (x, y) => mundo.casa(x, y) === ',' && mundo.salaDe(x, y)?.letra === arena;
    const brilhos = [], acender = (casas) => { for (const [x, y] of casas) brilhos.push(mundo.criarSprite('brilho-casa', x + 0.5, y + 0.5)); };
    const apagar = () => { for (const s of brilhos.splice(0)) s.removeFromParent(); };
    const c = {
      fase: 1, m, estado: 'valsa', t: g.tempo, tempo: 0, alvo: [m.x, m.z], inv: g.investida.cada, espadaT: g.espada.cada, parT: 0, espada: null,
      rotulo: () => ['', 'valsa', 'diagonal', 'com par'][c.fase],
    };
    const cruz = () => { const [x, y] = casaDe(m.x, m.z), r = g.cruz.alcance, l = [[x, y]];
      for (const [dx, dy] of VIZ_CRUZ) for (let k = 1; k <= r; k++) l.push([x + dx * k, y + dy * k]); return l; };
    const heroiEm = (casas) => { const [hx, hy] = casaDe(h.x, h.z); return casas.some(([x, y]) => x === hx && y === hy); };
    const passoValsa = () => { // a casa escura que mais aproxima do herói
      const [x, y] = casaDe(m.x, m.z), passos = c.fase === 1 ? [[2, 0], [-2, 0], [0, 2], [0, -2]] : [[1, 1], [1, -1], [-1, 1], [-1, -1]];
      const ok = passos.map(([dx, dy]) => [x + dx, y + dy]).filter(([nx, ny]) => escura(nx, ny) && (c.fase > 1 || escura((x + nx) / 2 | 0, (y + ny) / 2 | 0) || mundo.casa((x + nx) / 2 | 0, (y + ny) / 2 | 0) === '.'));
      ok.sort((a, b) => Math.hypot(a[0] + 0.5 - h.x, a[1] + 0.5 - h.z) - Math.hypot(b[0] + 0.5 - h.x, b[1] + 0.5 - h.z));
      if (ok[0]) c.alvo = [ok[0][0] + 0.5, ok[0][1] + 0.5];
    };
    c.passo = (dt) => {
      if (c.espada) { // a espada vai até o alcance e volta para a mão dele
        const e = c.espada, k = g.espada.velocidade * dt;
        if (!e.volta) { e.x += e.dx * k; e.z += e.dz * k; e.resta -= k; if (e.resta <= 0 || mundo.parede(e.x, e.z)) e.volta = true; }
        else { const d = Math.hypot(m.x - e.x, m.z - e.z) || 1; e.x += (m.x - e.x) / d * k; e.z += (m.z - e.z) / d * k; if (d < 0.5) { e.s.removeFromParent(); c.espada = null; } }
        if (c.espada) { e.s.position.set(e.x, m.sprite.position.y, e.z); e.rec -= dt;
          if (e.rec <= 0 && Math.hypot(h.x - e.x, h.z - e.z) < 0.55) { e.rec = 0.6; ferirHeroi(comNivel(g.espada.dano, g.nivel, f.nivel), m); } }
      }
      if (m.vida <= 0) { apagar(); return; }
      const naArena = mundo.salaDe(...casaDe(h.x, h.z))?.letra === arena;
      if (m.estado === 'dorme') { if (naArena) { m.estado = 'vem'; toast(`${g.nome}! Faça ele errar a investida contra um espelho.`, 4); som('aviso-armadura-viva', m); } return; }
      const pv = m.vida / m.vidaMax;
      if (c.fase === 1 && pv <= g.fase2) { c.fase = 2; c.parT = 2; toast('A música acelera: ele dança na diagonal e chama um par!', 2); }
      if (c.fase === 2 && pv <= g.fase3) { c.fase = 3; c.parT = 0; toast('A dança esquentou: mais pares!', 2); }
      if (c.fase >= 2 && (c.parT -= dt) <= 0) {
        c.parT = g.par.cada * (c.fase === 2 ? 1.6 : 1);
        for (let i = 0; i < g.par.n && monstros.filter((o) => o.doChefe && o.vida > 0).length < g.par.max; i++) {
          const a = Math.random() * Math.PI * 2, x = m.x + Math.cos(a) * 1.5, z = m.z + Math.sin(a) * 1.5;
          if (!mundo.andavelMonstro(...casaDe(x, z))) continue;
          const p = criarMonstro('armadura-viva', T.monstros['armadura-viva'], g.nivel - 2, x, z); p.doChefe = true; p.estado = 'vem';
        }
      }
      m.x += (c.alvo[0] - m.x) * Math.min(1, dt * 12); m.z += (c.alvo[1] - m.z) * Math.min(1, dt * 12);
      if (m.tonto > 0) { m.tonto -= dt; if (m.tonto <= 0) toast('Ele se recompôs.', 1); return; }
      c.t -= dt;
      if (c.estado === 'investida') {
        const k = g.investida.velocidade * dt, nx = m.x + c.dir[0] * k, nz = m.z + c.dir[1] * k, [cx, cy] = casaDe(nx + c.dir[0] * 0.45, nz + c.dir[1] * 0.45);
        if (!c.acertou && Math.hypot(h.x - m.x, h.z - m.z) < 0.8) { c.acertou = true; ferirHeroi(comNivel(g.investida.dano, g.nivel, f.nivel), m); h.tremor = 0.3; }
        const livre = '.,'.includes(mundo.casa(cx, cy)) && mundo.salaDe(cx, cy)?.letra === arena;
        if (livre) { m.x = nx; m.z = nz; c.alvo = [m.x, m.z]; return; }
        // parou: num espelho fica tonto (fraqueza); depois volta para a casa escura mais perto
        const [bx, by] = casaDe(m.x, m.z);
        c.alvo = [bx + 0.5, by + 0.5]; if (!escura(bx, by)) passoValsa();
        if (mundo.casa(cx, cy) === 'E') { m.tonto = g.espelho.tonto; toast('Bateu no espelho! Guarda aberta!', 2); som('bloqueio', m); h.tremor = 0.2; }
        c.estado = 'valsa'; c.t = g.tempo * 2; return;
      }
      if (c.estado === 'aviso-inv' && c.t <= 0) { apagar(); c.estado = 'investida'; c.acertou = false; m.sprite.scale.copy(m.escala); return; }
      if (c.estado === 'aviso-cruz' && c.t <= 0) {
        apagar(); m.sprite.scale.copy(m.escala);
        if (heroiEm(c.casas)) ferirHeroi(comNivel(g.dano, g.nivel, f.nivel), m);
        som('espada', m); c.estado = 'valsa'; c.t = g.tempo; c.tempo = 0; return;
      }
      if (c.estado !== 'valsa') return;
      c.inv -= dt; c.espadaT -= dt;
      if (c.t > 0) return;
      c.t = g.tempo; c.tempo = (c.tempo + 1) % 4;
      if (c.tempo !== 0) return; // 1, 2, 3...
      // ... e avança. Depois do passo, decide: investida, espada ou golpe em cruz
      const dx = h.x - m.x, dz = h.z - m.z;
      if (c.inv <= 0 && naArena) {
        c.inv = g.investida.cada; c.estado = 'aviso-inv'; c.t = g.investida.aviso;
        c.dir = Math.abs(dx) > Math.abs(dz) ? [Math.sign(dx), 0] : [0, Math.sign(dz)];
        const [x, y] = casaDe(m.x, m.z); acender([1, 2, 3].map((k) => [x + c.dir[0] * k, y + c.dir[1] * k]));
        m.sprite.scale.multiplyScalar(1.1); som('aviso-armadura-viva', m); return;
      }
      if (c.fase >= 2 && c.espadaT <= 0 && !c.espada && naArena) {
        c.espadaT = g.espada.cada; const d = Math.hypot(dx, dz) || 1;
        c.espada = { s: mundo.criarSprite('espada-giro', m.x, m.z), x: m.x, z: m.z, dx: dx / d, dz: dz / d, resta: g.espada.alcance, volta: false, rec: 0 };
        som('espada', m);
      }
      passoValsa();
      const [ax, ay] = casaDe(...c.alvo), r = g.cruz.alcance + 0.5;
      if ((Math.abs(h.x - (ax + 0.5)) < 0.6 && Math.abs(h.z - (ay + 0.5)) < r) || (Math.abs(h.z - (ay + 0.5)) < 0.6 && Math.abs(h.x - (ax + 0.5)) < r)) {
        m.x = c.alvo[0]; m.z = c.alvo[1];
        c.casas = cruz(); acender(c.casas); c.estado = 'aviso-cruz'; c.t = g.cruz.aviso; m.sprite.scale.multiplyScalar(1.1);
      }
    };
    chefe = c;
  }
  /**
   * Malvar (ala 6), o fim. Fase 1 no estrado: orbes em leque, a guarda desce das sacadas e a Pose (só aí leva dano
   * cheio). Fase 2: some nos 4 espelhos dos cantos (só o verdadeiro tem sombra no chão); os falsos atiram raios e o
   * tapete ondula; quebrar o verdadeiro o derruba tonto no tapete. Fase 3: voa pela sala; perto da luz dos pedestais
   * ele aparece e apanha mais; chuva de coroas, investida de capa e "Minha coroa!" (para de costas).
   */
  if (gDef && guardiaoObj.nome === 'malvar' && !G.guardioes.includes(guardiaoObj.nome)) {
    const g = gDef, E = g.espelhos;
    const herois = Math.min(8, 1 + amigos.size); // os amigos na mesma ala quando a luta começa
    const vida = Math.round(g.vida * (0.6 + 0.4 * herois));
    const m = criarMonstro('malvar', { ...T.monstros['armadura-viva'], nome: g.nome, raio: 0.45, disfarce: undefined }, g.nivel, guardiaoObj.x + 0.5, guardiaoObj.y + 1.5,
      { vida, dano: g.dano, tamanho: 1.3, desenho: 'malvar', chefe: 'malvar', coroa: true });
    m.voando = true; m.voo = 0; m.estado = 'dorme';
    const naSala = (o) => mundo.salaDe(o.x, o.y)?.letra === arena;
    const vEspelhos = mundo.objetos.filter((v) => v.o.nome === 'espelho-grande');
    const luzes = ala.objetos.filter((o) => o.nome === 'pedestal' && naSala(o)).map((o) => [o.x + 0.5, o.y + 0.5]);
    const tiros = [], quedas = [];
    const c = {
      fase: 1, m, estado: 'trono', t: 0, alvo: [m.x, m.z], orbes: 2, guarda: 6, pose: g.pose.cada, espelhos: [], ondaT: E.onda.cada, onda: null,
      coroas: g.coroas.cada, capa: g.capa.cada, minha: g.minhaCoroa.cada, toque: 0,
      rotulo: () => ['', 'o rei de mentira', 'os espelhos', 'sem plateia'][c.fase],
      piso: () => (c.fase === 2 ? Math.ceil(m.vidaMax * (g.fase3 + 0.01)) : 0), // na fase 2 só os espelhos o derrubam
      // quanto do golpe dos heróis entra: fora da Pose quase nada; tonto ou de costas, dobrado; na fase 3, a luz dos pedestais
      mult: () => {
        if (c.estado === 'pose' || c.estado === 'tonto') return g.pose.dentro;
        if (c.estado === 'coroa') return g.minhaCoroa.mais;
        if (c.fase === 1) return g.pose.fora;
        if (c.fase === 3) return perto() ? g.luz.mais : g.luz.fora;
        return 1;
      },
    };
    const perto = () => luzes.some(([x, z]) => Math.hypot(h.x - x, h.z - z) < g.luz.raio);
    const atirarEm = (desenho, ang, vel, dano, alcance = 16) =>
      tiros.push({ s: mundo.criarSprite(desenho, m.x, m.z), x: m.x, z: m.z, dx: Math.sin(ang), dz: -Math.cos(ang), vel, dano, resta: alcance });
    const angHeroi = (x = m.x, z = m.z) => Math.atan2(h.x - x, -(h.z - z));
    const irPara = (x, z, vel, dt) => { const dx = x - m.x, dz = z - m.z, d = Math.hypot(dx, dz); if (d > 0.05) { const k = Math.min(d, vel * dt) / d; m.x += dx * k; m.z += dz * k; } return d; };
    const sumir = (sim) => { m.sumida = sim ? 999 : 0; m.sprite.visible = !sim; };
    const entrarNoEspelho = () => { // escolhe um espelho inteiro para ser o verdadeiro
      const inteiros = c.espelhos.filter((e) => e.vida > 0);
      for (const e of inteiros) { e.real = false; e.sombra.visible = false; }
      const r = inteiros[Math.floor(Math.random() * inteiros.length)];
      r.real = true; r.sombra.visible = true; sumir(true); c.estado = 'espelhos';
    };
    const comecarFase2 = () => {
      c.fase = 2; toast('Malvar sumiu nos espelhos! Só o verdadeiro tem sombra no chão.', 3); som('passagem');
      for (const v of vEspelhos) {
        v.sprite.visible = false;
        const x = v.o.x + 0.5, z = v.o.y + 0.5, cx = 16, cz = 20, d = Math.hypot(cx - x, cz - z);
        const e = criarMonstro('espelho', { ...T.monstros['armadura-viva'], nome: 'Espelho', raio: 0.5, disfarce: undefined }, g.nivel, x, z, { vida: E.vida, dano: 0, tamanho: 1.2, desenho: 'espelho-malvar' });
        Object.assign(e, { voando: true, espelho: true, premiado: true, estado: 'vem', tiro: Math.random() * E.raio.cada });
        e.sombra = mundo.criarSprite('sombra-chao', x + (cx - x) / d * 0.9, z + (cz - z) / d * 0.9);
        c.espelhos.push(e);
      }
      entrarNoEspelho();
    };
    // as portas do trono (a linha de K atrás do herói) fecham quando ele passa do meio do tapete; quem cai e volta pelo santuário acha aberto
    const portas = ala.objetos.filter((o) => o.tipo === 'porta' && naSala({ x: o.x, y: o.y - 1 })).map((o) => [o.x, o.y]);
    const trancar = (sim) => { if (c.trancado === sim) return; c.trancado = sim; for (const [x, y] of portas) sim ? mundo.fechar(x, y) : mundo.abrir(x, y); if (sim) { toast('As portas do salão se fecharam!', 1.5); som('passagem'); } };
    const corNevoa = mundo.nevoa.color.clone(), densidade = mundo.nevoa.density;
    c.passo = (dt) => {
      if (m.vida > 0 && h.vida > 0 && naSala({ x: Math.floor(h.x), y: Math.floor(h.z) }) && h.z < 21) trancar(true);
      else if (h.vida <= 0 || !naSala({ x: Math.floor(h.x), y: Math.floor(h.z) })) trancar(false);
      // fase 3: o salão escurece aos poucos (a luz é a dos pedestais)
      if (c.fase === 3 && m.vida > 0) { mundo.nevoa.color.lerp(new THREE.Color('#05030A'), Math.min(1, dt)); mundo.nevoa.density += (densidade * 3 - mundo.nevoa.density) * Math.min(1, dt); }
      // tiros e coroas caindo (continuam mesmo com ele no chão)
      for (const t of [...tiros]) {
        const k = t.vel * dt; t.x += t.dx * k; t.z += t.dz * k; t.resta -= k; t.s.position.set(t.x, 0.7, t.z);
        const acertou = Math.hypot(h.x - t.x, h.z - t.z) < 0.45 && !h.noAr;
        if (acertou) ferirHeroi(comNivel(t.dano, g.nivel, f.nivel), m);
        if (acertou || t.resta <= 0 || mundo.parede(t.x, t.z)) { t.s.removeFromParent(); tiros.splice(tiros.indexOf(t), 1); }
      }
      for (const q of [...quedas]) {
        q.t -= dt;
        if (q.t <= 0 && !q.caiu) { q.caiu = true; q.t = 0.5; q.s.removeFromParent(); q.s = mundo.criarObjeto('coroa-caida', q.x, q.z); som('maca', q);
          if (Math.hypot(h.x - q.x, h.z - q.z) < g.coroas.raio) ferirHeroi(comNivel(g.coroas.dano, g.nivel, f.nivel), m); }
        else if (q.t <= 0) { q.s.removeFromParent(); quedas.splice(quedas.indexOf(q), 1); }
      }
      if (c.onda) { // a onda do tapete corre do trono até a porta; pule ou saia do tapete
        c.onda.z += E.onda.velocidade * dt; c.onda.s.forEach((s) => (s.position.z = c.onda.z));
        if (!c.onda.pegou && Math.abs(h.z - c.onda.z) < 0.45 && h.x > 14 && h.x < 18 && !h.noAr) { c.onda.pegou = true; ferirHeroi(comNivel(E.onda.dano, g.nivel, f.nivel), m); }
        if (c.onda.z > 41) { c.onda.s.forEach((s) => s.removeFromParent()); c.onda = null; }
      }
      if (m.vida <= 0) return;
      const naArena = mundo.salaDe(...casaDe(h.x, h.z))?.letra === arena;
      if (m.estado === 'dorme') {
        if (naArena && h.z < 28) { m.estado = 'vem'; toast('Malvar: "Ah, visitas. Ninguém avisou que vinham. Eu teria me penteado."', 4); som('aviso-armadura-viva', m); }
        return;
      }
      const pv = m.vida / m.vidaMax;
      if (c.fase === 1 && pv <= g.fase2) comecarFase2();
      if (c.fase === 2) {
        m.vida = Math.max(m.vida, Math.ceil(m.vidaMax * (g.fase3 + 0.01))); // só passa da fase quebrando os espelhos
        for (const e of c.espelhos) {
          if (e.vida <= 0 && !e.fim) {
            e.fim = true; e.sombra.removeFromParent();
            if (e.real) { sumir(false); m.x = 16; m.z = 20; c.estado = 'tonto'; c.t = E.tonto; toast('Era o verdadeiro! Malvar caiu no tapete, tonto. Batam!', 2.5); som('bloqueio', m); }
            else toast('Era um falso.', 1.2);
          }
          if (e.vida > 0 && !e.real && (e.tiro -= dt) <= 0) { // os falsos atiram raios retos
            e.tiro = E.raio.cada; const a = angHeroi(e.x, e.z);
            tiros.push({ s: mundo.criarSprite('raio-verde', e.x, e.z), x: e.x, z: e.z, dx: Math.sin(a), dz: -Math.cos(a), vel: E.raio.velocidade, dano: E.raio.dano, resta: 30 });
            som('dardo', e);
          }
        }
        if ((c.ondaT -= dt) <= 0 && !c.onda) { c.ondaT = E.onda.cada; c.onda = { z: 6, s: [14.5, 15.5, 16.5, 17.5].map((x) => mundo.criarSprite('onda', x, 6)) }; toast('O tapete ondula!', 1); }
        if (c.estado === 'tonto') {
          if ((c.t -= dt) > 0) return;
          if (c.espelhos.some((e) => e.vida > 0)) { entrarNoEspelho(); toast('Ele voltou para os espelhos!', 1.5); return; }
        } else if (c.espelhos.some((e) => e.vida > 0)) return;
        // os 4 quebrados: fase 3
        c.fase = 3; sumir(false); m.vida = Math.min(m.vida, Math.floor(m.vidaMax * g.fase3)); c.estado = 'voa'; m.voo = 0.9;
        toast('Malvar: "Sem plateia?!" Fiquem na luz dos pedestais!', 3); return;
      }
      if (c.fase === 1) {
        if (c.estado === 'pose') { if ((c.t -= dt) <= 0) { c.estado = 'trono'; toast('Malvar terminou de se admirar.', 1); } return; }
        if (c.estado === 'aviso') { if ((c.t -= dt) <= 0) { // o leque de orbes
          m.sprite.scale.copy(m.escala); c.estado = 'trono'; const a0 = angHeroi(), n = g.orbes.n;
          for (let i = 0; i < n; i++) atirarEm('orbe', a0 + (i - (n - 1) / 2) * (g.orbes.abertura / (n - 1)), g.orbes.velocidade, g.orbes.dano);
          som('runas', m); } return; }
        // passeia pelo estrado
        if (irPara(...c.alvo, g.velocidade * 0.5, dt) < 0.1) c.alvo = [11 + Math.random() * 10, 2 + Math.random() * 3];
        if ((c.pose -= dt) <= 0) { c.pose = g.pose.cada; c.estado = 'pose'; c.t = g.pose.dura; toast('Malvar parou para se admirar no espelho de mão. Agora!', 2); som('nivel', m); return; }
        if ((c.guarda -= dt) <= 0) {
          c.guarda = g.guarda.cada;
          for (const [x, z] of [[3.5, 18.5], [28.5, 18.5]].slice(0, g.guarda.n)) if (monstros.filter((o) => o.doChefe && o.vida > 0).length < g.guarda.max) {
            const a = criarMonstro('armadura-viva', T.monstros['armadura-viva'], g.nivel - 2, x, z, { cor: '#D8B860' }); a.doChefe = true; a.estado = 'vem'; acordar(a);
          }
          toast('Malvar: "Guardas!"', 1.5);
        }
        if ((c.orbes -= dt) <= 0 && naArena) { c.orbes = g.orbes.cada; c.estado = 'aviso'; c.t = 0.6; m.sprite.scale.multiplyScalar(1.1); }
        return;
      }
      // fase 3: voa pela sala inteira; na luz dos pedestais fica bem visível
      const rapido = pv < g.voo.rapido ? g.voo.mais : 1;
      m.sprite.opacidade(perto() || c.estado === 'coroa' ? 1 : 0.35);
      if (c.estado === 'coroa') { // "Minha coroa!": vai buscar e fica parado de costas
        if (c.coroaS && irPara(c.coroaS.position.x, c.coroaS.position.z, g.velocidade * 1.5, dt) < 0.3) { c.coroaS.removeFromParent(); c.coroaS = null; c.t = g.minhaCoroa.parado; }
        m.deCostas = !c.coroaS; // no 3D vira as costas para o herói
        if (!c.coroaS && (c.t -= dt) <= 0) { c.estado = 'voa'; m.voo = 0.9; m.deCostas = false; }
        return;
      }
      if (c.estado === 'aviso-capa') { if ((c.t -= dt) <= 0) { m.sprite.scale.copy(m.escala); c.estado = 'capa'; c.t = 1.2; c.pegou = false; } return; }
      if (c.estado === 'capa') {
        const k = g.capa.velocidade * dt * rapido, nx = m.x + c.dir[0] * k, nz = m.z + c.dir[1] * k;
        if (mundo.salaDe(...casaDe(nx, nz))?.letra === arena && !mundo.parede(nx, nz)) { m.x = nx; m.z = nz; }
        if (!c.pegou && Math.hypot(h.x - m.x, h.z - m.z) < 0.9) { c.pegou = true; ferirHeroi(comNivel(g.capa.dano, g.nivel, f.nivel), m); h.tremor = 0.3; }
        if ((c.t -= dt) <= 0) c.estado = 'voa';
        return;
      }
      if (irPara(h.x, h.z, g.velocidade * rapido, dt) < 1.1 && (c.toque -= dt) <= 0) { c.toque = 1.5; ferirHeroi(comNivel(g.dano, g.nivel, f.nivel), m); }
      if ((c.coroas -= dt * rapido) <= 0) {
        c.coroas = g.coroas.cada;
        for (let i = 0; i < g.coroas.n; i++) {
          const x = h.x + (Math.random() - 0.5) * 5, z = h.z + (Math.random() - 0.5) * 5;
          if (mundo.salaDe(...casaDe(x, z))?.letra === arena) quedas.push({ x, z, t: g.coroas.aviso, s: mundo.criarSprite('sombra-chao', x, z) });
        }
      }
      if ((c.capa -= dt * rapido) <= 0) {
        c.capa = g.capa.cada; const a = angHeroi(); c.dir = [Math.sin(a), -Math.cos(a)];
        c.estado = 'aviso-capa'; c.t = g.capa.aviso; m.sprite.scale.multiplyScalar(1.15); toast('Investida de capa!', 0.8); return;
      }
      if ((c.minha -= dt) <= 0) {
        c.minha = g.minhaCoroa.cada; c.estado = 'coroa'; m.voo = 0;
        let x = 16, z = 20; for (let i = 0; i < 10; i++) { x = 4 + Math.random() * 24; z = 8 + Math.random() * 30; if (mundo.andavelMonstro(...casaDe(x, z))) break; }
        c.coroaS = mundo.criarObjeto('coroa-caida', x, z); c.t = g.minhaCoroa.parado;
        toast('Malvar: "Minha coroa!" Ele vai buscar, de costas.', 2);
      }
    };
    c.fugir = () => { // o fim: encolhe até o tamanho de um rato e foge por um buraquinho no estrado
      trancar(false);
      // a cúpula se abre: a névoa vira a luz da manhã, aos poucos
      const manha = new THREE.Color('#FFE6B8'); let t = 0;
      const clarear = setInterval(() => { t += 0.05; mundo.nevoa.color.lerpColors(corNevoa, manha, Math.min(1, t)); mundo.nevoa.density = densidade * (1 - 0.7 * Math.min(1, t)); if (t >= 1) clearInterval(clarear); }, 100);
      for (const t of tiros.splice(0)) t.s.removeFromParent();
      for (const q of quedas.splice(0)) q.s.removeFromParent();
      c.onda?.s.forEach((s) => s.removeFromParent()); c.onda = null; c.coroaS?.removeFromParent();
      for (const e of c.espelhos) e.sombra?.removeFromParent();
      const s = criarCorpo('malvar', m.x, m.z); s.tingir(...mundo.luzEm(m.x, m.z)); s.rotation.y = m.sprite.rotation.y; let k = 1;
      const id = setInterval(() => {
        k = Math.max(0.2, k - 0.04); s.scale.copy(m.escala).multiplyScalar(k);
        const d = Math.hypot(16 - s.position.x, 4 - s.position.z) || 1;
        if (k <= 0.2) { s.position.x += (16 - s.position.x) / d * 0.25; s.position.z += (4 - s.position.z) / d * 0.25; }
        if (k <= 0.2 && d < 0.4) { clearInterval(id); s.removeFromParent(); }
      }, 50);
    };
    chefe = c;
  }
  // a vida do Guardião é uma só para o grupo: o servidor soma o dano de todos pelo id 'guardiao' (o Rei se divide e fica de fora)
  // os Guardiões do Ato 2 (public/js/chefes2.js); as funções vão embrulhadas porque algumas são declaradas mais abaixo
  // a Sombra das Catacumbas usa o roteiro e o desenho do chefe dela (gDef.roteiro)
  if (gDef && !chefe && !G.guardioes.includes(guardiaoObj.nome)) chefe = criarChefe2(gDef.roteiro || guardiaoObj.nome, {
    THREE, T, g: gDef, go: gDef.roteiro ? { ...guardiaoObj, nome: gDef.roteiro } : guardiaoObj, arena, h, f, mundo, monstros, criarMonstro, acordar, ferirHeroi, comNivel, casaDe,
    empurrar: (...a) => empurrar(...a), fumaca: (...a) => fumaca(...a), toast, som,
  });
  if (chefe?.m && gDef.sombrio) chefe.m.sombrio = true; // a Sombra é escura e roxa
  const guardiaoM = chefe && guardiaoObj.nome !== 'rei-gosmas' ? monstros.find((m) => m.coroa) : null;
  if (guardiaoM) {
    Object.assign(guardiaoM, { id: 'guardiao', origem: [guardiaoM.x, guardiaoM.z], enviado: { x: guardiaoM.x, z: guardiaoM.z } });
    const s = doServidor.get('guardiao');
    if (s && s.vida > 0) { guardiaoM.vidaMax = Math.max(guardiaoM.vidaMax, s.vida); guardiaoM.vida = s.vida; }
  }
  /** Fase 2: o rei se divide; quando a gosma com a coroa cai sem filhas, o Guardião foi vencido. */
  const dividir = (m) => {
    const g = gDef, filhas = m.chefe === 'rei' ? ['media', 2] : m.chefe === 'media' ? ['pequena', 2] : null;
    if (!filhas) return false;
    const [tipo, n] = filhas, t = g[tipo];
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, x = m.x + Math.cos(a) * 0.5, z = m.z + Math.sin(a) * 0.5;
      const ok = mundo.andavelMonstro(...casaDe(x, z));
      const filha = criarMonstro('gosma', { ...T.monstros.gosma, nome: g.nome }, g.nivel, ok ? x : m.x, ok ? z : m.z,
        { vida: t.vida, dano: t.dano, tamanho: t.tamanho * (i === 0 && m.coroa ? 1.4 : 1), chefe: tipo, coroa: i === 0 && m.coroa, desenho: i === 0 && m.coroa ? 'rei-gosmas' : 'gosma' });
      filha.estado = 'vem';
    }
    return true;
  };

  // ---------- dano nos monstros ----------
  const fumacas = [];
  const fumaca = (x, z, y) => { const s = mundo.criarSprite('fumaca', x, z); s.position.y = y; s.material.transparent = true; fumacas.push({ s, t: 0, base: s.scale.clone() }); };
  const ferirMonstro = (m, valor, fogo = false) => {
    if (m.vida <= 0 || m.sumida > 0) return;
    if (m.chefe === 'malvar') valor *= chefe.mult();
    if (m.chefe === 'cavaleiro' && m.tonto > 0) valor *= gDef.espelho.guarda; // bateu no espelho: guarda aberta
    if (m.chefe === 'grimorio') valor *= (fogo ? gDef.fogo : 1) * (chefe.fase === 2 ? gDef.aberto : 1); // fraqueza: fogo; lendo, fica aberto
    if (m.chefe && chefe?.dano) valor = chefe.dano(valor, fogo || f.arma?.e === 'fogo'); // Ato 2: cada chefe diz o que dói mais
    const d = Math.max(1, Math.round(comNivel(valor, f.nivel, m.nivel) * (0.9 + Math.random() * 0.2)));
    m.vida -= d; m.pisca = 0.12; m.acertei = true;
    if (m.id) for (let r = d; r > 0; r -= 500) danos.push({ id: m.id, valor: Math.min(500, r) }); // a vida é do grupo: o servidor soma o dano de todos (até 500 por item)
    if (m.chefe) chefe.acertei = true;
    acordar(m);
    numero(m, d);
    som('acerto', m);
    navigator.vibrate?.(25);
    if (m.chefe === 'rei' && chefe.fase === 1 && m.vida <= m.vidaMax / 2) {
      chefe.fase = 2; m.vida = 0;
      m.sprite.visible = false; fumaca(m.x, m.z, m.sprite.position.y);
      toast('O Rei das Gosmas se dividiu! Ache a coroa.', 2.5);
      som('dividir', m);
      dividir(m);
      return;
    }
    if (m.vida > 0) return;
    m.sprite.visible = false;
    fumaca(m.x, m.z, m.sprite.position.y);
    som('monstro-cai', m);
    if (m.chefe) {
      const temFilhas = dividir(m);
      if (m.coroa && !temFilhas) vencerGuardiao();
      return;
    }
    premiar(m, true);
    sincronizar();
  };
  /** O golpe da arma (o ataque básico), com o encanto da Ferreira se ela tiver um (tabelas: itens.encantos). */
  const golpeArma = (m, dano, fogo = false) => {
    const e = f.arma?.e && T.itens.encantos[f.arma.e];
    ferirMonstro(m, dano * (1 + (e?.mais || 0)), fogo);
    if (!e || m.vida <= 0) return;
    if (e.lento) m.lento = Math.max(m.lento || 0, e.lento);
    if (e.porSegundo) m.veneno = { t: e.duracao, porSegundo: dano * e.porSegundo, acc: 0 };
  };
  /**
   * Cada herói que acertou o monstro ganha o XP inteiro quando ele cai. O ouro só é mandado por quem deu o último
   * golpe (euMatei): o servidor já o dá inteiro a todos da campanha.
   */
  /** Um item novo na mochila (se couber). */
  const ganharItem = (item) => {
    if (f.mochila.length >= T.itens.mochila) { toast('Achou um item, mas a mochila está cheia.', 2); return; }
    f.mochila.push(item);
    toast(`Achou: ${I.nomeItem(T, item)} (${I.raridade(T, item).nome})! Veja na ficha (I).`, 3);
    som('chave');
    salvar(true);
  };
  const sorteios = () => [Math.random(), Math.random(), Math.random()];
  /** Pedidos do mural: conta e avisa quando um fica pronto. */
  // o mural é do grupo: conta aqui para a tela e manda ao servidor, que soma o de todos
  let mural = estado.mural || [];
  // ---------- missões dos moradores (marco 21): as contas da ficha; a etapa fica pronta quando a conta chega no número ----------
  const etapaDe = (id) => f.missoes[id] || 0;
  const missaoConta = (alvo) => {
    f.contas[alvo] = (f.contas[alvo] || 0) + 1;
    for (const [id, d] of Object.entries(T.missoes || {})) {
      const e = d.etapas[etapaDe(id)];
      if (e?.alvo === alvo && f.contas[alvo] === e.quantos) toast(`Missão "${d.nome}": etapa pronta! Fale com ${d.quem} na Vila.`, 3.5);
    }
  };
  const contar = (alvo) => {
    if (!T.pedidos.some((p) => p.alvo === alvo)) return;
    eventos.push({ contar: alvo });
    for (const d of I.contarPedido(T, mural, alvo)) toast(`Pedido pronto: ${d.texto}. Entregue no mural da Vila.`, 3);
  };
  const premiar = (m, euMatei) => {
    pegarChave(m);
    if (m.premiado) return;
    m.premiado = true;
    // o XP vai inteiro para todo herói na ala, tenha acertado ou não; o pedido e o item, só para quem lutou
    const xp = Math.max(1, Math.round(comNivel(porNivel(m.def.xp, m.nivel), m.nivel, f.nivel) * (m.elite ? T.elite.xp : 1) * xpDoGrupo()));
    const o = euMatei ? Math.round(porNivel(m.def.ouro, m.nivel) * (m.elite ? T.elite.ouro : 1) * (1 + (T.pets[f.pet]?.ouro || 0))) : 0; // o Esquilo acha moedas
    petVenceu();
    ganharOuro(o);
    if (o) som('ouro');
    toast(`+${xp} XP${o ? ` · +${o} ouro para todos` : ''}`, 1);
    ganharXp(xp);
    if (!m.acertei || m.arenaChefe) return;
    contar(m.tipo);
    missaoConta(m.tipo); if (m.elite) missaoConta('elite');
    if (m.elite || Math.random() < T.itens.chanceMonstro) ganharItem(I.itemQueCai(T, dados.classe, m.nivel, sorteios(), m.elite ? 1 : 0)); // cada herói sorteia o seu; o elite dá sempre, e melhor
  };
  /** Bônus de grupo (marco 18): cada classe diferente na ala, além da minha, dá XP a mais. */
  const xpDoGrupo = () => 1 + (T.grupoClasses || 0) * (new Set([dados.classe, ...[...amigos.values()].map((a) => a.classe)]).size - 1);
  /** O pet junto conta a vitória; na conta certa ele vira adulto (marco 18). */
  const petVenceu = () => {
    if (!f.pet) return;
    const n = (f.petVitorias[f.pet] || 0) + 1;
    f.petVitorias[f.pet] = n;
    if (n === T.petAdulto.vitorias) { toast(`${T.pets[f.pet].nome} cresceu! Agora é adulto: maior e ajuda mais.`, 4); som('nivel'); trocarPet(); salvar(true); }
  };
  /** A relíquia do Guardião (marco 17), uma vez por herói. avisar: mostra o aviso (não ao abrir a ala, para quem já tinha vencido). */
  const ganharReliquia = (nome, avisar = true) => {
    const r = T.reliquias?.[nome];
    if (!r || f.reliquias.includes(nome)) return false;
    f.reliquias.push(nome);
    if (avisar) setTimeout(() => toast(`Relíquia: ${r.nome}! Equipe na mochila (${I.textoBonus(r)}).`, 4), 6500);
    return true;
  };
  /** Chaves, fragmentos e relíquias dos Guardiões que o grupo venceu, para quem não estava na luta (ou chegou depois). */
  const herdar = (gravar = true) => {
    let mudou = false;
    for (const nome of G.guardioes) {
      const d = defGuardiao(T, nome);
      if (!d) continue;
      if (d.chave && !f.chaves.includes(d.chave)) { f.chaves.push(d.chave); mudou = true; }
      if (d.fragmento && !f.fragmentos.includes(d.fragmento)) { f.fragmentos.push(d.fragmento); mudou = true; }
      if (ganharReliquia(nome, gravar)) mudou = true;
      for (const [id, p] of Object.entries(T.pets)) if (p.premio === nome && !f.pets.includes(id)) { // o pet de prêmio (o Malvarzinho)
        f.pets.push(id); mudou = true;
        if (gravar) setTimeout(() => toast(`Prêmio: o pet ${p.nome}! Ele está no quintal da Casa dos Heróis.`, 4), 12000);
      }
    }
    if (mudou && gravar) salvar(true);
  };
  herdar(false);
  /** A cena de história deste Guardião (cena.js), se houver: esconde os monstros enquanto toca. */
  const verCena = () => guardiaoObj && efeitos.cena?.(guardiaoObj.nome, { x: guardiaoObj.x + 0.5, z: guardiaoObj.y + 0.5, corpo: criarCorpo, esconder: monstros.map((m) => m.sprite) });
  const vencerGuardiao = () => {
    const g = gDef;
    verCena(); // antes dos avisos: eles esperam a cena acabar
    for (const m of monstros) if ((m.chefe || m.doChefe || m.doCaldeirao) && m.vida > 0) { m.vida = 0; m.sprite.visible = false; fumaca(m.x, m.z, m.sprite.position.y); }
    doGrupo('guardioes', guardiaoObj.nome, { guardiao: guardiaoObj.nome });
    if (g.fragmento && !f.fragmentos.includes(g.fragmento)) f.fragmentos.push(g.fragmento);
    if (!f.chaves.includes(g.chave)) f.chaves.push(g.chave);
    ganharReliquia(guardiaoObj.nome);
    ganharXp(g.xp);
    for (const v of objetos) { // quem aparece com a vitória (os baús do estrado, o morador que volta a ser gente)
      if (v.o.props.depois === guardiaoObj.nome) v.sprite.visible = true;
      if (v.o.tipo === 'estatua') virarGente(v);
    }
    salvar(true);
    if (g.fimAto2) { // o fim do Ato 2
      toast('Malvar encolheu de novo, tropeçou na capa e saiu rolando escada abaixo: "Isso ainda não acabou!"', 4);
      setTimeout(() => toast('Os quatro Espelhos da Vaidade se partiram. A torre roxa começa a perder a cor, e o céu clareia.', 5), 4200);
      setTimeout(() => efeitos.balcao?.('final2'), 9500);
      return;
    }
    if (g.final) { // o fim do jogo
      chefe?.fugir?.();
      toast('Malvar encolheu até o tamanho de um rato: "Isso não fica assim!" E fugiu por um buraquinho no estrado.', 4);
      setTimeout(() => toast('A Pedra da Aurora se monta no alto do trono. A cúpula se abre, e a luz da manhã acende o castelo inteiro!', 5), 4200);
      setTimeout(() => efeitos.balcao?.('final'), 9500);
      return;
    }
    toast(`Você venceu ${g.artigo ?? 'o'} ${g.nome}! +${g.ouro} ouro para todos${g.fragmento ? `, o fragmento ${g.fragmento} da Pedra da Aurora` : ''} e ${g.chave.startsWith('espelho') ? 'o' : 'a'} ${nomeChave(g.chave)}.${f.pontos ? ' Aperte I para usar os pontos.' : ''}`, 6);
  };

  // ---------- ataques do herói ----------
  const projeteis = [];
  const braseiros = ala.objetos.filter((o) => o.tipo === 'decor' && o.nome === 'braseiro').map((o) => [o.x + 0.5, o.y + 0.5]);
  const danoBase = () => porNivel(classe.ataque.dano, at()[classe.ataque.atributo]) * (1 + eq().dano) * (h.furia > 0 ? hab('furia').multiplica : 1);
  /** Monstros vivos à frente: distância e ângulo em relação para onde o herói olha. */
  const aFrente = (alcance, abertura) => monstros.filter((m) => m.vida > 0).map((m) => {
    const dx = m.x - h.x, dz = m.z - h.z;
    return { m, d: Math.hypot(dx, dz), a: Math.abs(angDif(Math.atan2(dx, -dz) - h.angulo)) };
  }).filter((v) => v.d <= alcance && (v.a <= abertura || v.d < v.m.def.raio * v.m.tamanho + 0.3)).sort((p, q) => p.a - q.a); // colado conta sempre
  /** Sai do olho para onde a câmera aponta, inclinação incluída (sem ajuda de mira). */
  const atirar = (desenho, angulo, dano, extra = {}) => {
    const a = classe.ataque, cp = Math.cos(h.olhar), dx = Math.sin(angulo) * cp, dz = -Math.cos(angulo) * cp, dy = Math.sin(h.olhar);
    const x = h.x + dx * 0.5, y = h.y + olho + dy * 0.5, z = h.z + dz * 0.5; // nasce à frente, não na câmera
    const s = desenho === 'flecha' ? mundo.criarFlecha(x, y, z, dx, dy, dz)
      : mundo.magias.projetil(extra.explode ? 'bolaFogo' : extra.veneno ? 'dardoVeneno' : 'dardo', x, y, z);
    s.position.y = y;
    if (extra.explode) s.userData.raio = extra.explode;
    projeteis.push({ s, x, y, z, dx, dy, dz, v: a.velocidade, resta: a.alcance, dano, ...extra });
  };
  /** O que o golpe do combo faz além do dano: deixa tonto, empurra para trás e levanta poeira (c: ataque.combo[n] das tabelas). */
  const bater = (m, c) => {
    if (m.vida <= 0) return;
    if (c.tonto) atordoar(m, c.tonto);
    if (c.empurra && !m.chefe) {
      const d = Math.hypot(m.x - h.x, m.z - h.z) || 1, x = m.x + (m.x - h.x) / d * c.empurra, z = m.z + (m.z - h.z) / d * c.empurra;
      if (mundo.andavelMonstro(Math.floor(x), Math.floor(z))) { m.x = x; m.z = z; }
    }
    if (c.poeira) fumaca(m.x, m.z, mundo.alturaEm(m.x, m.z) + 0.2);
  };

  // ---------- pet (marco 14): segue o herói, não morre e os monstros não o veem. Cura, devolve mana ou ataca (tabelas: pets) ----------
  /** Corpo de um pet (o seu ou o de um amigo), em 3D ou 2D como os monstros, a 60% do desenho: perto da câmera, cheio parecia enorme. */
  const novoPet = (id, x, z, adulto = false) => {
    const corpo = criarCorpo(id, x, z); corpo.scale.multiplyScalar(0.6 * (adulto ? T.petAdulto.tamanho : 1));
    return { id, d: T.pets[id], corpo, x, z, fase: 0, t: T.pets[id].cada, adulto, k: adulto ? T.petAdulto.mais : 1 };
  };
  const petAdulto = (id) => (f.petVitorias[id] || 0) >= T.petAdulto.vitorias;
  /** A vaga atrás de quem está em (x, z) olhando para `angulo`; na parede, o próprio lugar dele. */
  const atrasDe = (x, z, angulo) => { const ax = x - Math.sin(angulo) * T.petAnda.perto, az = z + Math.cos(angulo) * T.petAnda.perto; return mundo.parede(ax, az) ? [x, z] : [ax, az]; };
  /** Segue o dono como o mercenário (passeio.js); parado, olha para ele. */
  const seguir = (p, x, z, angulo, dt) => {
    const x0 = p.x, z0 = p.z;
    let andou = 0;
    if (p.pulo > 0) p.pulo -= dt; // a raposa, pulando num monstro, fica lá um instante
    else andou = passoPet(p, { x, z }, atrasDe(x, z, angulo), T.petAnda, dt, (px, pz) => !mundo.parede(px, pz));
    p.fase += andou * 8;
    const voa = p.d.voa ? p.d.voa + Math.sin(performance.now() / 300 + p.x) * 0.06 : Math.abs(Math.sin(p.fase)) * 0.05;
    p.corpo.position.set(p.x, mundo.alturaEm(p.x, p.z) + p.corpo.scale.y / 2 + voa, p.z);
    p.corpo.tingir(...mundo.luzEm(p.x, p.z));
    if (p.corpo.isGroup) p.corpo.rotation.y = andou ? Math.atan2(p.x - x0, p.z - z0) : Math.atan2(x - p.x, z - p.z);
    p.corpo.mexer(p.fase, performance.now() / 1000);
  };
  let pet = null;
  const trocarPet = () => {
    pet?.corpo.removeFromParent();
    pet = f.pet && T.pets[f.pet] ? novoPet(f.pet, ...atrasDe(h.x, h.z, h.angulo), petAdulto(f.pet)) : null;
  };
  trocarPet();
  // ---------- mercenários (marco 22): contratados na Vila, seguem o herói em fila atrás dele e lutam; caído, o mercenário vai embora ----------
  const TM = T.mercenarios;
  const statsMerc = (d) => { const c = TM.classes[d.classe]; return { ...c, vidaMax: Math.round(porNivel(TM.vida, d.nivel) * c.vida), dano: porNivel(TM.dano, d.nivel) * c.dano }; };
  const VAGAS = [[-0.9, 1.3], [0.9, 1.3], [0, 2.1], [-1.7, 2.3], [1.7, 2.3]]; // [à direita, atrás] do herói
  /** A vaga i atrás do herói, no chão do mundo. */
  const vagaDe = (i) => { const [l, t] = VAGAS[i % VAGAS.length], s = Math.sin(h.angulo), c = Math.cos(h.angulo); return [h.x + c * l - s * t, h.z + s * l + c * t]; };
  const mercs = [];
  const novoMerc = (d, i) => {
    const sprite = criarBoneco(d.classe), [x, z] = vagaDe(i), s = statsMerc(d);
    mundo.cena.add(sprite);
    return { d, s, sprite, x, z, rec: 0, apanha: 0, cura: s.cura?.cada ?? 0, passo: 0, golpeT: -1, combo: 0 };
  };
  f.mercenarios.forEach((d, i) => mercs.push(novoMerc(d, i)));
  const mercPerto = () => mercs.find((m) => Math.hypot(m.x - h.x, m.z - h.z) < 1.6);
  const curarMercs = () => { for (const m of mercs) m.d.vida = m.s.vidaMax; };
  if (ala.numero === 0) curarMercs(); // na Vila eles descansam
  /** O mercenário vai até o monstro (corpo a corpo) ou atira de onde está (arqueiro e mago); monstro acordado encostado bate nele. */
  const passoMercs = (dt) => {
    for (let i = mercs.length - 1; i >= 0; i--) {
      const m = mercs[i], s = m.s;
      const acordados = monstros.filter((x) => x.vida > 0 && x.estado !== 'dorme' && !(x.sumida > 0) && Math.hypot(x.x - h.x, x.z - h.z) < TM.ver);
      const perto = (a, b) => Math.hypot(a.x - m.x, a.z - m.z) - Math.hypot(b.x - m.x, b.z - m.z);
      // de perto: primeiro o monstro que está batendo no herói; depois o mais perto do mercenário
      const noHeroi = acordados.filter((x) => Math.hypot(x.x - h.x, x.z - h.z) < (x.def?.alcance ?? 1.2) * (x.tamanho || 1) + 0.8).sort(perto)[0];
      const alvo = (s.alcance < 3 && noHeroi) || acordados.sort(perto)[0];
      const dAlvo = alvo ? Math.hypot(alvo.x - m.x, alvo.z - m.z) : Infinity;
      const fraco = m.d.vida < m.s.vidaMax * TM.fraco; // quase caindo: volta para perto do herói
      // quem ataca de longe não deixa monstro encostar: recua até ficar a 'distancia' dele (sem entrar em parede)
      const ameacas = s.alcance >= 3 ? acordados.filter((x) => Math.hypot(x.x - m.x, x.z - m.z) < (m.recuando ? TM.distancia - 0.2 : TM.recua)) : [];
      m.recuando = ameacas.length > 0; // começou a recuar: vai até ficar a 'distancia'
      let recuo = null;
      if (ameacas.length) { // foge de todos os que estão perto ao mesmo tempo (a soma das direções, os mais perto pesam mais)
        let ux = 0, uz = 0;
        for (const a of ameacas) { const dd = Math.hypot(a.x - m.x, a.z - m.z) || 0.1; ux += (m.x - a.x) / dd / dd; uz += (m.z - a.z) / dd / dd; }
        const n = Math.hypot(ux, uz) || 1; ux /= n; uz /= n;
        const da = Math.min(...ameacas.map((a) => Math.hypot(a.x - m.x, a.z - m.z)));
        for (const giro of [0, 0.7, -0.7, 1.4, -1.4]) { // reto para trás; se tiver parede, de lado
          const c = Math.cos(giro), sn = Math.sin(giro), px = m.x + (ux * c - uz * sn) * (TM.distancia - da), pz = m.z + (ux * sn + uz * c) * (TM.distancia - da);
          if (!mundo.parede(px, pz)) { recuo = [px, pz]; break; }
        }
      }
      // sem luta: perto do herói fica onde está (uns passinhos à toa); se o herói se afasta além da folga, vai até ficar perto, do lado em que está
      const dh = Math.hypot(m.x - h.x, m.z - h.z) || 1;
      m.seguindo = dh > TM.folga || (m.seguindo && dh > TM.perto + 0.3); // passou da folga: vem até ficar perto
      const segue = m.seguindo;
      const corpo = alvo && s.alcance < 3 && !fraco; // vai até o monstro
      if (segue || corpo || recuo || fraco) m.toa = null;
      else if ((m.toaT = (m.toaT ?? 0) - dt) <= 0) {
        m.toaT = TM.toa[0] + Math.random() * (TM.toa[1] - TM.toa[0]);
        const a = Math.random() * Math.PI * 2, px = m.x + Math.cos(a) * 0.6, pz = m.z + Math.sin(a) * 0.6;
        m.toa = mundo.parede(px, pz) || Math.hypot(px - h.x, pz - h.z) < 1.2 ? null : [px, pz];
      }
      const pertoDoHeroi = [h.x + (m.x - h.x) / dh * Math.min(dh, 1.4), h.z + (m.z - h.z) / dh * Math.min(dh, 1.4)];
      const [tx, tz] = recuo || (fraco ? pertoDoHeroi : corpo ? [alvo.x, alvo.z] : segue ? [h.x + (m.x - h.x) / dh * TM.perto, h.z + (m.z - h.z) / dh * TM.perto] : m.toa || [m.x, m.z]);
      const devagar = segue || corpo || recuo || fraco ? 1 : 0.3; // à toa, anda devagar
      const dx = tx - m.x, dz = tz - m.z, d = Math.hypot(dx, dz);
      let andou = 0;
      if (d > 0.15 && (recuo || fraco || !(dAlvo <= s.alcance * 0.85))) {
        const k = Math.min(d, TM.velocidade * devagar * (d > 4 ? 1.6 : 1) * dt), nx = m.x + dx / d * k, nz = m.z + dz / d * k;
        if (!mundo.parede(nx, nz)) { m.x = nx; m.z = nz; andou = k; }
      }
      if (Math.hypot(h.x - m.x, h.z - m.z) > 12) { const [vx, vz] = vagaDe(i); [m.x, m.z] = mundo.parede(vx, vz) ? [h.x, h.z] : [vx, vz]; } // ficou preso longe: aparece perto do herói
      if ((m.rec -= dt) <= 0 && dAlvo <= s.alcance && !(fraco && s.alcance < 3)) { // ataca (fraco, o de perto não briga)
        m.rec = s.cada; m.golpeT = 0; m.combo = (m.combo % 3) + 1; m.golpes = (m.golpes || 0) + 1;
        if (s.alcance < 3) { ferirMonstro(alvo, s.dano); som(m.d.classe === 'guardiao' ? 'maca' : 'espada', m, 0.5); }
        else { // flecha ou dardo, como os do herói
          const y = mundo.alturaEm(m.x, m.z) + 0.6, ux = (alvo.x - m.x) / dAlvo, uz = (alvo.z - m.z) / dAlvo, dy = (alvo.sprite.position.y - y) / dAlvo;
          const x0 = m.x + ux * 0.4, z0 = m.z + uz * 0.4, sp = m.d.classe === 'arqueiro' ? mundo.criarFlecha(x0, y, z0, ux, dy, uz) : mundo.magias.projetil('dardo', x0, y, z0);
          sp.position.y = y;
          projeteis.push({ s: sp, x: x0, y, z: z0, dx: ux, dy, dz: uz, v: 11, resta: s.alcance + 2, dano: s.dano });
          som(m.d.classe === 'arqueiro' ? 'flecha' : 'dardo', m, 0.5);
        }
      }
      if (s.cura && (m.cura -= dt) <= 0 && h.vida < vidaMax() * TM.curaAbaixo && !h.morto) { // o mago guarda a cura para quando o herói precisa
        m.cura = s.cura.cada;
        h.vida = Math.min(vidaMax(), h.vida + Math.round(vidaMax() * s.cura.fracao)); som('santuario', m, 0.3);
      }
      const bate = monstros.find((x) => x.vida > 0 && x.estado !== 'dorme' && Math.hypot(x.x - m.x, x.z - m.z) < (x.def?.alcance ?? 1.2) * (x.tamanho || 1) + 0.35);
      if (bate && (m.apanha -= dt) <= 0) { m.apanha = bate.def?.recarga ?? 1.5; m.d.vida = Math.max(0, m.d.vida - Math.max(1, Math.round((bate.dano || 10) * TM.apanha))); }
      if (m.d.vida <= 0) { // caiu: vai embora de vez
        fumaca(m.x, m.z, mundo.alturaEm(m.x, m.z) + 0.5); som('heroi-cai', m, 0.6); toast(`${m.d.nome} caiu e foi embora.`, 3);
        m.sprite.removeFromParent(); mercs.splice(i, 1); f.mercenarios.splice(f.mercenarios.indexOf(m.d), 1); salvar(true);
        continue;
      }
      const ang = alvo ? Math.atan2(alvo.x - m.x, -(alvo.z - m.z)) : andou && segue ? Math.atan2(dx, -dz) : Math.atan2(h.x - m.x, -(h.z - m.z)); // parado, olha para o herói
      m.sprite.rotation.y = Math.PI - ang;
      m.passo += dt; m.sprite.anda(m.passo, Math.min(1, andou / Math.max(dt, 0.001) / 3));
      if (m.golpeT >= 0) m.golpeT += dt;
      m.sprite.golpe(m.golpeT, m.combo);
      m.sprite.position.set(m.x, mundo.alturaEm(m.x, m.z), m.z);
      m.sprite.tingir(...mundo.luzEm(m.x, m.z));
    }
  };
  // ---------- a Luz do Caminho (Mago): o globo acima e à frente do herói ----------
  let luzOrbe = null;
  const passoLuz = (dt) => {
    const o = luzOrbe, s = Math.sin(h.angulo), c = Math.cos(h.angulo);
    o.x = h.x + s * 0.9; o.z = h.z - c * 0.9;
    o.s.position.set(o.x, h.y + 1.5 + Math.sin(performance.now() / 300) * 0.08, o.z);
    for (const m of monstros) {
      if (m.vida <= 0 || Math.hypot(m.x - o.x, m.z - o.z) > o.raio) continue;
      if (!m.chefe) m.lento = Math.max(m.lento || 0, 0.3); // ofuscados
      if (m.sumida > 0) { m.sumida = 0; m.sprite.visible = true; } // na luz, a sombra não some
    }
    if ((o.t -= dt) <= 0) { o.s.removeFromParent(); luzOrbe = null; }
  };
  /** A ajuda do pet, a cada d.cada segundos: cura e mana se faltar, ou um ataque no monstro acordado mais perto. */
  const ajudaPet = (dt) => {
    const d = pet.d;
    if ((pet.t -= dt) > 0) return;
    if (d.dano) {
      const alvo = monstros.filter((m) => m.vida > 0 && m.estado !== 'dorme' && !(m.sumida > 0) && Math.hypot(m.x - h.x, m.z - h.z) <= d.alcance)
        .sort((a, b) => Math.hypot(a.x - h.x, a.z - h.z) - Math.hypot(b.x - h.x, b.z - h.z))[0];
      if (!alvo) { pet.t = 0.3; return; }
      pet.t = d.cada;
      if (d.voa) { // de longe: uma bola de fogo do pet até o monstro
        const y = pet.corpo.position.y, dx = alvo.x - pet.x, dz = alvo.z - pet.z, n = Math.hypot(dx, dz) || 1;
        const s = mundo.criarSprite('bola-fogo', pet.x, pet.z); s.position.y = y;
        const dy = (alvo.sprite.position.y - y) / n;
        projeteis.push({ s, x: pet.x, y, z: pet.z, dx: dx / n, dy, dz: dz / n, v: 8, resta: d.alcance + 3, dano: danoBase() * d.dano * pet.k, fogo: true });
        som('dardo', pet, 0.5);
      } else { pet.x = alvo.x; pet.z = alvo.z; pet.pulo = 0.25; ferirMonstro(alvo, danoBase() * d.dano * pet.k); } // perto: pula e morde
      return;
    }
    const cura = Math.min(vidaMax() * (d.cura || 0) * pet.k, vidaMax() - h.vida), mana = Math.min(manaMax() * (d.mana || 0) * pet.k, manaMax() - h.mana);
    if (cura < 0.5 && mana < 0.5) { pet.t = 0.5; return; }
    pet.t = d.cada; h.vida += cura; h.mana += mana;
    som('santuario', pet, 0.3);
  };
  const atacar = (multiplica = 1) => {
    const a = classe.ataque, arma = classe.arma;
    // combo: apertar de novo logo depois do golpe puxa o próximo passo (cada um com dano, leque e alcance próprios)
    h.combo = h.comboT > 0 && h.combo > 0 ? (h.combo % GP.passos(arma)) + 1 : 1;
    const c = a.combo?.[h.combo - 1] || {}, tipo = c.tipo || a.tipo;
    const dano = danoBase() * multiplica * (c.dano ?? 1), alcance = c.alcance ?? a.alcance, abertura = c.abertura ?? a.abertura;
    h.golpe = 0; h.golpes++; h.invisivel = 0; // atacar acaba com o Passo Leve
    som(c.som || SOM_ATAQUE[a.tipo]);
    // o dano entra (e a flecha sai) quando a arma corta, não no aperto: a animação e o acerto batem
    const gp = GP.passo(arma, h.combo);
    h.pendente = { t: gp.dura * gp.corte, fn: () => {
      let acertou = false;
      if (tipo === 'arco') {
        for (const v of aFrente(alcance, abertura)) { golpeArma(v.m, dano); bater(v.m, c); acertou = true; }
        for (const p of objetosAFrente(alcance, abertura)) ferirObjeto(p.v, dano);
      } else if (tipo === 'golpe') {
        const v = aFrente(alcance, abertura)[0], p = objetosAFrente(alcance, abertura)[0];
        if (v) { golpeArma(v.m, dano); bater(v.m, c); acertou = true; } else if (p) ferirObjeto(p.v, dano);
      } else atirar(a.tipo, h.angulo, dano, { arma: true });
      if (acertou) { h.parada = 0.05; if (c.tremor) h.tremor = c.tremor; if (c.somAcerto) som(c.somAcerto); } // um instante parado no acerto: dá peso
    } };
    h.recAtaque = a.recarga * (c.recarga ?? 1) * Math.max(0.5, 1 - 0.02 * at().agi) * (h.furia > 0 ? hab('furia').rapido : 1) * (1 - eq().rapidez);
    h.comboT = h.recAtaque + GP.JANELA;
  };
  // ---------- habilidades: 5 por classe nos níveis 1, 3, 5, 7 e 9; o Mago tem 7 (tabelas: classes.*.habilidades) ----------
  const habs = classe.habilidades;
  const recHab = {}; // id -> segundos para poder de novo
  const liberada = (hb) => f.nivel >= hb.nivel;
  const atordoar = (m, s) => { if (m.vida > 0 && !m.chefe) { m.tonto = s; m.estado = 'vem'; } };
  const ferirEm = (x, z, raio, dano, fogo = false) => {
    for (const m of monstros) if (m.vida > 0 && Math.hypot(m.x - x, m.z - z) < raio + m.def.raio * m.tamanho) ferirMonstro(m, dano, fogo);
    for (const v of quebraveis) if (!v.quebrado && Math.hypot(v.x - x, v.z - z) < raio) ferirObjeto(v, dano);
  };
  const naFrente = () => aFrente(classe.ataque.alcance + 0.3, Math.max(0.6, classe.ataque.abertura ?? 0.6))[0]?.m;
  const HAB = {
    golpeForte: (hb) => { atacar(hb.multiplica); toast('Golpe Forte!', 0.8); },
    investida: (hb) => { // avança reto até a parede, e quem estiver no caminho leva o golpe e fica tonto
      const dx = Math.sin(h.angulo), dz = -Math.cos(h.angulo), pegou = new Set();
      for (let andou = 0; andou < hb.distancia; andou += 0.1) {
        if (!mundo.podeEstar(h.x + dx * 0.1, h.z + dz * 0.1, h.y)) break;
        h.x += dx * 0.1; h.z += dz * 0.1;
        for (const m of monstros) if (m.vida > 0 && Math.hypot(m.x - h.x, m.z - h.z) < m.def.raio * m.tamanho + 0.5) pegou.add(m);
      }
      h.y = mundo.apoioEm(h.x, h.z); casaHeroi = ''; h.golpe = 0; h.combo = 0;
      for (const m of pegou) { ferirMonstro(m, danoBase() * hb.multiplica); atordoar(m, hb.tonto); }
      som('esquiva'); toast('Investida!', 0.8);
    },
    furia: (hb) => { h.furia = hb.duracao; som('aviso-goblin'); toast(`Fúria! Mais dano e golpes rápidos por ${hb.duracao} s.`, 1.5); },
    giratorio: (hb) => { h.golpe = 0; h.combo = 0; h.golpes++; som('espada'); ferirEm(h.x, h.z, hb.raio, danoBase() * hb.multiplica); toast('Golpe Giratório!', 0.8); },
    golpeFinal: (hb) => {
      const m = naFrente();
      if (!m) { recHab[hb.id] = 0; toast('Não há ninguém na frente.', 1); return; }
      h.golpe = 0; h.combo = 0; h.golpes++; h.tremor = 0.25; som('maca'); ferirMonstro(m, danoBase() * hb.multiplica); toast('Golpe Final!', 0.8);
    },
    provocar: (hb) => {
      h.provoca = hb.duracao;
      for (const m of monstros) if (m.vida > 0 && Math.hypot(m.x - h.x, m.z - h.z) < hb.raio) { acordar(m); m.estado = m.estado === 'dorme' ? 'vem' : m.estado; }
      toast('Provocar! Venham!', 1);
      som('aviso-goblin');
    },
    bloqueio: (hb) => { h.bloqueio = hb.duracao; som('bloqueio'); toast('Bloqueio Perfeito!', 1); },
    muralha: (hb) => { h.muralha = hb.duracao; som('grade'); toast(`Muralha: metade do dano por ${hb.duracao} s.`, 1.5); },
    segundaChance: (hb) => { h.segunda = hb.duracao; som('santuario'); toast(`Segunda Chance: se cair nos próximos ${hb.duracao} s, levanta.`, 2); },
    golpeEscudo: (hb) => {
      const m = naFrente();
      if (!m) { recHab[hb.id] = 0; toast('Não há ninguém na frente.', 1); return; }
      h.golpe = 0; h.combo = 0; h.golpes++; som('bloqueio'); ferirMonstro(m, danoBase() * hb.multiplica); atordoar(m, hb.tonto); toast('Golpe de Escudo! Ficou tonto.', 1);
    },
    tiroDuplo: (hb) => { som('flecha'); const a = h.angulo; atirar('flecha', a - hb.abertura, danoBase()); atirar('flecha', a + hb.abertura, danoBase()); h.golpe = 0; h.combo = 0; },
    armadilha: (hb) => {
      armadilhas.push({ x: h.x, z: h.z, t: hb.dura, hb, s: mundo.criarObjeto('armadilha', h.x, h.z) });
      som('grade'); toast('Armadilha no chão.', 1);
    },
    veneno: (hb) => { som('flecha'); atirar('flecha', h.angulo, danoBase(), { veneno: hb }); h.golpe = 0; h.combo = 0; h.golpes++; },
    passoLeve: (hb) => {
      h.invisivel = hb.duracao;
      for (const m of monstros) if (m.vida > 0 && !m.chefe) m.estado = 'dorme';
      som('esquiva'); toast('Passo Leve: os monstros não te veem até você atacar.', 2);
    },
    chuva: (hb) => {
      const x = h.x + Math.sin(h.angulo) * hb.longe, z = h.z - Math.cos(h.angulo) * hb.longe, y = mundo.alturaEm(x, z);
      for (let i = 0; i < 9; i++) {
        const px = x + (Math.random() - 0.5) * hb.raio * 1.6, pz = z + (Math.random() - 0.5) * hb.raio * 1.6, py = y + 3 + Math.random();
        projeteis.push({ s: mundo.criarFlecha(px, py, pz, 0, -1, 0), x: px, y: py, z: pz, dx: 0, dy: -1, dz: 0, v: 9, resta: 6, dano: 0, visual: true });
      }
      setTimeout(() => ferirEm(x, z, hb.raio, danoBase() * hb.multiplica), 350);
      som('flecha'); h.golpe = 0; h.combo = 0; h.golpes++; toast('Chuva de Flechas!', 0.8);
    },
    cura: (hb) => { const c = Math.round(porNivel(hb.cura, at().int)); h.vida = Math.min(vidaMax(), h.vida + c); toast(`Cura: +${c} de vida`, 1); som('santuario'); mundo.magias.curar(h.x, h.y, h.z); },
    curaGrupo: (hb) => { // a vida de cada amigo está no aparelho dele: a cura vai pelo servidor
      const c = Math.round(porNivel(hb.cura, at().int)), perto = [...amigos.values()].filter((a) => a.vida > 0 && Math.hypot(a.x - h.x, a.z - h.z) <= hb.raio);
      h.vida = Math.min(vidaMax(), h.vida + c);
      for (const a of perto) { eventos.push({ curar: a.id, valor: c }); mundo.magias.curar(a.x, mundo.alturaEm(a.x, a.z), a.z, CORES_MAGIA.curaGrupo); }
      mundo.magias.curar(h.x, h.y, h.z, CORES_MAGIA.curaGrupo); mundo.magias.anel(h.x, h.y, h.z, CORES_MAGIA.curaGrupo, hb.raio, 0.7);
      if (perto.length) sincronizar();
      toast(perto.length ? `Cura em Grupo: +${c} de vida em você e em ${perto.length} amigo(s).` : `Cura em Grupo: +${c} de vida (nenhum amigo perto).`, 1.5); som('santuario');
    },
    dardoVeneno: (hb) => { som('dardo'); atirar('dardo', h.angulo, danoBase(), { veneno: hb }); h.golpe = 0; h.combo = 0; h.golpes++; },
    lentidao: (hb) => {
      const alvos = aFrente(hb.alcance, hb.abertura);
      for (const v of alvos) { v.m.lento = hb.duracao; acordar(v.m); mundo.magias.anel(v.m.x, mundo.alturaEm(v.m.x, v.m.z), v.m.z, CORES_MAGIA.lentidao, 0.8); }
      for (let i = 0; i < 70; i++) { // a onda de frio, no leque da magia
        const a = h.angulo + (Math.random() - 0.5) * 2 * hb.abertura, vel = hb.alcance * (1.4 + Math.random());
        mundo.magias.faisca(h.x + Math.sin(a) * 0.5, h.y + 0.2 + Math.random() * 0.5, h.z - Math.cos(a) * 0.5, Math.sin(a) * vel, 0, -Math.cos(a) * vel, CORES_MAGIA.lentidao[i % 2], 0.07, 0.7, 0, 2);
      }
      som('dardo'); toast(alvos.length ? `Lentidão em ${alvos.length} monstro(s).` : 'A Lentidão não pegou ninguém.', 1);
    },
    bolaFogo: (hb) => { som('dardo'); atirar('bola-fogo', h.angulo, danoBase() * hb.multiplica, { explode: hb.raio, fogo: true }); h.golpe = 0; h.combo = 0; h.golpes++; },
    escudoArcano: (hb) => { h.escudoArcano = Math.round(porNivel(hb.absorve, at().int)); h.escudoArcanoT = hb.duracao; som('santuario'); toast(`Escudo Arcano: segura ${h.escudoArcano} de dano.`, 1.5);
      mundo.magias.anel(h.x, h.y, h.z, CORES_MAGIA.escudoArcano, 1.3); mundo.magias.orbitar(() => [h.x, h.y, h.z], CORES_MAGIA.escudoArcano, () => h.escudoArcano > 0 && !(h.morto > 0)); },
    luzCaminho: (hb) => { // o globo de luz: segue o Mago, cega os monstros perto e deixa a Rainha Aranha tonta
      luzOrbe?.s.removeFromParent();
      luzOrbe = { t: hb.duracao, raio: hb.raio, x: h.x, z: h.z, s: mundo.criarSprite('luz-orbe', h.x, h.z) };
      mundo.magias.rastro(luzOrbe.s, CORES_MAGIA.luzCaminho); mundo.magias.anel(h.x, h.y, h.z, CORES_MAGIA.luzCaminho, 2.5);
      som('santuario'); toast('Luz do Caminho!', 1.2);
    },
    relampago: (hb) => {
      let m = aFrente(hb.alcance, 0.5)[0]?.m;
      if (!m) { recHab[hb.id] = 0; h.mana += hb.mana; toast('Nenhum monstro à frente.', 1); return; }
      const pegos = new Set(), caminho = [[h.x + Math.sin(h.angulo) * 0.6 + Math.cos(h.angulo) * 0.25, h.y + olho - 0.15, h.z - Math.cos(h.angulo) * 0.6 + Math.sin(h.angulo) * 0.25]];
      let dano = danoBase() * hb.multiplica;
      for (let i = 0; m && i <= hb.saltos; i++) {
        pegos.add(m); caminho.push([m.x, m.sprite.position.y, m.z]); ferirMonstro(m, dano);
        dano *= hb.cai;
        const de = m;
        m = monstros.filter((o) => o.vida > 0 && !pegos.has(o) && Math.hypot(o.x - de.x, o.z - de.z) < hb.salto).sort((a, b) => Math.hypot(a.x - de.x, a.z - de.z) - Math.hypot(b.x - de.x, b.z - de.z))[0];
      }
      mundo.magias.raio(caminho);
      som('dardo'); h.golpe = 0; h.combo = 0; h.golpes++; toast(`Relâmpago! Pegou ${pegos.size}.`, 1);
    },
  };
  // melhorada (nome com +) 10 níveis depois de liberar: mais dano e cura, dura mais, raio maior, recarga menor
  const MH = TH.melhora;
  const melhorada = (hb) => !!MH && f.nivel >= hb.nivel + MH.niveis;
  const forte = (hb) => {
    if (!melhorada(hb)) return hb;
    const o = { ...hb, nome: hb.nome + '+', recarga: hb.recarga * MH.recarga };
    for (const k of ['multiplica', 'porSegundo']) if (o[k]) o[k] *= MH.mais;
    for (const k of ['cura', 'absorve']) if (o[k]) o[k] = o[k].map((v) => v * MH.mais);
    for (const k of ['duracao', 'tonto']) if (o[k]) o[k] *= MH.dura;
    for (const k of ['raio', 'alcance', 'distancia']) if (o[k]) o[k] *= MH.raio;
    return o;
  };
  const hab = (id) => forte(habs.find((x) => x.id === id) || { nivel: 99 });
  const armadilhas = [];
  const usarHabilidade = (i) => {
    const hb = habs[i] && forte(habs[i]);
    if (!hb) return;
    if (!liberada(hb)) { toast(`${hb.nome} libera no nível ${hb.nivel}.`, 1.2); return; }
    if ((recHab[hb.id] || 0) > 0) return;
    if (h.mana < hb.mana) { toast('Sem mana.', 1); return; }
    h.mana -= hb.mana; recHab[hb.id] = hb.recarga;
    HAB[hb.id]?.(hb);
    if (recHab[hb.id] > 0) h.lancou = { id: hb.id, n: (h.lancou?.n ?? 0) + 1 }; // sem alvo, a habilidade zera a recarga e não sai
  };

  // ---------- objetos da ala: baús, chaves, portas, passagens, santuários, pergaminhos ----------
  const objetos = mundo.objetos;
  // armadilhas de espinhos (Ato 2): cada uma no seu tempo do ciclo (pela casa, igual em todo aparelho)
  const espinhos = objetos.filter((v) => v.o.tipo === 'armadilha').map((v) => ({ v, fase: hash(chaveAla(v.o)) * T.armadilha.ciclo, y: v.sprite.position.y, alto: v.sprite.scale.y, acertou: false }));
  let relogioEspinhos = 0;
  // o enxame (Formigueiro, Ato 2): a sala com enxame=N solta N monstros (enxameDe=, formiga se não disser) de uma vez, na primeira
  // vez que o herói entra nela. São deste aparelho (não vão ao servidor), como os ajudantes dos chefes.
  const temEnxame = ala.salas.some((s) => s.props?.enxame);
  let enxameSolto = false;
  const passoEnxame = () => {
    const s = mundo.salaDe(...casaDe(h.x, h.z));
    if (!s?.props?.enxame) return;
    enxameSolto = true;
    const n = Math.min(60, parseInt(s.props.enxame, 10) || 0), tipo = T.monstros[s.props.enxameDe] ? s.props.enxameDe : 'formiga';
    let feitos = 0;
    for (let i = 0; i < n * 6 && feitos < n; i++) {
      const x = s.x + 0.5 + Math.random() * (s.l - 1), z = s.y + 0.5 + Math.random() * (s.a - 1);
      if (Math.hypot(x - h.x, z - h.z) < 3 || !mundo.andavelMonstro(...casaDe(x, z))) continue;
      const m = criarMonstro(tipo, T.monstros[tipo], nivelAla, x, z, { tamanho: 0.9 + Math.random() * 0.2 });
      m.estado = 'vem'; feitos++;
    }
    toast(`As paredes se mexeram: um enxame de ${feitos} formigas!`, 3); som('dividir'); h.tremor = 0.3;
  };
  const passoEspinhos = (dt) => {
    const a = T.armadilha, [hx, hz] = casaDe(h.x, h.z);
    relogioEspinhos += dt;
    for (const e of espinhos) {
      const k = (relogioEspinhos + e.fase) % a.ciclo, em = k < a.sobe, treme = k > a.ciclo - a.aviso;
      e.v.sprite.position.y = em ? e.y : e.y - e.alto * 0.7;
      e.v.sprite.position.x = e.v.x + (treme ? (Math.random() - 0.5) * 0.06 : 0);
      if (!em) { e.acertou = false; continue; }
      if (!e.acertou && !h.noAr && hx === Math.floor(e.v.o.x) && hz === Math.floor(e.v.o.y)) {
        e.acertou = true; ferirHeroi(porNivel(a.dano, nivelAla), { x: e.v.x, z: e.v.z, vida: 0 }); toast('Espinhos!', 0.8);
      }
    }
  };
  const portas = ala.objetos.filter((o) => o.tipo === 'porta');
  const nomeAbertura = (x, y) => `${ala.numero}:${x},${y}`;
  const alaLiberada = () => !!gDef && G.guardioes.includes(guardiaoObj.nome);
  /** A estátua volta a ser gente: com vira=, vira o morador escrito na ala (outro objeto); sem, um morador que fala. */
  const virarGente = (v) => {
    if (v.o.props.vira) { v.sprite.visible = false; return; }
    const n = [...v.o.nome].reduce((t, c) => t + c.charCodeAt(0), 0);
    mundo.trocar(v, 'morador', CORES_MORADOR[n % CORES_MORADOR.length]);
  };
  const tem = (k) => (/^frag\d$/.test(k) ? f.fragmentos.includes(+k.slice(4)) : f.chaves.includes(k)); // fragN: o fragmento N da Pedra
  const abrirDoGrupo = () => { for (const k of G.abertas) { const [n, xy] = k.split(':'); if (+n === ala.numero) mundo.abrir(...xy.split(',').map(Number)); } casaHeroi = ''; };
  abrirDoGrupo();
  for (const v of objetos) {
    if (v.o.tipo === 'bau' && G.baus.includes(chaveAla(v.o))) mundo.trocar(v, 'bau-aberto');
    if (v.o.tipo === 'chave' && f.chaves.includes(v.o.nome)) v.sprite.visible = false;
    // depois=<guardião>: o morador só aparece quando o grupo vence aquele Guardião (o avô do Pipo, na Vila)
    if (v.o.props.depois && !G.guardioes.includes(v.o.props.depois)) v.sprite.visible = false;
    // hora=noite: só aparece nessa hora da Vila (a Mercadora Noturna); o brinquedo já achado some (marco 21)
    if (v.o.props.hora && v.o.props.hora !== ala.info.hora) v.sprite.visible = false;
    if (v.o.tipo === 'brinquedo' && f.achados.includes(chaveAla(v.o))) v.sprite.visible = false;
    if (v.o.tipo === 'estatua' && alaLiberada()) virarGente(v); // voltou a ser gente
  }
  let sacoSprite = null;
  const mostrarSaco = () => {
    sacoSprite?.removeFromParent(); sacoSprite = null;
    if (f.saco && f.saco.ala === ala.numero) sacoSprite = mundo.criarObjeto('saco', f.saco.x, f.saco.z);
  };
  mostrarSaco();

  // ---------- o que quebra (tabelas.quebraveis): do grupo, volta junto com os monstros ----------
  const quebraveis = objetos.filter((v) => v.o.tipo === 'decor' && T.quebraveis[v.o.nome] && !v.o.flags.includes('unico'));
  for (const v of quebraveis) v.vida = T.quebraveis[v.o.nome].vida;
  const quebreiAgora = new Map(); // chave -> quando: vale como quebrada até o servidor confirmar
  const mostrarQuebrado = (v, quebrado) => {
    if (!!v.quebrado === quebrado) return;
    v.quebrado = quebrado;
    const resto = T.quebraveis[v.o.nome].resto;
    v.sprite.visible = !quebrado;
    if (resto && !v.resto) v.resto = mundo.criarObjeto(resto, v.x, v.z);
    if (v.resto) v.resto.visible = quebrado;
    if (!quebrado) v.vida = T.quebraveis[v.o.nome].vida;
    if (OCUPA_QUEBRAVEL.has(v.o.nome)) mundo.ocupar(Math.floor(v.x), Math.floor(v.z), !quebrado);
  };
  const OCUPA_QUEBRAVEL = new Set(quebraveis.filter((v) => mundo.ocupa(Math.floor(v.x), Math.floor(v.z))).map((v) => v.o.nome));
  const aplicarQuebrados = () => {
    const agora = performance.now();
    for (const [k, t] of quebreiAgora) if (agora - t > 4000) quebreiAgora.delete(k);
    for (const v of quebraveis) { const k = chaveAla(v.o); mostrarQuebrado(v, G.quebrados.includes(k) || quebreiAgora.has(k)); }
  };
  aplicarQuebrados();
  const ferirObjeto = (v, valor) => {
    if (v.quebrado) return;
    v.vida -= Math.max(1, Math.round(valor));
    som('acerto', v);
    if (v.vida > 0) { v.sprite.position.y += 0.03; setTimeout(() => { v.sprite.position.y -= 0.03; }, 80); return; } // treme
    const k = chaveAla(v.o), q = T.quebrar;
    fumaca(v.x, v.z, v.sprite.position.y);
    som('quebrar', v);
    quebreiAgora.set(k, performance.now());
    mostrarQuebrado(v, true);
    casaHeroi = '';
    // o que cai de dentro: sempre o mesmo para a mesma coisa (até ela renascer)
    const ouro = hash(k + 'o') < q.ouroChance ? Math.round(q.ouro[0] + (q.ouro[1] - q.ouro[0]) * hash(k + 'q')) : 0;
    const pocao = hash(k + 'p') < q.pocaoChance;
    if (pocao) f.pocoes++;
    eventos.push({ quebrar: k, ...(ouro ? { ouro } : {}) }); sincronizar();
    contar('quebrar');
    if (ouro || pocao) { som(ouro ? 'ouro' : 'pocao'); toast([ouro && `+${ouro} ouro para todos`, pocao && 'Achou uma poção!'].filter(Boolean).join(' · '), 1.2); }
  };
  /** Decorações inteiras à frente do herói, como aFrente faz com os monstros. */
  const objetosAFrente = (alcance, abertura) => quebraveis.filter((v) => !v.quebrado).map((v) => {
    const dx = v.x - h.x, dz = v.z - h.z;
    return { v, d: Math.hypot(dx, dz), a: Math.abs(angDif(Math.atan2(dx, -dz) - h.angulo)) };
  }).filter((p) => p.d <= alcance + 0.3 && (p.a <= abertura || p.d < 0.6)).sort((p, q) => p.a - q.a);

  const abrirPorta = (x, y) => { mundo.abrir(x, y); doGrupo('abertas', nomeAbertura(x, y), { abrir: nomeAbertura(x, y) }); casaHeroi = ''; };
  /** O objeto usável mais perto, até 1,5 casa (Usar age nele; o painel mostra o nome no botão USAR). */
  const objetoPerto = () => {
    let melhor = null, dMelhor = 1.5;
    for (const v of objetos) { const d = Math.hypot(v.x - h.x, v.z - h.z); if (d < dMelhor && v.sprite.visible && (ACAO_USAR[v.o.tipo] || v.o.nome === 'tochao')) { melhor = v; dMelhor = d; } }
    return melhor;
  };
  // ---------- a casa do grupo (marcos 31 e 32) e a pescaria no lago da Vila (marco 30) ----------
  if (!f.peixes || Array.isArray(f.peixes)) f.peixes = {}; // o caderno de pesca: o maior de cada espécie, em cm (o PHP devolve [] vazio)
  G.casa ||= {}; G.recordes ||= {};
  const casa = criarCasa({ mundo, ala, T, G, f, novoPet });
  /** Troca o pet que anda com o herói (null: nenhum). Quem estava vai para o quintal da casa. */
  const levarPet = (id) => {
    const antes = f.pet;
    f.pet = id; trocarPet(); casa?.atualizar(); salvar(true);
    const foi = antes && antes !== id ? ` ${T.pets[antes].nome} foi para o quintal.` : '';
    return id ? `${T.pets[id].nome} vai com você.${foi}` : 'O pet foi para o quintal da Casa dos Heróis.';
  };
  let cantoAberto = null; // o canto de móvel da conversa aberta (vila.movel)
  let pesca = null, boia = null, linha = null;
  const pontaVara = Object.assign(new THREE.Vector3(), { ok: false }); // a ponta da vara desenhada na tela, posta por app.js (em 1ª pessoa)
  /** A água do lago logo à frente do herói (casa '~' numa sala com `pesca`), ou null. */
  const aguaAFrente = () => {
    for (const d of [0.9, 1.6]) {
      const [x, z] = casaDe(h.x + Math.sin(h.angulo) * d, h.z - Math.cos(h.angulo) * d);
      if (mundo.casa(x, z) === '~' && mundo.props(x, z).pesca) return [x, z];
    }
    return null;
  };
  /** Lança a linha: a boia cai a ~3 casas, se lá for água do lago (senão, na água achada), e a linha vai da vara até ela. */
  const lancar = ([x, z]) => {
    const longe = [2.8, 2.2].map((d) => [h.x + Math.sin(h.angulo) * d, h.z - Math.cos(h.angulo) * d]).find(([bx, bz]) => { const [cx2, cz] = casaDe(bx, bz); return mundo.casa(cx2, cz) === '~' && mundo.props(cx2, cz).pesca; });
    const [px, pz] = longe || [x + 0.5, z + 0.5];
    h.olhar = Math.min(h.olhar, -0.3); // olha para a boia
    pesca = criarPesca(T.pesca, horaDe(T.dia) === 'noite');
    boia = mundo.criarObjeto('boia', px, pz);
    boia.userData.y = boia.position.y = -0.1; // meio dentro d'água (a água fica a -0,15)
    linha = new THREE.Line(new THREE.BufferGeometry().setFromPoints([boia.position, boia.position]), new THREE.LineBasicMaterial({ color: '#E8ECF2' }));
    mundo.cena.add(linha);
    som('esquiva'); toast('Linha na água! Quando a boia afundar, aperte ATACAR.', 2.5);
  };
  const recolher = (texto) => {
    boia?.removeFromParent(); linha?.removeFromParent(); pesca = boia = linha = null;
    if (texto) toast(texto, 3);
  };
  /** O peixe pula da água até o herói. */
  let voo = null;
  const fisgado = () => {
    const vem = pesca.vem, de = boia.position.clone();
    voo?.s.removeFromParent();
    voo = { s: mundo.criarObjeto(vem.peixe || vem.tralha, de.x, de.z), de, t: 0 };
    pegou(vem);
  };
  const passoVoo = (dt) => {
    voo.t += dt / 0.7;
    if (voo.t >= 1) { voo.s.removeFromParent(); voo = null; return; }
    const k = voo.t;
    voo.s.position.set(voo.de.x + (h.x - voo.de.x) * k * 0.8, voo.de.y + (h.y + 0.4 - voo.de.y) * k + Math.sin(k * Math.PI) * 0.9, voo.de.z + (h.z - voo.de.z) * k * 0.8);
  };
  /** O que veio no anzol: a tralha é só a piada; o peixe vira ouro no servidor (Mundo::peixe), que guarda o recorde do grupo. */
  const pegou = (vem) => {
    recolher();
    const d = vem.tralha ? T.pesca.tralhas[vem.tralha] : T.pesca.peixes[vem.peixe], um = d.artigo === 'a' ? 'uma' : 'um';
    if (vem.tralha) { toast(`Pescou ${um} ${d.nome}! ${d.texto}`, 4); som('bau'); }
    else {
      const maior = vem.tamanho > (f.peixes[vem.peixe] || 0);
      if (maior) { f.peixes[vem.peixe] = vem.tamanho; salvar(true); }
      toast(`Pescou ${um} ${d.nome} de ${vem.tamanho} cm! Vendido por ${precoPeixe(T.pesca, vem.peixe, vem.tamanho)} ouro.${maior ? ' O seu maior!' : ''}`, 3.5); som('ouro');
    }
    efeitos.servidor?.('peixe', { peixe: vem.peixe || vem.tralha, tamanho: vem.tamanho })
      .then((r) => { ouro = r.ouro; G.recordes = r.recordes; casa?.atualizar(); if (r.recorde) setTimeout(() => { toast(`Recorde do grupo: ${d.nome} de ${vem.tamanho} cm! Vai para o aquário da casa.`, 3); som('nivel'); }, 2500); })
      .catch((e) => toast(`Não deu para guardar o peixe: ${e.message || 'sem conexão'}`, 3));
  };
  /** Um quadro da pescada: andar recolhe a linha; a boia balança e afunda quando morde; a linha vai da ponta da vara até a boia. */
  const passoPesca = (dt, c) => {
    if (Math.hypot(c.frente, c.lado) > 0.05 || c.esquiva || c.pular) { recolher('Você recolheu a linha.'); return; }
    const fim = pesca.passo(dt, c.atacar), e = pesca.estado, t = performance.now() / 1000;
    if (e === 'fisgou' && !pesca.avisou) { pesca.avisou = true; som('aviso-gosma'); navigator.vibrate?.(80); }
    if (!boia) return;
    boia.position.y = boia.userData.y + (e === 'fisgou' ? -0.1 : Math.sin(t * 3) * 0.015);
    const s = Math.sin(h.angulo), co = Math.cos(h.angulo);
    linha.geometry.setFromPoints([pontaVara.ok ? pontaVara : new THREE.Vector3(h.x + s * 0.4 + co * 0.25, h.y + 0.6, h.z - co * 0.4 + s * 0.25), boia.position]);
    if (fim === 'escapou') recolher('O peixe escapou! Aperte ATACAR logo depois do "!".');
    else if (fim === 'pegou') fisgado();
  };

  // ---------- levantar o amigo caído (marco 20): Usar perto dele e ficar junto uns segundos ----------
  let levantando = null;
  const caidoPerto = () => [...amigos.values()].find((a) => a.vida <= 0 && Math.hypot(a.x - h.x, a.z - h.z) < T.reviver.perto);
  const levantar = (dt) => {
    const a = levantando && amigos.get(levantando.id);
    if (!a || a.vida > 0 || Math.hypot(a.x - h.x, a.z - h.z) > T.reviver.perto + 0.6) { if (levantando && a?.vida <= 0) toast('Ficou longe: não deu para levantar.', 1.5); levantando = null; return; }
    if ((levantando.t -= dt) > 0) return;
    eventos.push({ reviver: a.id }); sincronizar(); som('santuario'); toast(`Você levantou ${a.nome}!`, 2);
    levantando = null;
  };
  // ---------- Arena dos Desafios ----------
  const portal = ala.objetos.find((o) => o.tipo === 'portal');
  const golpesArena = naArena ? golpes({ THREE, mundo }) : null;
  let confirmaSaida = 0;
  const sairDaArena = () => {
    if (saindo || assistindo) return;
    saindo = true; sairT = 0;
    const [x, y] = String(portal.props.chegada).split(',').map(Number);
    efeitos.viajar?.(+portal.props.ala, x + 0.5, y + 0.5, OLHA[portal.props.olha] ?? 0);
    setTimeout(() => { saindo = false; }, 5000); // se a viagem falhar (rede), dá para tentar de novo
  };
  const tirarMonstro = (m) => { m.sprite.removeFromParent(); monstros.splice(monstros.indexOf(m), 1); };
  const nasceArena = (v) => {
    const chefe = v.chefe, def = chefe ? defChefe(T, v.tipo) : { ...T.monstros[v.tipo], disfarce: undefined };
    const m = criarMonstro(v.tipo, def, v.nivel, v.x, v.z, { vida: v.vida, dano: v.dano, tamanho: chefe ? T.arena.chefe.tamanho : 1 });
    Object.assign(m, { id: v.id, origem: [v.x, v.z], estado: 'vem', enviado: { x: v.x, z: v.z, vida: v.vida }, arenaChefe: chefe, golpeT: T.arena.chefe.golpe.cada });
    fumaca(v.x, v.z, m.sprite.position.y);
  };
  /** O que o servidor diz da arena: cria os monstros soltos, tira os que saíram e anuncia a onda. */
  const receberArena = (a, noServidor) => {
    arenaAgora = a;
    if (!naArena) { // na Vila: avisa quando um amigo abre um desafio
      if (a && a.rodada !== arenaRodada && ala.numero === 0 && a.dono !== dados.nome) toast(`${a.dono} abriu um desafio na arena! Fale com o organizador para entrar.`, 4);
      arenaRodada = a?.rodada ?? arenaRodada;
      return;
    }
    if (!a) { // acabou: ninguém ficou de pé, ou o grupo saiu
      for (const m of [...monstros]) tirarMonstro(m);
      golpesArena.limpar();
      if (h.morto <= 0 && !saindo && sairT <= 0) { toast('O desafio acabou.', 2); sairT = 1.5; } // caído, sai pela contagem
      return;
    }
    if (a.rodada !== arenaRodada) { // um desafio novo, comigo ainda aqui dentro
      arenaRodada = a.rodada; ondaVista = 0;
      for (const v of objetos) if (v.o.tipo === 'portal') mundo.trocar(v, 'portal');
    }
    const lista = new Map((a.lista || []).map((v) => [v.id, v]));
    for (const m of [...monstros]) if (!lista.has(m.id)) { // da onda de antes: se caiu pela mão de um amigo, conta o XP
      if (m.vida > 0) { sumir(m); premiar(m, false); }
      tirarMonstro(m);
    }
    const ja = new Set(monstros.map((m) => m.id));
    const caidos = new Set(noServidor.filter((s) => s.vida <= 0).map((s) => s.id)); // caíram antes de eu chegar: nem nascem
    for (const v of lista.values()) if (!ja.has(v.id) && !caidos.has(v.id) && (v.chefe ? T.guardioes[v.tipo] : T.monstros[v.tipo])) nasceArena(v);
    if (a.onda > ondaVista) {
      ondaVista = a.onda; som('santuario');
      toast(a.onda === 1 ? `Onda 1 de ${a.total}!` : a.onda === a.total ? `Onda ${a.onda - 1} vencida! Última onda!` : `Onda ${a.onda - 1} vencida! Onda ${a.onda} de ${a.total}!`, 2.5);
    }
    if (a.estado === 'vencida' && ondaVista <= a.total) {
      ondaVista = a.total + 1; som('nivel'); golpesArena.limpar();
      toast('Desafio vencido! Toque no Cristal de Volta.', 5);
      for (const v of objetos) if (v.o.tipo === 'portal') mundo.trocar(v, 'portal-aceso');
    }
  };
  const usar = () => {
    const caido = caidoPerto();
    if (caido && !levantando) { levantando = { id: caido.id, t: T.reviver.tempo }; toast(`Levantando ${caido.nome}… fique perto.`, T.reviver.tempo); return; }
    const solto = casa?.petOlhado(h); // antes do mercenário, que segue colado no herói
    if (solto) { toast(levarPet(solto.id), 2.5); return; }
    if (mercPerto() && !objetoPerto()) { efeitos.balcao?.('mercenario', 'Às ordens, chefe!'); return; } // conversar com o mercenário
    if (pesca) { if (pesca.fisgar()) fisgado(); else recolher('Você recolheu a linha.'); return; } // Usar também puxa na hora certa
    const canto = casa?.cantoPerto(h);
    if (canto) { cantoAberto = canto; efeitos.balcao?.('movel'); return; }
    const agua = aguaAFrente();
    if (agua) { lancar(agua); return; }
    const melhor = objetoPerto();
    if (melhor) {
      const o = melhor.o;
      if (o.tipo === 'bau') {
        const k = chaveAla(o);
        if (G.baus.includes(k)) { toast('Este baú já foi aberto.', 1.2); return; }
        const faixa = T.baus[o.flags[0]] || T.baus.comum, r = hash(k);
        const ouroBau = Math.round(faixa[0] + (faixa[1] - faixa[0]) * r), pocao = hash(k + 'p') < T.baus.pocaoChance;
        G.baus.push(k); eventos.push({ bau: k, ouro: ouroBau }); sincronizar(); som('bau'); // o baú é do grupo: o ouro vai para todos
        if (pocao) f.pocoes++;
        const tipoBau = o.flags[0] || 'comum';
        if (Math.random() < (T.itens.chanceBau[tipoBau] ?? 0.5)) ganharItem(I.itemQueCai(T, dados.classe, nivelAla + (T.itens.bauMelhor[tipoBau] ?? 0), sorteios(), T.itens.bauMelhor[tipoBau] ?? 0));
        mundo.trocar(melhor, 'bau-aberto');
        toast(`Baú: +${ouroBau} ouro para todos${pocao ? ' e uma poção' : ''}${o.props.chave ? ` e ${aChave(o.props.chave)}` : ''}`, 2);
        if (tipoBau === 'segredo') { // marco 16: quantos segredos da ala o grupo já achou
          const todos = ala.objetos.filter((b) => b.tipo === 'bau' && b.flags[0] === 'segredo');
          setTimeout(() => toast(`Segredo achado! ${todos.filter((b) => G.baus.includes(chaveAla(b))).length} de ${todos.length} nesta ala.`, 2.5), 2100);
        }
        if (o.props.chave && !f.chaves.includes(o.props.chave)) f.chaves.push(o.props.chave);
        salvar(true);
      }
      if (o.tipo === 'pergaminho') {
        toast(`Pergaminho: "${o.props.texto}"`, 5);
        if (!f.lidos.includes(chaveAla(o))) { f.lidos.push(chaveAla(o)); missaoConta('pergaminho'); salvar(true); } // marco 21: a missão da Dora
      }
      if (o.tipo === 'brinquedo' && !f.achados.includes(chaveAla(o))) { // marco 21: os brinquedos do Pipo
        f.achados.push(chaveAla(o)); melhor.sprite.visible = false; som('chave');
        toast(`Achou um brinquedo do Pipo (${o.nome})! ${f.achados.length} de 4.`, 2.5);
        missaoConta('brinquedo'); salvar(true);
      }
      if (o.tipo === 'estatua' && alaLiberada()) toast(`Morador: "${FALA_MORADOR[o.nome] || 'Obrigado! Eu nem lembro quanto tempo fiquei de pedra.'}"`, 3.5);
      else if (o.tipo === 'estatua') toast(`Um morador virou pedra (${o.nome.replace(/-/g, ' ')}). Quando a ala for liberada, ele volta.`, 3);
      if (o.tipo === 'santuario') efeitos.balcao?.('santuario');
      if (o.tipo === 'portal') {
        if (arenaAgora?.estado === 'vencida' || performance.now() < confirmaSaida) sairDaArena();
        else { confirmaSaida = performance.now() + 3000; toast('Sair? O desafio acaba para você. Usar de novo para confirmar.', 3); }
      }
      if (o.tipo === 'npc') efeitos.balcao?.(o.nome, o.props.fala);
      if (o.nome === 'tochao') { // as tochas da Toca: acesas, deixam a Rainha tonta (a luz é de cada aparelho, como a luta)
        const t = tochas.find((t) => Math.floor(t.x) === Math.floor(o.x) && Math.floor(t.z) === Math.floor(o.y));
        if (t.acesa) { toast('Já está acesa.', 1); return; }
        t.acesa = true; mundo.trocar(melhor, 'braseiro'); som('forno', t);
        toast('Tocha acesa! Atraia a Rainha para perto dela.', 2.5);
      }
      if (o.tipo === 'alavanca') {
        // a alavanca puxada fica no grupo; o alvo (passagem ou grade) só abre quando todas as que apontam para ele foram puxadas
        const [ax, ay] = String(o.props.abre).split(',').map(Number), k = nomeAbertura(o.x, o.y);
        if (G.abertas.includes(k) || G.abertas.includes(nomeAbertura(ax, ay))) { toast(o.props.desenho ? 'Já está acesa.' : 'A alavanca já foi puxada.', 1.5); return; }
        doGrupo('abertas', k, { abrir: k }); som('passagem');
        if (o.props.desenho) mundo.trocar(melhor, 'braseiro');
        const faltam = ala.objetos.filter((a) => a.tipo === 'alavanca' && a.props.abre === o.props.abre && !G.abertas.includes(nomeAbertura(a.x, a.y))).length;
        if (!faltam) { abrirPorta(ax, ay); toast(o.props.texto || 'Algo se abriu longe daqui…', 3); }
        else toast(`Uma alavanca puxada. Falta${faltam > 1 ? 'm' : ''} ${faltam}.`, 2.5);
      }
      return;
    }
    // passagem secreta ou portão à frente
    const fx = Math.floor(h.x + Math.sin(h.angulo) * 0.9), fz = Math.floor(h.z - Math.cos(h.angulo) * 0.9);
    for (const [x, y] of [[fx, fz], ...VIZ8.slice(0, 4).map(([dx, dy]) => [Math.floor(h.x) + dx, Math.floor(h.z) + dy])]) {
      const c = mundo.casa(x, y);
      const daAlavanca = ala.objetos.some((o) => o.tipo === 'alavanca' && o.props.abre === `${x},${y}`);
      if (c === 'S' && daAlavanca && !G.abertas.includes(nomeAbertura(x, y))) { toast('Tem algo atrás, mas não abre daqui.', 1.5); return; }
      if (c === 'S' && !G.abertas.includes(nomeAbertura(x, y))) { abrirPorta(x, y); toast('Uma passagem secreta!', 2); som('passagem'); return; }
      if (c === 'K' && !G.abertas.includes(nomeAbertura(x, y))) {
        const porta = portas.find((o) => o.x === x && o.y === y);
        const precisa = (porta?.props.chave || '').split('+').filter((k) => !tem(k));
        if (precisa.length && precisa.every((k) => k.startsWith('frag'))) { toast(`Fechado. Os 5 pedestais esperam os fragmentos da Pedra da Aurora: faltam ${precisa.length}.`, 3); return; }
        if (precisa.length) { toast(`Fechado. Precisa da ${precisa.map(nomeChave).join(' e da ')}.`, 2); return; }
        for (const o of portas) if (o.props.chave === porta.props.chave && !G.abertas.includes(nomeAbertura(o.x, o.y))) abrirPorta(o.x, o.y);
        toast(porta.props.chave.startsWith('frag') ? 'Os 5 fragmentos se encaixam nos pedestais, brilhando. O portão abre!' : 'A chave abriu a grade!', 3);
        som('grade');
        return;
      }
    }
  };
  /** Coisas que acontecem só de passar: pegar chave, pegar o saco, acender santuário, avisar de grade. */
  let santuarioPerto = null, saindo = false, avisouSaida = false, sacoEspera = false; // sacoEspera: o que sobrou no saco só volta depois de se afastar
  const OLHA = { norte: 0, leste: Math.PI / 2, sul: Math.PI, oeste: -Math.PI / 2 };
  const passarPor = () => {
    for (const v of objetos) {
      const d = Math.hypot(v.x - h.x, v.z - h.z);
      if (v.o.tipo === 'chave' && v.sprite.visible && d < 0.8) {
        v.sprite.visible = false; f.chaves.push(v.o.nome);
        toast(`Pegou ${aChave(v.o.nome)}!`, 2.5); som('chave'); salvar(true);
      }
      if (v.o.tipo === 'santuario' && d < 1.6) {
        if (santuarioPerto !== v) {
          santuarioPerto = v;
          const k = chaveAla(v.o);
          if (!G.acesos.includes(k)) { doGrupo('acesos', k, { acender: k }); som('santuario'); toast('Santuário aceso! Se cair, você volta aqui.', 2.5); }
          f.santuario = { x: v.x, z: v.z + 1, ala: ala.numero };
          h.vida = vidaMax(); h.mana = manaMax(); curarMercs();
          salvar(true);
        }
      } else if (santuarioPerto === v && d > 2.5) santuarioPerto = null;
    }
    // porta da ala (X): leva à outra ala, na chegada que a saída diz
    const [hx, hz] = casaDe(h.x, h.z);
    if (!saindo && mundo.casa(hx, hz) === 'X') {
      const s = ala.objetos.find((o) => o.tipo === 'saida' && Math.floor(o.x) === hx && Math.floor(o.y) === hz);
      // chave=: só passa quem tem a chave (a de Bronze do Rei abre as Cozinhas); alas ainda não feitas só avisam
      const falta = s && (!T.alasProntas.includes(+s.props.ala) && !catacumba(+s.props.ala) ? 'Esta ala ainda não está pronta. Em breve!'
        : s.props.chave && !f.chaves.includes(s.props.chave) ? `Fechado. Precisa ${daChave(s.props.chave)}.` : '');
      if (falta) { if (!avisouSaida) toast(falta, 2.5); avisouSaida = true; }
      else if (s) { saindo = true; const [x, y] = String(s.props.chegada).split(',').map(Number); efeitos.viajar?.(+s.props.ala, x + 0.5, y + 0.5, OLHA[s.props.olha] ?? 0); }
    } else avisouSaida = false;
    if (sacoSprite && sacoEspera && Math.hypot(f.saco.x - h.x, f.saco.z - h.z) > 1.5) sacoEspera = false;
    if (sacoSprite && !sacoEspera && Math.hypot(f.saco.x - h.x, f.saco.z - h.z) < 0.8) {
      ganharOuro(f.saco.ouro); f.pocoes = Math.min(99, f.pocoes + f.saco.pocoes); // ouro só nos sacos de antes do ouro ficar na campanha
      // a arma e a armadura voltam para a mão; se já tiver outra equipada, vão para a mochila (ou ficam no chão, se não couber)
      const sobra = [];
      for (const t of ['arma', 'armadura']) {
        const item = f.saco[t];
        if (!item) continue;
        if (!f[t]) f[t] = item; else if (f.mochila.length < T.itens.mochila) f.mochila.push(item); else sobra.push(item);
      }
      toast(`Pegou seu saco: ${f.saco.pocoes} poções${f.saco.arma || f.saco.armadura ? ' e o equipamento' : ''}.${sobra.length ? ' A mochila está cheia: um item ficou no chão.' : ''}`, 2.5);
      if (sobra.length) { f.saco = { ...f.saco, ouro: 0, pocoes: 0, arma: sobra.find((i) => i.t === 'arma') || null, armadura: sobra.find((i) => i.t === 'armadura') || null }; sacoEspera = true; salvar(true); return; }
      f.saco = null; mostrarSaco(); salvar(true);
    }
  };

  // ---------- cair e voltar ----------
  const morrer = () => {
    h.vida = 0; h.morto = amigos.size ? T.reviver.espera : 3; // com amigos na ala, dá tempo de um deles te levantar (marco 20)
    som('heroi-cai');
    if (naArena) { // na arena não há saco: o desafio acaba; com amigos, espera por eles sem prazo
      h.morto = Infinity; caidoT = 3;
      toast([...amigos.values()].some((a) => a.vida > 0) ? 'Você caiu! Um amigo pode te levantar.' : 'Você caiu! O desafio acabou.', 3);
      return;
    }
    const antes = f.saco && f.saco.ala === ala.numero ? f.saco : null;
    // o ouro fica com o herói (está na campanha); o saco guarda as poções, a arma e a armadura, e ele volta com o equipamento inicial
    // as poções com que ele volta saem do saco: morrer não dá poção nova
    const todas = f.pocoes + (antes?.pocoes || 0), volta = Math.min(TH.pocoesIniciais, todas);
    f.saco = { ala: ala.numero, x: h.x, z: h.z, ouro: antes?.ouro || 0, pocoes: todas - volta,
      arma: f.arma || antes?.arma || null, armadura: f.armadura || antes?.armadura || null };
    f.pocoes = volta; f.arma = null; f.armadura = null;
    mostrarSaco();
    salvar(true);
  };
  const voltar = () => {
    const s = f.santuario && (f.santuario.ala ?? 1) === ala.numero ? f.santuario : { x: cx + 0.5, z: cy + 0.5 }; // santuário de outra ala: a chegada desta
    Object.assign(h, { x: s.x, z: s.z, y: mundo.alturaEm(s.x, s.z), vy: 0, noAr: false, vida: Math.ceil(vidaMax() / 2), mana: Math.ceil(manaMax() / 2), morto: 0, esquiva: null });
    for (const m of monstros) if (m.vida > 0 && !m.chefe) m.estado = 'dorme';
    casaHeroi = '';
    salvar(true);
  };

  function passoAmigos(dt) {
    // amigos: o alvo segue andando na velocidade que o amigo mandou (até 0,5 s, sem atravessar parede), e o boneco desliza até ele
    const agora = performance.now();
    for (const a of amigos.values()) {
      const idade = Math.min(0.5, (agora - a.recebido) / 1000);
      const px = a.tx + (a.vx || 0) * idade, pz = a.tz + (a.vz || 0) * idade;
      if (!mundo.parede(px, pz)) { a.px = px; a.pz = pz; }
      const k = Math.min(1, dt * 10);
      const vel = Math.hypot(a.px - a.x, a.pz - a.z) * k / Math.max(dt, 0.001); // casas por segundo neste quadro
      a.x += (a.px - a.x) * k; a.z += (a.pz - a.z) * k;
      a.pulso = Math.max(0, a.pulso - dt);
      // o boneco vira para onde o amigo olha (pelo caminho mais curto) e balança braços e pernas ao andar
      let d = (Math.PI - (a.ta ?? 0)) - a.sprite.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d));
      a.sprite.rotation.y += d * Math.min(1, dt * 10);
      a.passo = (a.passo || 0) + dt; a.sprite.anda(a.passo, Math.min(1, vel / 3));
      if (a.golpeT >= 0) a.golpeT += dt;
      a.sprite.golpe(a.golpeT ?? -1, a.combo);
      a.sprite.position.set(a.x, mundo.alturaEm(a.x, a.z), a.z);
      a.sprite.tingir(...mundo.luzEm(a.x, a.z));
      if (a.pet) seguir(a.pet, a.x, a.z, a.ta ?? 0, dt); // o pet do amigo só aparece: a ajuda dele roda no aparelho do amigo
      for (const mm of a.mercs || []) { // os mercenários do amigo: deslizam até onde estão no aparelho dele e repetem o golpe
        const k = Math.min(1, dt * 8), dx = (mm.tx - mm.x) * k, dz = (mm.tz - mm.z) * k;
        mm.x += dx; mm.z += dz; mm.passo += dt;
        mm.sprite.rotation.y = Math.PI - (mm.ta ?? 0);
        mm.sprite.anda(mm.passo, Math.min(1, Math.hypot(dx, dz) / Math.max(dt, 0.001) / 3));
        if (mm.golpeT >= 0) mm.golpeT += dt;
        mm.sprite.golpe(mm.golpeT, mm.combo);
        mm.sprite.position.set(mm.x, mundo.alturaEm(mm.x, mm.z), mm.z);
        mm.sprite.tingir(...mundo.luzEm(mm.x, mm.z));
      }
    }
  }
  function passoProjeteis(dt) {
    // projéteis
    for (let i = projeteis.length - 1; i >= 0; i--) {
      const p = projeteis[i], d = p.v * dt;
      p.x += p.dx * d; p.y += p.dy * d; p.z += p.dz * d; p.resta -= d;
      p.s.position.set(p.x, p.y, p.z);
      // os braseiros (Observatório) acendem a flecha que passa por eles
      if (!p.fogo && !p.visual && braseiros.some(([bx, bz]) => Math.hypot(bx - p.x, bz - p.z) < 0.55)) { p.fogo = true; fumaca(p.x, p.z, p.y); }
      const alvo = !p.visual && monstros.find((m) => m.vida > 0 && !(m.sumida > 0) && Math.hypot(m.x - p.x, m.z - p.z) < m.def.raio * m.tamanho + 0.2
        && Math.abs(p.y - m.sprite.position.y) < m.sprite.scale.y / 2 + 0.1); // passou na altura do monstro
      if (alvo && !p.explode) (p.arma ? golpeArma : ferirMonstro)(alvo, p.dano, p.fogo);
      if (alvo && p.veneno) alvo.veneno = { t: p.veneno.duracao, porSegundo: danoBase() * p.veneno.porSegundo, acc: 0 };
      const coisa = !alvo && !p.visual && quebraveis.find((v) => !v.quebrado && Math.hypot(v.x - p.x, v.z - p.z) < 0.35 && p.y < v.sprite.position.y + v.sprite.scale.y / 2);
      if (coisa && !p.explode) ferirObjeto(coisa, p.dano);
      const acabou = alvo || coisa || p.resta <= 0 || mundo.parede(p.x, p.z) || p.y < mundo.alturaEm(p.x, p.z);
      if (acabou && p.explode) { som('quebrar', p); ferirEm(p.x, p.z, p.explode, p.dano, p.fogo); }
      if (alvo || coisa || p.resta <= 0 || mundo.parede(p.x, p.z) || p.y < mundo.alturaEm(p.x, p.z)) { p.s.removeFromParent(); projeteis.splice(i, 1); }
    }
  }
  function passoFumacas(dt) {
    for (let i = fumacas.length - 1; i >= 0; i--) {
      const fm = fumacas[i];
      fm.t += dt; fm.s.scale.copy(fm.base).multiplyScalar(1 + fm.t * 2); fm.s.material.opacity = Math.max(0, 1 - fm.t / 0.5);
      if (fm.t > 0.5) { fm.s.removeFromParent(); fumacas.splice(i, 1); }
    }
  }
  /** O monstro dormindo vai para onde o aparelho que o move deixou. */
  const irAoServidor = (m, dt) => { const k = Math.min(1, dt * 4); m.x += (m.servidor[0] - m.x) * k; m.z += (m.servidor[1] - m.z) * k; };
  /** Um quadro de quem só assiste: nada de combate, só desliza o que veio em receber() e leva h junto do herói seguido. */
  function assistir(dt) {
    passoAmigos(dt);
    passoProjeteis(dt);
    passoFumacas(dt);
    const a = amigos.get(assistindo);
    if (a) {
      const k = Math.min(1, dt * 6);
      Object.assign(h, { x: a.x, z: a.z, y: mundo.alturaEm(a.x, a.z) });
      h.angulo += angDif((a.ta ?? 0) - h.angulo) * k;
      // o que a arma na mão (1ª pessoa) olha
      Object.assign(h, { golpes: a.golpes, combo: a.combo, golpe: a.golpeT >= 0 && a.golpeT <= GP.passo(classe.arma, a.combo).dura ? a.golpeT : -1,
        andando: Math.hypot(a.vx || 0, a.vz || 0) > 0.3 });
      if (h.andando) h.passo += dt * 9;
    }
    for (const m of monstros) { if (m.vida <= 0) continue; if (m.servidor) irAoServidor(m, dt); posicionar(m); }
  }

  // ---------- um quadro ----------
  let paraSalvar = 20;
  function passo(dt, c) {
    if (naArena && sairT > 0 && (sairT -= dt) <= 0) sairDaArena();
    if (h.morto > 0) {
      if (!naArena) { h.morto -= dt; if (h.morto <= 0) voltar(); return; }
      if ([...amigos.values()].some((a) => a.vida > 0)) caidoT = 3; else if ((caidoT -= dt) <= 0) sairDaArena();
      return;
    }
    const vel = porNivel(TH.velocidade, at().agi) * (c.correr && !h.escudo ? TH.corrida : 1) * (h.invisivel > 0 ? hab('passoLeve').rapido : 1) * (1 + eq().velocidade);
    h.angulo += c.giroTecla * 2.4 * dt + c.giroArrasto;
    h.olhar = Math.max(-0.6, Math.min(0.6, h.olhar + c.olhar));
    const sen = Math.sin(h.angulo), cos = Math.cos(h.angulo);
    let mag = Math.min(1, Math.hypot(c.frente, c.lado));
    let mx = 0, mz = 0;
    if (mag > 0) { const k = vel * dt * mag / Math.hypot(c.frente, c.lado); mx = (sen * c.frente + cos * c.lado) * k; mz = (-cos * c.frente + sen * c.lado) * k; }
    // esquiva: um pulinho rápido para o lado (ou para onde está andando); o Guardião levanta o escudo no lugar
    h.escudo = dados.classe === 'guardiao' && c.segurandoEsquiva;
    if (c.esquiva && dados.classe !== 'guardiao' && h.recEsq <= 0) {
      const e = TH.esquiva, lado = c.lado || (c.frente ? 0 : 1), frente = c.frente;
      const n = Math.hypot(lado, frente) || 1;
      h.esquiva = { t: e.duracao, dx: (sen * frente + cos * lado) / n * e.distancia / e.duracao, dz: (-cos * frente + sen * lado) / n * e.distancia / e.duracao };
      h.recEsq = Math.max(0.5, e.recarga - e.recargaPorAgilidade * at().agi);
      som('esquiva');
    }
    if (h.preso > 0) { h.preso -= dt; mx = 0; mz = 0; } // a teia da Rainha Aranha prende
    if (h.esquiva) { mx = h.esquiva.dx * dt; mz = h.esquiva.dz * dt; h.esquiva.t -= dt; if (h.esquiva.t <= 0) h.esquiva = null; }
    if (h.escudo) { mx *= 0.5; mz *= 0.5; }
    const chao = mundo.alturaEm(h.x, h.z), x0 = h.x, z0 = h.z;
    if (mundo.podeEstar(h.x + mx, h.z, chao, h.y)) h.x += mx;
    if (mundo.podeEstar(h.x, h.z + mz, chao, h.y)) h.z += mz;
    h.vx = (h.x - x0) / Math.max(dt, 0.001); h.vz = (h.z - z0) / Math.max(dt, 0.001); // vai para os amigos preverem o caminho
    h.andando = mag > 0.05;
    if (h.andando) h.passo += dt * 9;
    const chaoNovo = mundo.apoioEm(h.x, h.z); // o chão, ou o topo do baú/barril em que pousou
    if (c.pular && !h.noAr) { h.vy = 4; h.noAr = true; som('pulo'); } // sobe ~0,6: passa por cima de baú, barril e degrau de até ~1,1
    if (h.noAr || h.y > chaoNovo + 0.01) {
      h.vy -= 13 * dt; h.y += h.vy * dt;
      if (h.y <= chaoNovo) { h.y = chaoNovo; h.vy = 0; h.noAr = false; }
    } else h.y += (chaoNovo - h.y) * Math.min(1, dt * 12);

    // ataques e habilidades
    for (const k of ['recAtaque', 'recEsq', 'provoca', 'tremor', 'furia', 'bloqueio', 'muralha', 'segunda', 'invisivel', 'escudoArcanoT']) h[k] = Math.max(0, h[k] - dt);
    if (h.escudoArcanoT <= 0) h.escudoArcano = 0;
    for (const k in recHab) recHab[k] = Math.max(0, recHab[k] - dt);
    h.comboT = Math.max(0, h.comboT - dt);
    if (h.golpe >= 0) {
      if (h.parada > 0) h.parada -= dt; else h.golpe += dt;
      if (h.pendente && h.golpe >= h.pendente.t) { const p = h.pendente; h.pendente = null; if (!(h.morto > 0)) p.fn(); }
      if (h.golpe > GP.passo(classe.arma, h.combo).dura + 0.05) h.golpe = -1;
    }
    if (voo) passoVoo(dt);
    if (pesca) passoPesca(dt, c); // pescando, Atacar fisga
    else if (c.atacar && h.recAtaque <= 0 && !h.escudo) atacar();
    casa?.passo(h, performance.now() / 1000);
    if (c.hab >= 0) usarHabilidade(c.hab);
    // armadilhas: o primeiro monstro que pisa leva o golpe e fica tonto
    for (let i = armadilhas.length - 1; i >= 0; i--) {
      const a = armadilhas[i], m = monstros.find((o) => o.vida > 0 && Math.hypot(o.x - a.x, o.z - a.z) < 0.6);
      a.t -= dt;
      if (m) { ferirMonstro(m, danoBase() * a.hb.multiplica); atordoar(m, a.hb.tonto); som('grade', m); }
      if (m || a.t <= 0) { a.s.removeFromParent(); armadilhas.splice(i, 1); }
    }
    if (c.pocao) {
      if (f.pocoes <= 0) toast('Sem poções.', 1);
      else if (h.vida >= vidaMax()) toast('A vida já está cheia.', 1);
      else { som('pocao'); f.pocoes--; const cura = Math.round(vidaMax() * TH.pocaoCura * (1 + eq().pocao)); h.vida = Math.min(vidaMax(), h.vida + cura); toast(`Poção: +${cura} de vida`, 1); }
    }
    if (c.usar) usar();
    if (levantando) levantar(dt);
    if (c.ajuda) {
      if (performance.now() < ajudaEm) toast('Espere um pouco para pedir de novo.', 1);
      else { pedirAjuda = true; ajudaEm = performance.now() + 5000; toast(amigos.size ? 'Você pediu ajuda aos amigos.' : 'Pediu ajuda, mas não há amigos nesta ala agora.', 2); sincronizar(); }
    }
    if (alvoAjuda && (performance.now() > alvoAjuda.ate || Math.hypot(alvoAjuda.x - h.x, alvoAjuda.z - h.z) < 2)) alvoAjuda = null;
    h.mana = Math.min(manaMax(), h.mana + TH.manaPorSegundo * dt);
    passarPor();
    if (espinhos.length) passoEspinhos(dt);
    if (temEnxame && !enxameSolto) passoEnxame();

    passoProjeteis(dt);

    // monstros
    recalcular();
    if (chefe) (chefe.passo || passoChefe)(dt);
    passoAmigos(dt);
    if (pet) { seguir(pet, h.x, h.z, h.angulo, dt); ajudaPet(dt); }
    if (mercs.length) passoMercs(dt);
    for (const v of mundo.objetos) { // os moradores passeiam perto do lugar deles
      if (v.o.tipo !== 'npc' || !GENTE_NOMES[v.nome] || !v.sprite.visible) continue;
      const x0 = v.x, z0 = v.z, chao = mundo.alturaEm(...(v.lar || [v.x, v.z]));
      v.andando = passoMorador(v, h, T.moradorAnda, dt, (x, z) => mundo.alturaEm(x, z) === chao && mundo.podeEstar(x, z, chao)) > 0;
      if (!v.andando) continue;
      v.sprite.position.x = v.x; v.sprite.position.z = v.z;
      if (!v.sprite.isSprite) v.sprite.rotation.y = Math.atan2(v.x - x0, v.z - z0);
    }
    if (luzOrbe) passoLuz(dt);
    for (const g of golpesArena?.passo(dt) || []) if (Math.hypot(g.x - h.x, g.z - h.z) < g.raio) ferirHeroi(g.dano);
    for (const m of monstros) {
      if (m.vida <= 0) continue;
      if (m.servidor && m.estado === 'dorme') { // dormindo e de outro herói: vai para onde o amigo deixou
        irAoServidor(m, dt);
      }
      if (m.pisca > 0) { m.pisca -= dt; m.sprite.piscar(m.pisca > 0); }
      if (m.veneno) { // Flecha Envenenada: dano a cada segundo
        m.veneno.t -= dt; m.veneno.acc += dt;
        if (m.veneno.acc >= 1) { m.veneno.acc -= 1; ferirMonstro(m, m.veneno.porSegundo); }
        if (m.veneno.t <= 0) m.veneno = null;
        if (m.vida <= 0) continue;
      }
      if (m.chefe === 'rei' || m.investindo || m.voando) { posicionar(m); continue; }
      if (m.def.comportamento === 'sombra' && m.estado !== 'dorme') { // some e reaparece atrás do herói
        if (m.sumida > 0) {
          m.sumida -= dt;
          if (m.sumida <= 0) {
            const x = h.x - Math.sin(h.angulo) * 1.5, z = h.z + Math.cos(h.angulo) * 1.5;
            if (mundo.andavelMonstro(...casaDe(x, z))) { m.x = x; m.z = z; }
            m.sprite.visible = true; m.rec = 0.3; som('aviso-sombra', m);
          }
          continue;
        }
        m.someEm = (m.someEm ?? m.def.cada[0]) - dt;
        if (m.someEm <= 0 && m.estado === 'vem') {
          m.someEm = m.def.cada[0] + Math.random() * (m.def.cada[1] - m.def.cada[0]);
          m.sumida = m.def.some; m.sprite.visible = false; fumaca(m.x, m.z, m.sprite.position.y);
          continue;
        }
      }
      if (m.tonto > 0) { m.tonto -= dt; m.estado = 'vem'; posicionar(m); continue; }
      if (h.invisivel > 0 && !m.chefe) { m.estado = 'dorme'; posicionar(m); continue; }
      const lenta = m.lento > 0 ? hab('lentidao').lento ?? 0.4 : 1;
      if (m.lento > 0) m.lento -= dt;
      const d = Math.hypot(h.x - m.x, h.z - m.z), caminho = distEm(m.x, m.z);
      if (m.estado === 'dorme') {
        if (naArena || (caminho >= 0 && caminho <= (m.def.disfarce ?? T.monstroAcorda))) acordar(m);
        posicionar(m); continue;
      }
      if (m.arenaChefe && (m.golpeT -= dt) <= 0 && d < 8) { // o golpe do chefe de arena: um círculo no chão avisa onde cai
        const g = T.arena.chefe.golpe;
        m.golpeT = g.cada;
        golpesArena.lancar(h.x, h.z, { raio: g.raio, dura: g.aviso, dano: comNivel(m.dano * g.dano, m.nivel, f.nivel) });
      }
      if (!naArena && (caminho < 0 || caminho > T.monstroDesiste)) { m.estado = 'dorme'; posicionar(m); continue; }
      m.rec -= dt * lenta;
      const def = m.def;
      if (m.estado === 'aviso') {
        m.t -= dt;
        if (m.t <= 0) {
          if (def.comportamento === 'mergulho') { m.estado = 'mergulho'; m.t = 0.6; m.acertou = false; const n = d || 1; m.alvo = [(h.x - m.x) / n, (h.z - m.z) / n]; }
          else { if (d <= def.alcance * m.tamanho + 0.35) ferirHeroi(comNivel(m.dano, m.nivel, f.nivel), m); m.estado = 'vem'; m.rec = def.recarga; }
        }
      } else if (m.estado === 'mergulho') {
        m.t -= dt;
        const k = def.mergulho * dt, nx = m.x + m.alvo[0] * k, nz = m.z + m.alvo[1] * k;
        if (mundo.andavelMonstro(...casaDe(nx, nz))) { m.x = nx; m.z = nz; }
        if (!m.acertou && d < def.alcance) { m.acertou = true; ferirHeroi(comNivel(m.dano, m.nivel, f.nivel), m); }
        if (m.t <= 0) { m.estado = 'vem'; m.rec = def.recarga; }
      } else {
        const perto = def.comportamento === 'mergulho' ? 3 : def.alcance * m.tamanho;
        if (d <= perto && m.rec <= 0) { m.estado = 'aviso'; m.t = def.aviso; som('aviso-' + m.tipo, m); } // ouvir o aviso ajuda a desviar
        else if (d > perto * 0.8) {
          const r = rumo(m);
          if (r) { const k = def.velocidade * dt * lenta, nx = m.x + r[0] * k, nz = m.z + r[1] * k; if (mundo.andavelMonstro(...casaDe(nx, nz))) { m.x = nx; m.z = nz; } }
        } else if (def.comportamento === 'mergulho') {
          // o morcego rodeia o herói enquanto espera
          const a = Math.atan2(m.z - h.z, m.x - h.x) + dt * 0.8, nx = h.x + Math.cos(a) * d, nz = h.z + Math.sin(a) * d;
          if (mundo.andavelMonstro(...casaDe(nx, nz))) { m.x = nx; m.z = nz; }
        }
      }
      // não ficam todos no mesmo lugar, nem dentro do herói
      { const dx = m.x - h.x, dz = m.z - h.z, dd = Math.hypot(dx, dz), min = m.def.raio * m.tamanho + 0.25;
        if (dd > 0.001 && dd < min) { const k = (min - dd) / dd, nx = m.x + dx * k, nz = m.z + dz * k; if (mundo.andavelMonstro(...casaDe(nx, nz))) { m.x = nx; m.z = nz; } } }
      for (const o of monstros) {
        if (o === m || o.vida <= 0) continue;
        const dx = m.x - o.x, dz = m.z - o.z, dd = Math.hypot(dx, dz), min = (m.def.raio * m.tamanho + o.def.raio * o.tamanho) * 0.9;
        if (dd > 0.001 && dd < min) { const k = (min - dd) / dd * 0.5, nx = m.x + dx * k, nz = m.z + dz * k; if (mundo.andavelMonstro(...casaDe(nx, nz))) { m.x = nx; m.z = nz; } }
      }
      posicionar(m);
    }
    passoFumacas(dt);

    paraSalvar -= dt;
    if (paraSalvar <= 0) { paraSalvar = 20; salvar(false); }
  }
  /** Sprite do monstro no lugar: pés no chão, o morcego voando, aviso de ataque (encolhe e cresce). */
  function posicionar(m) {
    const voa = m.def.comportamento === 'mergulho' ? (m.estado === 'mergulho' ? 0.35 : 0.85 + Math.sin(performance.now() / 300 + m.x) * 0.08) : 0;
    const aviso = m.estado === 'aviso' ? 1 + Math.sin((1 - m.t / m.def.aviso) * Math.PI * 3) * 0.12 : 1;
    // andando, o desenho dá pulinhos (um a cada ~0,4 casa); parado, respira devagar
    const dx = m.x - (m.ax ?? m.x), dz = m.z - (m.az ?? m.z), andou = Math.hypot(dx, dz); m.ax = m.x; m.az = m.z;
    m.fase = (m.fase || 0) + (andou > 0.001 ? andou * 8 : 0);
    const pulo = andou > 0.001 && !voa ? Math.abs(Math.sin(m.fase)) * 0.07 : 0, resp = 1 + Math.sin(performance.now() / 500 + (m.origem?.[0] || 0)) * 0.015;
    m.sprite.scale.set(m.escala.x * aviso / resp, m.escala.y / aviso * resp, m.escala.z);
    m.sprite.position.set(m.x, mundo.alturaEm(m.x, m.z) + m.sprite.scale.y / 2 + voa + (m.voo || 0) + pulo, m.z);
    if (m.estado === 'aviso' || m.quente > 0) m.sprite.tingir(1.4, 0.8, 0.8);
    else if (m.elite) { const [r, g, b] = mundo.luzEm(m.x, m.z); m.sprite.tingir(r * 1.35, g * 1.15, b * 0.55); } // o elite é dourado
    else if (m.sombrio) { const [r, g, b] = mundo.luzEm(m.x, m.z); m.sprite.tingir(r * 0.6, g * 0.4, b * 1.1); } // a Sombra é escura e roxa
    else m.sprite.tingir(...mundo.luzEm(m.x, m.z));
    if (m.sprite.isGroup) { // o 3D olha para onde anda ou, acordado, para o herói
      const r = m.sprite.rotation, alvo = andou > 0.001 ? Math.atan2(dx, dz) : m.estado !== 'dorme' ? Math.atan2(h.x - m.x, h.z - m.z) + (m.deCostas ? Math.PI : 0) : r.y;
      r.y += Math.atan2(Math.sin(alvo - r.y), Math.cos(alvo - r.y)) * 0.2;
    }
    m.sprite.mexer(m.fase, performance.now() / 1000);
  }
  for (const m of monstros) posicionar(m);

  /** O que o painel mostra. */
  const objetivo = () => {
    if (naArena) {
      const a = arenaAgora;
      if (!a) return 'O desafio acabou.';
      if (a.estado === 'vencida') return 'Desafio vencido! Toque no Cristal de Volta.';
      return a.estado === 'espera' ? `Prepare-se! A primeira onda chega em ${a.falta || 1} s.` : `Onda ${a.onda} de ${a.total} · faltam ${a.restam} monstros.`;
    }
    if (ala.numero === 0) return G.guardioes.includes('malvar') && !G.guardioes.includes('carvalho-anciao') ? 'Vila de Lume. Malvar fugiu pela estrada ao sul, para a Mata Profunda!'
      : 'Vila de Lume. Fale com os moradores (F) ou siga pela ponte ao norte para o castelo.';
    if (gDef?.final && G.guardioes.includes(guardiaoObj.nome)) return 'O castelo está livre! O placar fica na taverna da Vila.';
    if (gDef?.sombrio && G.guardioes.includes(guardiaoObj.nome)) return gDef.desafio ? 'Desafio vencido! O tempo está no placar da taverna. Semana que vem tem outro.' : 'A Sombra caiu! Ache a escada que desce (o arco claro na parede).';
    if (gDef?.fimAto2 && G.guardioes.includes(guardiaoObj.nome)) return 'Fim do Ato 2! O placar fica na taverna da Vila. Os santuários levam de volta à Vila.';
    if (gDef && G.guardioes.includes(guardiaoObj.nome)) return `Ala liberada! ${gDef.chave.startsWith('espelho') ? 'O' : 'A'} ${nomeChave(gDef.chave)} abre a próxima ala${T.alasProntas.includes(ala.numero + 1) ? (ala.numero > 1000 ? ': siga a bússola' : ', pela porta ao norte') : ' (em breve)'}.`;
    const portaChefe = portas[0];
    const faltam = portaChefe ? portaChefe.props.chave.split('+').filter((k) => !tem(k)) : [];
    if (faltam.length && faltam.every((k) => k.startsWith('frag'))) return `Faltam ${faltam.length} fragmento${faltam.length > 1 ? 's' : ''} da Pedra da Aurora: cada Guardião das alas dá um.`;
    if (portaChefe && !G.abertas.includes(nomeAbertura(portaChefe.x, portaChefe.y)) && faltam.length) return `Ache ${faltam.length > 1 ? `as ${faltam.length} ${ala.info.chaves || 'chaves'} que faltam` : aChave(faltam[0])}${ala.info.dica ? ` (${ala.info.dica})` : ''}.`;
    if (portaChefe && !G.abertas.includes(nomeAbertura(portaChefe.x, portaChefe.y))) return `Abra a entrada: ${mundo.salaDe(guardiaoObj.x, guardiaoObj.y)?.props.nome || 'arena'} (Usar perto dela).`;
    return gDef ? `Vença ${[gDef.artigo ?? "o", gDef.nome].filter(Boolean).join(" ")}.` : (ala.info.objetivo || 'Explore a ala.');
  };
  /** Para onde a bússola aponta o objetivo: a saída seguinte, a porta do Guardião ou ele mesmo (as chaves não: achar é o jogo). */
  const alvoObjetivo = () => {
    const saida = (n) => { const o = ala.objetos.find((o) => o.tipo === 'saida' && +o.props.ala === n); return o && { x: o.x + 0.5, z: o.y + 0.5, nome: catacumba(n) && catacumba(ala.numero) ? 'Escada' : 'Saída' }; };
    if (ala.numero === 0) return saida(G.guardioes.includes('malvar') ? 1001 : 1); // depois do Malvar, a estrada ao sul (Ato 2)
    if (catacumba(ala.numero)) return saida(ala.numero + 1);
    if (naArena) return arenaAgora?.estado === 'vencida' ? { x: portal.x + 0.5, z: portal.y + 0.5, nome: 'Cristal de Volta' } : null;
    if (gDef && G.guardioes.includes(guardiaoObj.nome)) return gDef.final || gDef.fimAto2 ? null : saida(ala.numero + 1);
    const portaChefe = portas[0];
    if (portaChefe && !G.abertas.includes(nomeAbertura(portaChefe.x, portaChefe.y))) return { x: portaChefe.x + 0.5, z: portaChefe.y + 0.5, nome: 'Porta do Guardião' };
    return guardiaoObj && { x: guardiaoObj.x + 0.5, z: guardiaoObj.y + 0.5, nome: gDef?.nome || 'Guardião' };
  };
  /** Ângulo de (x, z) visto do herói, no mesmo sentido de h.angulo (0 = norte, -z; π/2 = leste, +x). */
  const angDe = (x, z) => Math.atan2(x - h.x, -(z - h.z));
  const corNivel = (n) => { const d = n - f.nivel; return d <= -2 ? 'facil' : d <= 1 ? 'igual' : d <= 3 ? 'forte' : 'perigo'; };
  function painel() {
    const coroa = monstros.find((m) => m.chefe && m.coroa && m.vida > 0);
    const dist2 = (m) => Math.hypot(m.x - h.x, m.z - h.z);
    const chefeArena = naArena && monstros.filter((m) => m.arenaChefe && m.vida > 0).sort((a, b) => dist2(a) - dist2(b))[0]; // a barra é do mais perto
    return {
      vida: h.vida, vidaMax: vidaMax(), mana: h.mana, manaMax: manaMax(), xp: f.xp, xpProximo: TH.xpPorNivel * f.nivel ** 2,
      nivel: f.nivel, pontos: f.pontos, ouro: ouroAgora(), pocoes: f.pocoes, objetivo: objetivo(), morto: h.morto > 0, levantavel: h.morto > 0 && amigos.size > 0, casa: casaDe(h.x, h.z), // casa da ala, como em alaN.txt
      pesca: pesca && { estado: pesca.estado, cedo: pesca.cedo > 0 },
      usar: caidoPerto() ? 'levantar' : casa?.petOlhado(h) ? 'levar' : mercPerto() && !objetoPerto() ? 'conversar' : pesca ? 'recolher' : casa?.cantoPerto(h) ? (G.casa?.[casa.cantoPerto(h).nome] ? 'trocar' : 'comprar') : aguaAFrente() ? 'pescar' : ((v) => v && (v.o.nome === 'tochao' ? 'acender' : v.o.nome.startsWith('livro-') && v.o.tipo === 'npc' ? 'ler' : ACAO_USAR[v.o.tipo]))(objetoPerto()), // só objetos: passagem secreta não se entrega
      habilidades: habs.map((hb) => ({ nome: forte(hb).nome, nivel: hb.nivel, liberada: liberada(hb), pronta: liberada(hb) && !(recHab[hb.id] > 0) && h.mana >= hb.mana })),
      efeitos: [h.furia > 0 && 'Fúria', h.bloqueio > 0 && 'Bloqueio', h.muralha > 0 && 'Muralha', h.segunda > 0 && 'Segunda Chance', h.invisivel > 0 && 'Passo Leve', h.escudoArcano > 0 && `Escudo ${Math.ceil(h.escudoArcano)}`].filter(Boolean).join(' · '),
      chefe: chefeArena ? { nome: chefeArena.nome, vida: chefeArena.vida / chefeArena.vidaMax, fase: 1, fase2: '' } : coroa && (coroa.estado !== 'dorme') ? { nome: gDef.nome, vida: coroa.chefe === 'rei' ? (coroa.vida - coroa.vidaMax / 2) / (coroa.vidaMax / 2) : coroa.vida / coroa.vidaMax, fase: chefe.fase,
        fase2: chefe.rotulo ? chefe.rotulo() : chefe.fase === 2 ? 'a coroa' : '' } : null,
      nomes: [
        ...monstros.filter((m) => m.vida > 0 && Math.hypot(m.x - h.x, m.z - h.z) < 7).map((m) => ({ m, texto: `${m.nome} · nv ${m.nivel}`, cor: corNivel(m.nivel), vida: m.vida / m.vidaMax })),
        ...[...amigos.values()].map((a) => ({ m: a, texto: `${a.nome} · nv ${a.nivel}`, cor: 'amigo', vida: a.vidaMax ? a.vida / a.vidaMax : 1 })),
        ...mercs.map((m) => ({ m, texto: `${m.d.nome} · nv ${m.d.nivel}`, funcao: `Mercenário · ${T.classes[m.d.classe].nome}`, cor: 'amigo', vida: m.d.vida / m.s.vidaMax })), // marco 22
        ...[...amigos.values()].flatMap((a) => (a.mercs || []).map((mm) => ({ m: mm, texto: `${mm.nome} · nv ${mm.nivel}`, funcao: `Mercenário · ${T.classes[mm.classe].nome}`, cor: 'amigo', vida: mm.vida / mm.vidaMax }))),
        ...objetos.filter((v) => v.o.tipo === 'npc' && v.sprite.visible && Math.hypot(v.x - h.x, v.z - h.z) < 7)
          .map((v) => { const [texto, funcao] = NPCS[v.o.nome] || [v.o.nome]; return { m: v, texto, funcao, cor: 'npc' }; }),
        ...(casa?.placas(h) || []),
        ...(casa?.nomePet(h) || []),
      ],
      eu: `${dados.nome} · nv ${f.nivel}`, // em cima do próprio herói, na 3ª pessoa
      bussola: {
        angulo: h.angulo,
        marcas: [
          ...[alvoObjetivo()].filter(Boolean).map((o) => ({ tipo: 'objetivo', nome: o.nome, ang: angDe(o.x, o.z), dist: Math.round(Math.hypot(o.x - h.x, o.z - h.z)) })),
          ...[...amigos.values()].map((a) => ({ tipo: 'amigo', nome: a.nome, ang: angDe(a.x, a.z), dist: Math.round(Math.hypot(a.x - h.x, a.z - h.z)) })),
        ],
      },
      ajuda: alvoAjuda && { nome: alvoAjuda.nome, dist: Math.round(Math.hypot(alvoAjuda.x - h.x, alvoAjuda.z - h.z)),
        angulo: angDif(Math.atan2(alvoAjuda.x - h.x, -(alvoAjuda.z - h.z)) - h.angulo) },
    };
  }
  /** Gastar um ponto num atributo (tela da ficha). */
  function gastarPonto(k) {
    if (f.pontos <= 0) return;
    const antes = vidaMax();
    f.pontos--; at()[k]++;
    h.vida += vidaMax() - antes;
    salvar(true);
  }
  const fichaParaSalvar = () => ({ ...f, vida: Math.round(h.vida), mana: Math.round(h.mana), pos: { x: +h.x.toFixed(2), z: +h.z.toFixed(2), a: +h.angulo.toFixed(2) } });

  /** O monstro é "meu" se o meu herói é o mais perto dele: só então mando a posição (plano §9). */
  const meu = (m) => { if (h.morto > 0) return false; const d = Math.hypot(h.x - m.x, h.z - m.z); for (const a of amigos.values()) if (a.vida > 0 && Math.hypot(a.x - m.x, a.z - m.z) < d) return false; return true; };
  const porId = (id) => monstros.find((m) => m.id === id);
  /** O que mudou desde a última consulta. ok() tira da fila o que foi enviado; chamar antes de receber(). */
  // caído, a vida vai 0 para os amigos, aconteça o que acontecer: é o que mostra o "levantar" a eles (marco 20)
  function paraEnviar() {
    const andou = monstros.filter((m) => m.id && !m.coroa && m.vida > 0 && meu(m) && Math.hypot(m.x - m.enviado.x, m.z - m.enviado.z) > 0.3)
      .map((m) => ({ id: m.id, x: +m.x.toFixed(2), z: +m.z.toFixed(2) }));
    const ds = danos.slice(), evs = eventos.slice(), ajuda = pedirAjuda;
    return {
      dados: {
        ala: ala.numero, monstros: andou, danos: ds, eventos: evs, ajuda,
        pos: { x: +h.x.toFixed(2), z: +h.z.toFixed(2), a: +h.angulo.toFixed(2), vx: +(h.vx ?? 0).toFixed(2), vz: +(h.vz ?? 0).toFixed(2), vida: h.morto > 0 ? 0 : Math.max(0, Math.ceil(h.vida)), vidaMax: vidaMax(), nivel: f.nivel, golpes: h.golpes, combo: h.combo, pet: f.pet, petAdulto: !!f.pet && petAdulto(f.pet),
          // os mercenários vão junto: os amigos os veem onde estão (2026-12-09)
          mercs: mercs.map((m) => ({ c: m.d.classe, n: m.d.nivel, nm: m.d.nome, v: Math.max(0, Math.round(m.d.vida)), vm: m.s.vidaMax, x: +m.x.toFixed(2), z: +m.z.toFixed(2), a: +(Math.PI - m.sprite.rotation.y).toFixed(2), g: m.golpes || 0 })) },
      },
      ok() {
        for (const v of andou) Object.assign(porId(v.id).enviado, v);
        danos.splice(0, ds.length); eventos.splice(0, evs.length);
        if (ajuda) pedirAjuda = false;
      },
    };
  }
  const sumir = (m) => { m.vida = 0; m.sprite.visible = false; fumaca(m.x, m.z, m.sprite.position.y); som('monstro-cai', m); };
  /** Resposta do servidor: o progresso do grupo, a vida de cada monstro (somada de todos), os amigos e os pedidos de ajuda. */
  function receber(r) {
    for (const k of ['abertas', 'acesos', 'guardioes', 'baus']) for (const v of r.grupo[k]) if (!G[k].includes(v)) G[k].push(v);
    if (r.mural) mural = r.mural.map((p) => ({ ...p, feito: p.feito + eventos.filter((e) => e.contar && I.pedidoDef(T, p)?.alvo === e.contar).length })); // mais o que ainda não foi
    G.quebrados = r.grupo.quebrados || []; // voltam a ficar inteiras pelo relógio: a lista do servidor vale inteira
    aplicarQuebrados();
    if (r.grupo.casa) { G.casa = r.grupo.casa; G.recordes = r.grupo.recordes || {}; casa?.atualizar(); } // os móveis e os recordes que os amigos compraram e pescaram
    abrirDoGrupo();
    ouro = r.ouro;
    for (const p of r.presentes || []) { // de um amigo (marco 20): o ouro já veio em r.ouro; o item entra na mochila
      if (p.item && I.itemValido(T, p.item)) {
        if (f.mochila.some((x) => x.id === p.item.id)) p.item.id = I.novoId();
        f.mochila.push(p.item); salvar(true);
        toast(`${p.de} te deu ${I.nomeItem(T, p.item)}! Está na mochila.`, 3);
      } else if (p.ouro) toast(`${p.de} te deu ${p.ouro} de ouro!`, 3);
      som('ouro');
    }
    if (r.revivido && h.morto > 0) { // um amigo me levantou (marco 20): volto aqui mesmo e pego o saco na hora
      h.morto = 0; h.vida = Math.ceil(vidaMax() * T.reviver.vida); sacoEspera = false;
      toast('Um amigo te levantou!', 2.5); som('santuario'); salvar(true);
    }
    if (r.cura > 0 && !h.morto) { const c = Math.min(r.cura, vidaMax() - h.vida); h.vida += c; if (c > 0) { toast(`Um amigo te curou: +${Math.round(c)} de vida`, 1.5); som('santuario'); } }
    for (const v of objetos) if (v.o.tipo === 'bau' && G.baus.includes(chaveAla(v.o))) mundo.trocar(v, 'bau-aberto');
    // o grupo venceu o Guardião (num aparelho): todos na ala ganham a vitória
    if (chefe && G.guardioes.includes(guardiaoObj.nome) && monstros.some((m) => m.chefe && m.vida > 0)) vencerGuardiao();
    if ('arena' in r) receberArena(r.arena, r.monstros);
    herdar();
    const s = new Map(r.monstros.map((v) => [v.id, v]));
    for (const m of monstros) {
      if (!m.id) continue;
      const v = s.get(m.id) || { x: m.origem[0], z: m.origem[1], vida: m.vidaMax };
      const vida = v.vida - danos.reduce((t, d) => t + (d.id === m.id ? d.valor : 0), 0); // o que eu ainda não mandei
      if (m.coroa) { // o Guardião: só a vida vem do servidor (o movimento é o roteiro de cada aparelho)
        if (m.vida > 0 && v.vida <= 0) { m.vida = 0; m.sprite.visible = false; fumaca(m.x, m.z, m.sprite.position.y); vencerGuardiao(); }
        else if (m.vida > 0 && s.has(m.id)) { // a vida (que cresce com o grupo) é a do servidor, menos o que eu ainda não mandei
          m.vidaMax = Math.max(m.vidaMax, v.vida); m.vida = Math.max(vida, chefe?.piso?.() ?? 0);
        }
        continue;
      }
      m.servidor = !assistindo && meu(m) ? null : [v.x, v.z];
      if (m.vida > 0 && v.vida <= 0) { sumir(m); premiar(m, false); continue; } // um amigo derrubou
      if (m.vida <= 0 && vida > 0) { // renasceu
        Object.assign(m, { x: v.x, z: v.z, vida, estado: 'dorme', acertei: false, premiado: false, enviado: { x: v.x, z: v.z } });
        m.sprite.visible = true; posicionar(m); continue;
      }
      if (m.vida > 0 && vida > 0) m.vida = vida;
    }
    // amigos
    const vistos = new Set();
    for (const a of r.amigos) {
      vistos.add(a.id);
      let o = amigos.get(a.id);
      if (!o) {
        const sprite = criarBoneco(a.classe); sprite.rotation.y = Math.PI - (a.a ?? 0); mundo.cena.add(sprite);
        o = { sprite, x: a.x, z: a.z, pulso: 0, golpes: a.golpes };
        amigos.set(a.id, o);
      }
      if (a.golpes > o.golpes) { // atacou: o boneco faz o golpe do combo, e flecha ou dardo aparecem (só para ver; o dano é o que o servidor somou)
        o.golpeT = 0; o.combo = a.combo ?? 1;
        som(SOM_ATAQUE[T.classes[a.classe]?.ataque.tipo], a, 0.6);
        const at2 = T.classes[a.classe]?.ataque;
        if (at2 && (at2.tipo === 'flecha' || at2.tipo === 'dardo')) {
          const dx = Math.sin(a.a), dz = -Math.cos(a.a), y = mundo.alturaEm(a.x, a.z) + 0.6;
          const sp = at2.tipo === 'flecha' ? mundo.criarFlecha(a.x + dx * 0.4, y, a.z + dz * 0.4, dx, 0, dz) : mundo.magias.projetil(at2.tipo, a.x + dx * 0.4, y, a.z + dz * 0.4);
          sp.position.y = y;
          projeteis.push({ s: sp, x: a.x + dx * 0.4, y, z: a.z + dz * 0.4, dx, dy: 0, dz, v: at2.velocidade, resta: at2.alcance, dano: 0, visual: true });
        }
      }
      // os mercenários do amigo: um boneco para cada, que desliza até onde ele está no aparelho do amigo
      o.mercs ||= [];
      const lista = Array.isArray(a.mercs) ? a.mercs.filter((x) => T.classes[x.c]) : [];
      while (o.mercs.length > lista.length) o.mercs.pop().sprite.removeFromParent();
      lista.forEach((x, i) => {
        let mm = o.mercs[i];
        if (!mm || mm.classe !== x.c) { mm?.sprite.removeFromParent(); const sp = criarBoneco(x.c); mundo.cena.add(sp); mm = o.mercs[i] = { sprite: sp, classe: x.c, x: x.x, z: x.z, passo: 0, golpes: x.g, golpeT: -1, combo: 1 }; }
        if (x.g > mm.golpes) { mm.golpeT = 0; mm.combo = (mm.combo % 3) + 1; }
        Object.assign(mm, { nome: x.nm, nivel: x.n, vida: x.v, vidaMax: x.vm || 1, tx: x.x, tz: x.z, ta: x.a, golpes: x.g });
      });
      if ((a.pet || null) !== (o.pet?.id || null) || !!a.petAdulto !== !!o.pet?.adulto) { o.pet?.corpo.removeFromParent(); o.pet = a.pet && T.pets[a.pet] ? novoPet(a.pet, a.x, a.z, !!a.petAdulto) : null; }
      Object.assign(o, { id: a.id, nome: a.nome, classe: a.classe, nivel: a.nivel, vida: a.vida, vidaMax: a.vidaMax, golpes: a.golpes, tx: a.x, tz: a.z, ta: a.a, vx: a.vx, vz: a.vz, px: a.x, pz: a.z, recebido: performance.now() });
    }
    for (const [id, o] of amigos) if (!vistos.has(id)) { o.sprite.removeFromParent(); o.pet?.corpo.removeFromParent(); for (const mm of o.mercs || []) mm.sprite.removeFromParent(); amigos.delete(id); }
    for (const a of r.ajudas) {
      if (ajudasVistas.has(a.n)) continue;
      ajudasVistas.add(a.n);
      alvoAjuda = { nome: a.nome, x: a.x, z: a.z, ate: performance.now() + 30_000 };
      toast(`${a.nome} pediu ajuda! Siga a seta.`, 3);
      som('ajuda');
      navigator.vibrate?.([80, 60, 80]);
    }
  }

  // ---------- vila (marco 7): loja, ferreiro, curandeira, mural, mochila e viagem. Cada uma devolve um texto para a tela ----------
  const gastar = (n) => { if (ouroAgora() < n) return false; eventos.push({ gastar: n }); sincronizar(); som('ouro'); return true; };
  const semOuro = (n) => `Falta ouro: custa ${n} e você tem ${ouroAgora()}.`;
  const vila = {
    // o que o herói já descobriu (os livros da casa): monstros que venceu, Guardiões (do grupo e as relíquias dele) e pets
    livro: () => ({ heroi: dados.nome, contas: f.contas || {}, pets: f.pets || [], petVitorias: f.petVitorias || {}, vencidos: [...new Set([...G.guardioes, ...(f.reliquias || [])])] }),
    ouro: ouroAgora,
    /** Arena dos Desafios (o organizador). */
    arena: {
      liberada: () => desafiaveis(T, vila.livro()).chefes.includes(T.arena.libera),
      opcoes: () => desafiaveis(T, vila.livro()),
      andamento: () => arenaAgora,
      async comecar(escolha) {
        try {
          await efeitos.servidor('salvar', { ficha: fichaParaSalvar() }); // o servidor confere o que já foi vencido pela ficha
          const r = await efeitos.servidor('arena', { op: 'comecar', ...escolha });
          if (r.andamento) toast('Já tem um desafio em andamento: entrando nele.', 3);
          return '';
        } catch (e) { return e.message || 'Não deu para começar.'; }
      },
    },
    /** Os amigos nesta ala, para dar ouro ou item (marco 20). */
    amigos: () => [...amigos].map(([id, a]) => ({ id, nome: a.nome })),
    darOuro(para, n) {
      if (!amigos.has(para)) return 'O amigo não está mais nesta ala.';
      if (ouroAgora() < n) return `Você só tem ${ouroAgora()} de ouro.`;
      eventos.push({ presente: para, valor: n }); sincronizar(); som('ouro');
      return `Deu ${n} de ouro para ${amigos.get(para).nome}.`;
    },
    darItem(para, id) {
      const i = f.mochila.findIndex((x) => x.id === id);
      if (i < 0) return '';
      if (!amigos.has(para)) return 'O amigo não está mais nesta ala.';
      const [item] = f.mochila.splice(i, 1);
      eventos.push({ presente: para, item }); salvar(true); sincronizar();
      return `Deu ${I.nomeItem(T, item)} para ${amigos.get(para).nome}.`;
    },
    estoque: () => I.estoque(T, dados.classe, G.guardioes.length),
    /** O carcereiro (depois da ala 4): armaduras pesadas, azuis, no nível mais alto da loja. */
    pesadas: () => ['malha', 'couro'].map((b) => ({ id: `pesada-${b}`, t: 'armadura', b, r: 'azul', n: I.nivelLoja(T, G.guardioes.length), m: 0 })),
    comprarPocao() { if (f.pocoes >= 99) return 'Não cabe mais poção.'; if (!gastar(T.vila.pocao)) return semOuro(T.vila.pocao); f.pocoes++; salvar(true); return 'Comprou uma poção.'; },
    comprar(item, p = I.preco(T, item)) {
      if (f.mochila.length >= T.itens.mochila) return 'A mochila está cheia. Venda alguma coisa antes.';
      if (!gastar(p)) return semOuro(p);
      f.mochila.push({ ...item, id: I.novoId() }); salvar(true);
      return `Comprou ${I.nomeItem(T, item)}.`;
    },
    vender(id) {
      const i = f.mochila.findIndex((x) => x.id === id);
      if (i < 0) return '';
      const [item] = f.mochila.splice(i, 1), p = I.precoVenda(T, item);
      eventos.push({ receber: p }); sincronizar(); som('ouro'); salvar(true);
      return `Vendeu ${I.nomeItem(T, item)} por ${p} ouro.`;
    },
    equipar(id) {
      const i = f.mochila.findIndex((x) => x.id === id);
      if (i < 0) return '';
      const item = f.mochila[i], pode = I.podeUsar(T, item, dados.classe, at());
      if (!pode.ok) return pode.motivo;
      f.mochila.splice(i, 1);
      if (f[item.t]) f.mochila.push(f[item.t]);
      f[item.t] = item; h.mana = Math.min(h.mana, manaMax()); h.vida = Math.min(h.vida, vidaMax()); salvar(true);
      return `Equipou ${I.nomeItem(T, item)}.`;
    },
    tirar(t) {
      if (!f[t]) return '';
      if (f.mochila.length >= T.itens.mochila) return 'A mochila está cheia.';
      f.mochila.push(f[t]); f[t] = null; h.mana = Math.min(h.mana, manaMax()); h.vida = Math.min(h.vida, vidaMax()); salvar(true);
      return 'Guardou na mochila.';
    },
    /** A relíquia equipada (marco 17): uma por vez; null tira. */
    reliquias: () => f.reliquias.map((id) => ({ id, ...T.reliquias[id], ativa: f.reliquia === id })),
    usarReliquia(id) {
      if (id !== null && !f.reliquias.includes(id)) return '';
      f.reliquia = id; h.mana = Math.min(h.mana, manaMax()); h.vida = Math.min(h.vida, vidaMax()); salvar(true);
      return id ? `Equipou ${T.reliquias[id].nome}.` : 'Guardou a relíquia.';
    },
    melhorar(t) {
      const item = f[t]; if (!item) return 'Equipe primeiro.';
      const c = I.custoMelhorar(T, item);
      if (c === null) return 'Já está no máximo (+3).';
      if (!gastar(c)) return semOuro(c);
      item.m++; som('bloqueio'); salvar(true);
      return `${I.nomeItem(T, item)}: ficou mais forte!`;
    },
    // encantos da Ferreira (marco 15) e pets da Tratadora (marco 14)
    encantar(e) {
      const pode = I.podeEncantar(T, f.arma, e, G.guardioes.length);
      if (!pode.ok) return f.arma ? pode.motivo : 'Equipe uma arma primeiro.';
      const c = I.custoEncanto(T, f.arma, e);
      if (!gastar(c)) return semOuro(c);
      f.arma.e = e; som('bloqueio'); salvar(true);
      return `${I.nomeItem(T, f.arma)}: o encanto pegou!`;
    },
    guardioes: () => G.guardioes.length,
    /** A casa do grupo (marco 31): o canto aberto (as opções de tabelas.casa e a que está lá), comprar (o servidor confere o ouro) e dormir. */
    movel: () => cantoAberto && { slot: cantoAberto.nome, ...T.casa.moveis[cantoAberto.nome], atual: G.casa[cantoAberto.nome] || null },
    async comprarMovel(op) {
      const slot = cantoAberto?.nome, d = slot && T.casa.moveis[slot].opcoes[op];
      if (!d) return '';
      if (G.casa[slot] === op) return 'Esse já está na casa.';
      if (ouroAgora() < d.preco) return semOuro(d.preco);
      try {
        const r = await efeitos.servidor('movel', { movel: slot, opcao: op });
        ouro = r.ouro; G.casa = r.casa; casa?.atualizar(); som('bau');
        return `${d.nome} na casa! É do grupo todo.`;
      } catch (e) { return e.message || 'Sem conexão. Tente de novo.'; }
    },
    dormir() {
      h.vida = vidaMax(); h.mana = manaMax();
      for (const m of mercs) m.d.vida = m.s.vidaMax;
      som('santuario'); salvar(true);
      return 'Que soneca boa! Vida e mana cheias.';
    },
    /** O caderno do pescador (marco 30): cada peixe, o recorde do grupo e o meu maior. */
    peixes: () => Object.entries(T.pesca.peixes).map(([id, d]) => ({ id, nome: d.nome, noite: !!d.noite, recorde: G.recordes[id] || null, meu: f.peixes[id] || 0 })),
    /** Mercenários (marco 22): os contratados, os candidatos (um de cada classe, nível perto do herói), contratar e dispensar. */
    mercenarios: () => mercs.map((m) => ({ id: m.d.id, nome: m.d.nome, classe: m.d.classe, nivel: m.d.nivel, vida: Math.round(m.d.vida), vidaMax: m.s.vidaMax, dano: m.s.dano, alcance: m.s.alcance, cura: m.s.cura })),
    candidatos: () => Object.keys(TM.classes).map((classe, i) => {
      const nivel = Math.max(1, Math.min(T.heroi.nivelMaximo, f.nivel + [-1, 0, 1, 0][i % 4]));
      return { classe, nivel, nome: TM.nomes[Math.floor(hash(`${classe}:${f.nivel}:${f.mercenarios.map((m) => m.id).join()}`) * TM.nomes.length)], preco: Math.round(porNivel(TM.preco, nivel)) };
    }),
    contratar(c) {
      if (f.mercenarios.length >= TM.max) return `No máximo ${TM.max} mercenários.`;
      if (!gastar(c.preco)) return semOuro(c.preco);
      const d = { id: I.novoId(), classe: c.classe, nivel: c.nivel, nome: c.nome, vida: 0 };
      d.vida = statsMerc(d).vidaMax;
      f.mercenarios.push(d); mercs.push(novoMerc(d, mercs.length)); salvar(true);
      return `${c.nome} agora luta com você!`;
    },
    dispensar(id) {
      const i = mercs.findIndex((m) => m.d.id === id);
      if (i < 0) return '';
      const [m] = mercs.splice(i, 1);
      m.sprite.removeFromParent(); f.mercenarios.splice(f.mercenarios.indexOf(m.d), 1); salvar(true);
      return `${m.d.nome} foi embora. Obrigado pelos serviços!`;
    },
    /** A missão do morador (marco 21): a etapa de agora, quanto falta e se está pronta para entregar. null: ele não tem missão. */
    missaoDe(npc) {
      const id = Object.keys(T.missoes || {}).find((k) => T.missoes[k].npc === npc);
      if (!id) return null;
      const d = T.missoes[id], i = etapaDe(id), et = d.etapas[i], n = et ? f.contas[et.alvo] || 0 : 0;
      return { id, d, etapa: i, total: d.etapas.length, et, feito: et ? Math.min(n, et.quantos) : 0, pronta: !!et && n >= et.quantos, acabou: !et };
    },
    entregarMissao(id) {
      const d = T.missoes[id], i = etapaDe(id), et = d.etapas[i];
      if (!et || (f.contas[et.alvo] || 0) < et.quantos) return '';
      f.missoes[id] = i + 1; ganharXp(et.xp);
      if (i + 1 < d.etapas.length) { if (et.ouro) { eventos.push({ receber: et.ouro }); sincronizar(); } som('ouro'); salvar(true); return `"${et.fim}" +${et.xp} XP${et.ouro ? ` e +${et.ouro} ouro` : ''}.`; }
      const p = d.premio, item = { id: I.novoId(), t: p.t, b: p.b, r: p.r, n: Math.min(T.heroi.nivelMaximo, f.nivel), m: 0 };
      eventos.push({ receber: p.ouro }); sincronizar();
      f.mochila.push(item); if (p.pocoes) f.pocoes = Math.min(99, f.pocoes + p.pocoes);
      som('nivel'); salvar(true);
      return `"${et.fim}" Prêmio: ${I.nomeItem(T, item)} (${I.raridade(T, item).nome}), +${p.ouro} ouro${p.pocoes ? ` e ${p.pocoes} poções` : ''}. Está na mochila!`;
    },
    /** A Mercadora Noturna (marco 21): itens raros sorteados pela noite (iguais para todos naquela noite), a um preço maior. */
    noturna() {
      const noite = Math.floor(Date.now() / 1000 / T.dia.ciclo), nv = I.nivelLoja(T, G.guardioes.length);
      // a primeira é uma arma; as outras, peças diferentes entre si (espalhadas pela lista a partir do sorteio da noite)
      return Array.from({ length: T.noturna.itens }, (_, i) => ({ ...I.itemQueCai(T, dados.classe, nv, [i ? 0.9 : 0, (hash(`n${noite}`) + i / T.noturna.itens) % 1, 0], 0, `noite-${i}`), r: T.noturna.raridade }));
    },
    precoNoturna: (item) => Math.round(I.preco(T, item) * T.noturna.preco),
    pets: () => I.lojaPets(T, f.pets, f.nivel, f.petVitorias),
    petAtivo: () => f.pet,
    comprarPet(id) {
      const p = T.pets[id];
      if (!p || f.pets.includes(id)) return '';
      if (p.premio) return 'Este não se compra: é o prêmio do fim do Ato 2.';
      if (f.nivel < p.nivel) return `${p.nome} só vai com heróis do nível ${p.nivel} para cima.`;
      if (!gastar(p.preco)) return semOuro(p.preco);
      f.pets.push(id);
      const antes = f.pet;
      levarPet(id);
      return `${p.nome} agora é seu e vai com você para todo lado!${antes ? ` ${T.pets[antes].nome} foi para o quintal da Casa dos Heróis.` : ''}`;
    },
    escolherPet(id) {
      if (id !== null && !f.pets.includes(id)) return '';
      return levarPet(id);
    },
    pergaminho() {
      if (h.mana >= manaMax()) return 'Sua mana já está cheia.';
      if (!gastar(T.vila.pergaminho)) return semOuro(T.vila.pergaminho);
      h.mana = manaMax(); som('santuario'); salvar(true);
      return 'As letras brilharam: a mana voltou toda.';
    },
    sopa() {
      if (h.vida >= vidaMax()) return 'Você já está de barriga cheia.';
      if (!gastar(T.vila.sopa)) return semOuro(T.vila.sopa);
      h.vida = vidaMax(); som('pocao'); salvar(true);
      return 'Que sopa! A vida voltou toda.';
    },
    curar() {
      if (h.vida >= vidaMax() && h.mana >= manaMax()) return 'Você já está novo em folha.';
      if (!gastar(T.vila.cura)) return semOuro(T.vila.cura);
      h.vida = vidaMax(); h.mana = manaMax(); curarMercs(); som('santuario'); salvar(true);
      return 'Novo em folha!';
    },
    pedidos: () => mural.map((p) => ({ ...p, def: I.pedidoDef(T, p), pronto: I.pedidoPronto(T, p) })).filter((p) => p.def),
    entregar(id) {
      const p = mural.find((x) => x.id === id);
      if (!p || !I.pedidoPronto(T, p)) return '';
      const d = I.pedidoDef(T, p);
      mural = mural.filter((x) => x !== p); // o servidor põe o próximo pedido no lugar
      eventos.push({ entregar: id }); sincronizar(); som('ouro');
      ganharXp(d.xp); salvar(true);
      return `Pedido entregue: +${d.ouro} ouro para todos e +${d.xp} XP para você.`;
    },
    /** Para onde dá para viajar de um santuário: a Vila e os santuários acesos pelo grupo. */
    destinos() {
      const l = [{ nome: T.alas[0], ala: 0, x: null, z: null }];
      if (G.guardioes.includes('malvar')) l.push({ nome: 'Desafio da Semana (Catacumbas)', ala: 998, x: null, z: null }); // depois do fim
      for (const k of G.acesos) { const [n, xy] = k.split(':'), [x, y] = xy.split(',').map(Number); if (+n !== 0 && +n !== 998) l.push({ nome: `${T.alas[+n] || T.alasAto2?.[n] || (catacumba(+n) ? `Catacumbas, andar ${+n - 6}` : 'Ala ' + n)} · santuário`, ala: +n, x: x + 0.5, z: y + 1.5 }); }
      return l.filter((d) => !(d.ala === ala.numero && (d.x === null || Math.hypot(d.x - h.x, d.z - h.z) < 3)));
    },
  };
  /** A ficha como fica ao chegar em outra ala (pos null: na chegada dela). */
  const fichaParaViajar = (n, x, z, a = 0) => ({ ...fichaParaSalvar(), ala: n, pos: x === null ? null : { x, z, a } });

  return { verCena, heroi: h, grupo: G, classe, ficha: f, pontaVara, monstros, refazerCorpos, projeteis, chefeAgora: () => chefe, amigos, passo, assistir, paraEnviar, receber, painel, gastarPonto, fichaParaSalvar, fichaParaViajar, vidaMax, manaMax, vila, classeId: dados.classe };
}
