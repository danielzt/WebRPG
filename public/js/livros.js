// Os dois livros da Casa dos Heróis (marco 35): o Livro dos Monstros e o Livro dos Pets. Quem ainda não foi descoberto é
// só a silhueta; depois aparece em 3D detalhado, girando. Os números vêm das tabelas e as moradas das alas (api/tabelas);
// aqui só os textos que não existem em outro lugar. L é o que o herói sabe: jogo.vila.livro().
import * as THREE from '../vendor/three-0.187.0/three.module.min.js';
import * as arte from './arte.js';
import { criarMonstro3d, modo } from './monstros3d.js';
import { textoBonus } from './itens.js';

/** [quem é, como se defender (ou o ponto fraco, nos Guardiões)] */
export const NOTAS = {
  gosma: ['Geleia pulante que adora cair no colo de quem passa.', 'Pula devagar: dê um passo de lado e bata.'],
  rato: ['Rato gigante e guloso, sempre em bando atrás de queijo.', 'Vêm muitos juntos: golpes que acertam vários ajudam.'],
  morcego: ['Dorme de cabeça para baixo e acorda de mau humor.', 'Quando ele piscar lá no alto, esquive: vem o mergulho.'],
  goblin: ['Pequeno, verde e convencido. Rouba chaves por esporte.', 'Bate rápido de perto: recue entre os golpes.'],
  golem: ['Pilha de pedra que anda devagar e bate pesado.', 'É lento: bata e saia antes do soco.'],
  livro: ['Fugiu da estante e não quer voltar de jeito nenhum.', 'Mergulha como o morcego: esquive no aviso.'],
  sombra: ['Some no escuro e reaparece atrás de você.', 'Sumiu? Vire-se: ela volta pelas costas.'],
  aranha: ['Redondinha, de olhos curiosos, e morde rápido.', 'Corre muito: espere ela chegar e acerte.'],
  'armadura-viva': ['Parece enfeite de corredor… até você chegar perto.', 'Olho roxo aceso? Ataque primeiro.'],
  cogumelo: ['Pula atrás de quem pisa na mata.', 'Esquive o pulo e bata quando ele cair.'],
  lobinho: ['Filhote feito de folhas que corre em matilha.', 'Fique de costas para a parede.'],
  abelha: ['Gorducha demais para voar direito, mas tenta.', 'Zumbe antes do mergulho: esquive.'],
  caranguejo: ['Anda de lado e belisca de frente.', 'Ataque pelos lados.'],
  sapo: ['Vem em bando, coaxando e pulando.', 'Golpes em área ajudam.'],
  peixe: ['Aprendeu a voar e não para de se exibir.', 'Esquive o mergulho e acerte na volta.'],
  tentaculo: ['Um braço do Kraken: não anda, mas não deixa ninguém passar.', 'Corte todos para deixar o Kraken exposto.'],
  formiga: ['Sozinha é fraquinha; o problema é que são dezenas.', 'Golpe giratório e magias de área.'],
  'formiga-soldado': ['Mandíbula grande, coração mole.', 'Morde forte: recue depois de cada golpe.'],
  besouro: ['Carapaça dura como panela.', 'Aguenta muito: paciência e poções.'],
  cabra: ['Corre e dá chifrada em quem estiver no caminho.', 'Abaixou a cabeça? Saia da frente.'],
  'morcego-cristal': ['Primo de gelo do morcego, brilha no escuro.', 'Mergulha com aviso: esquive.'],
  'urso-gelo': ['Grandão e friorento, de abraço perigoso.', 'Bate forte: use o escudo ou a esquiva.'],
  reflexo: ['Seu reflexo no espelho, só que com outras ideias.', 'Some e volta atrás de você: vire-se.'],
  gargula: ['Estátua de telhado que resolveu voar.', 'Esquive o mergulho.'],
  'armadura-espelhada': ['Armadura polida que se acha linda.', 'Parada como enfeite: ataque primeiro.'],
  'rei-gosmas': ['O rei das gosmas, com uma coroa que não para no lugar.', 'Na metade ele se divide: derrube a coroa.'],
  'cozinheiro-pedra': ['Virou pedra esperando alguém elogiar a sopa.', 'Perto do forno fica lento; se errar a investida, fica tonto.'],
  grimorio: ['Livro de magia mal-humorado que lê tudo em voz alta.', 'Fogo dói o dobro; nas runas, pise nas apagadas.'],
  'rainha-aranha': ['Tece teias e chama as filhas para ajudar.', 'Luz! Leve-a para perto das tochas acesas.'],
  'cavaleiro-onix': ['Dança valsa no xadrez e só pisa nas casas escuras.', 'Faça-o bater num espelho: a guarda abre.'],
  malvar: ['O vaidoso que quebrou a Pedra da Aurora.', 'Só leva dano cheio quando para para se admirar.'],
  'carvalho-anciao': ['Árvore velhinha acordada por um feitiço.', 'Fogo dói mais nele.'],
  'kraken-cristal': ['Polvo de cristal que mora no poço do lago.', 'Corte os tentáculos e bata enquanto ele está exposto.'],
  'imperatriz-formigas': ['Manda no formigueiro e cava túneis num piscar.', 'Quando ela cavar, saia de cima do tremor.'],
  'dragao-inverno': ['Sopra gelo em leque e vive reclamando do frio.', 'Os braseiros acesos do ninho o enfraquecem.'],
  'malvar-magnifico': ['Malvar de volta, gigante e mais vaidoso que nunca.', 'Na Pose leva o dobro de dano.'],
};
/** Quem não está escrito em nenhuma ala (nasce na luta): em que ala anotar. */
const SO_NA_LUTA = { tentaculo: 1002 };
const JEITO = { corpo: 'Vem até você e bate de perto', enxame: 'Vem em bando, rapidinho', mergulho: 'Voa e mergulha (avisa antes)', sombra: 'Some e reaparece atrás de você' };

const alasDe = (T, t) => T.moradas.monstros[t] || (SO_NA_LUTA[t] ? [SO_NA_LUTA[t]] : []);
const nomeAla = (T, n) => T.moradas.alas[n]?.nome || '?';

// ---------- o que o herói já descobriu ----------
export const vistoGuardiao = (L, g) => L.vencidos.includes(g);
/** Venceu um (a ficha conta) ou o Guardião de uma ala onde ele mora já caiu (para quem jogou antes de haver a conta). */
export const vistoMonstro = (T, L, t) => (L.contas[t] || 0) > 0
  || Object.entries(T.moradas.guardioes).some(([g, ala]) => vistoGuardiao(L, g) && alasDe(T, t).includes(ala));
export const vistoPet = (L, p) => L.pets.includes(p);

/** As páginas duplas: a capa e, ala por ala, os monstros que aparecem ali primeiro e depois o Guardião numa folha só dele. */
export function folhasMonstros(T, porPagina) {
  const folhas = [{ capa: true, indice: [] }];
  for (const ala of T.alasProntas) {
    const bichos = Object.keys(T.monstros).filter((t) => alasDe(T, t)[0] === ala);
    const chefe = Object.keys(T.moradas.guardioes).find((g) => T.moradas.guardioes[g] === ala);
    if (!bichos.length && !chefe) continue;
    folhas[0].indice.push({ ala, folha: folhas.length, bichos, chefe });
    for (let i = 0; i < bichos.length; i += porPagina * 2) folhas.push({ ala, bichos: bichos.slice(i, i + porPagina * 2) });
    if (chefe) folhas.push({ ala, chefe });
  }
  return folhas;
}
export function folhasPets(T, porPagina) {
  const pets = Object.keys(T.pets), folhas = [{ capa: true }];
  for (let i = 0; i < pets.length; i += porPagina * 2) folhas.push({ pets: pets.slice(i, i + porPagina * 2) });
  return folhas;
}

export function fichaMonstro(T, t) {
  const d = T.monstros[t], alas = alasDe(T, t), nivel = T.moradas.alas[alas[0]]?.nivel || 1;
  const conta = ([base, mais]) => Math.round(base + mais * nivel);
  return {
    nome: d.nome, onde: alas.map((n) => nomeAla(T, n)).join(', '), nivel, vida: conta(d.vida), ataque: conta(d.dano),
    passo: !d.velocidade ? 'não sai do lugar' : d.velocidade < 1.4 ? 'lento' : d.velocidade < 2.1 ? 'ligeiro' : 'muito rápido',
    jeito: d.disfarce ? 'Finge ser enfeite até você chegar perto' : JEITO[d.comportamento] || JEITO.corpo,
  };
}
export function fichaGuardiao(T, g) {
  const d = T.guardioes[g], r = T.reliquias[g];
  return { nome: d.nome, onde: nomeAla(T, T.moradas.guardioes[g]), nivel: d.nivel, vida: d.vida, ataque: d.dano, premio: `${d.ouro} ouro e ${d.xp} XP`, reliquia: r ? `${r.nome} (${textoBonus(r)})` : '' };
}
export function comoGanhar(T, p) {
  const d = T.pets[p];
  if (d.premio) return `Prêmio por vencer ${T.guardioes[d.premio].nome}.`;
  return `Com a Tratadora Lia, na Horta da Vila: ${d.preco} ouro, a partir do nível ${d.nivel}.`;
}

// ---------- as figuras: um só desenhista 3D para o livro todo (o celular tem poucos) ----------
let pintor = null, camera = null, quadro = 0;
function desenhista() {
  if (pintor && !pintor.getContext().isContextLost()) return pintor;
  pintor = new THREE.WebGLRenderer({ alpha: true });
  pintor.outputColorSpace = THREE.LinearSRGBColorSpace;
  camera = new THREE.PerspectiveCamera(30, 1, 0.1, 30);
  return pintor;
}
/** O quadrinho de um bicho. visto: em 3D detalhado, girando; senão, a silhueta. No modo 2D, o desenho. */
function figura(id, visto, lado, cheias) {
  const c = document.createElement('canvas');
  c.width = c.height = lado; c.className = `figura${visto ? '' : ' silhueta'}`;
  c.setAttribute('role', 'img'); c.setAttribute('aria-label', visto ? 'desenho do bicho' : 'ainda não descoberto');
  const ctx = c.getContext('2d');
  const em2d = () => {
    const img = arte.sprite(arte.SPRITES[id]), k = Math.min(lado / img.width, lado / img.height) * 0.92;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, (lado - img.width * k) / 2, (lado - img.height * k) / 2, img.width * k, img.height * k);
  };
  if (modo.simples) { em2d(); return c; }
  try {
    desenhista();
    const antes = modo.detalhado; modo.detalhado = true; // o livro mostra sempre o detalhado
    const m = criarMonstro3d(id); modo.detalhado = antes;
    const cena = new THREE.Scene(); cena.add(m);
    if (!visto) m.tingir(0.1, 0.07, 0.12);
    m.mexer(0.6, 0.4);
    const caixa = new THREE.Box3().setFromObject(m), tam = caixa.getSize(new THREE.Vector3()), meio = caixa.getCenter(new THREE.Vector3());
    const longe = Math.max(tam.y, tam.x, tam.z * 0.8) * 2 + tam.z * 0.4;
    cheias.push({ c, ctx, cena, m, meio, longe, lado, visto });
  } catch { em2d(); }
  return c;
}
function pintar(f, t) {
  const r = desenhista();
  r.setSize(f.lado, f.lado, false);
  f.m.rotation.y = Math.sin(t * 0.7) * 1.1 + 0.2;
  if (f.visto) f.m.mexer(t * 7, t);
  camera.position.set(f.meio.x, f.meio.y + f.longe * 0.18, f.meio.z + f.longe); camera.lookAt(f.meio);
  r.render(f.cena, camera);
  f.ctx.clearRect(0, 0, f.lado, f.lado);
  f.ctx.drawImage(r.domElement, 0, 0);
}
/** Gira as figuras da folha aberta, uns 30 quadros por segundo, até a janela fechar ou a folha virar. */
function girar(raiz, cheias) {
  cancelAnimationFrame(quadro);
  let ultimo = 0;
  const passo = (ms) => {
    if (raiz.hidden || (cheias.length && !cheias[0].c.isConnected)) return;
    quadro = requestAnimationFrame(passo);
    if (ms - ultimo < 32) return;
    ultimo = ms;
    for (const f of cheias) pintar(f, ms / 1000);
  };
  for (const f of cheias) pintar(f, 0);
  quadro = requestAnimationFrame(passo);
}

// ---------- a tela ----------
function h(tag, props = {}, ...filhos) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (v !== false && v != null) el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...filhos.flat().filter((x) => x != null && x !== false && x !== ''));
  return el;
}
const dado = (rotulo, valor) => h('p', {}, h('b', {}, `${rotulo}: `), String(valor));

/** Abre o livro na janela `raiz`. qual: 'livro-monstros' ou 'livro-pets'. */
export function abrirLivro(raiz, qual, T, L, fechar) {
  const monstros = qual === 'livro-monstros';
  const baixa = matchMedia('(max-height: 520px)').matches; // celular deitado: um bicho por página
  const porPagina = baixa ? 1 : 2, lado = baixa ? 96 : 120, grande = baixa ? 130 : 220;
  const folhas = monstros ? folhasMonstros(T, porPagina) : folhasPets(T, porPagina);
  let n = 0, cheias = [];
  const miolo = h('div', { class: 'folha' }), numero = h('span', { class: 'numero' });

  const monstro = (t) => {
    const visto = vistoMonstro(T, L, t), f = fichaMonstro(T, t), venceu = L.contas[t] || 0;
    return h('article', { class: `bicho${visto ? '' : ' oculto'}` }, figura(t, visto, lado, cheias), h('div', {},
      h('h4', {}, visto ? f.nome : '???'),
      visto ? [h('p', { class: 'nota' }, NOTAS[t]?.[0] || ''), dado('Ataque', `${f.ataque} por golpe · ${f.jeito.toLowerCase()}`), dado('Aguenta', `${f.vida} de vida · ${f.passo}`),
        dado('Defesa', NOTAS[t]?.[1] || ''), dado('Mora', f.onde), venceu ? h('p', { class: 'selo' }, `Você venceu ${venceu}`) : '']
        : [h('p', { class: 'nota' }, 'Ainda não foi anotado. Vença um para descobrir.'), dado('Dizem que mora em', f.onde)]));
  };
  const guardiao = (g) => {
    const visto = vistoGuardiao(L, g), f = fichaGuardiao(T, g);
    return [
      h('div', { class: `pagina chefe${visto ? '' : ' oculto'}` }, h('p', { class: 'faixa' }, `★ Guardião de ${f.onde} ★`), figura(g, visto, grande, cheias), h('h3', {}, visto ? `♛ ${f.nome}` : '???')),
      h('div', { class: 'pagina chefe' }, visto
        ? [h('p', { class: 'nota' }, NOTAS[g]?.[0] || ''), dado('Nível', f.nivel), dado('Vida', `${f.vida} (cresce com o grupo)`), dado('Ataque', `${f.ataque} por golpe`), dado('Ponto fraco', NOTAS[g]?.[1] || ''), dado('Recompensa', f.premio), f.reliquia ? dado('Relíquia', f.reliquia) : '', h('p', { class: 'selo' }, 'Vencido!')]
        : [h('p', { class: 'nota' }, 'Uma página inteira esperando. Dizem que quem vence um Guardião ganha uma relíquia.'), dado('Nível', f.nivel)]),
    ];
  };
  const pet = (p) => {
    const visto = vistoPet(L, p), d = T.pets[p], vitorias = L.petVitorias[p] || 0;
    return h('article', { class: `bicho${visto ? '' : ' oculto'}${d.premio ? ' raro' : ''}` }, figura(p, visto, lado, cheias), h('div', {},
      h('h4', {}, visto ? d.nome : '???'),
      visto ? [h('p', { class: 'nota' }, d.texto), dado('Vitórias juntos', vitorias >= T.petAdulto.vitorias ? 'já é adulto!' : `${vitorias} de ${T.petAdulto.vitorias} para crescer`), dado('Como veio', comoGanhar(T, p))]
        : [dado('Como conseguir', comoGanhar(T, p)), h('p', { class: 'nota' }, d.enfeite ? 'Dizem que é só para fazer companhia.' : 'Dizem que ajuda na aventura.')]));
  };
  const capa = (folha) => {
    if (!monstros) {
      const total = Object.keys(T.pets).length, meus = Object.keys(T.pets).filter((p) => vistoPet(L, p)).length;
      return [h('div', { class: 'pagina capa' }, h('h3', {}, 'Livro dos Pets'), h('p', {}, `Os amigos de ${L.heroi}`), h('p', { class: 'selo' }, `${meus} de ${total} descobertos`)),
        h('div', { class: 'pagina' }, h('p', { class: 'nota' }, 'Todo herói precisa de um amigo de pelo, de pena ou de escama. As silhuetas são os que ainda faltam: cada uma diz como conseguir.'),
          h('p', {}, 'Quem luta junto cresce e fica mais forte.'))];
    }
    const bichos = Object.keys(T.monstros), chefes = Object.keys(T.moradas.guardioes);
    return [h('div', { class: 'pagina capa' }, h('h3', {}, 'Livro dos Monstros'), h('p', {}, `Anotações de ${L.heroi}`),
      h('p', { class: 'selo' }, `Monstros: ${bichos.filter((t) => vistoMonstro(T, L, t)).length} de ${bichos.length}`),
      h('p', { class: 'selo' }, `Guardiões: ${chefes.filter((g) => vistoGuardiao(L, g)).length} de ${chefes.length}`)),
    h('div', { class: 'pagina indice' }, folha.indice.map((i) => {
      const vistos = i.bichos.filter((t) => vistoMonstro(T, L, t)).length;
      return h('button', { type: 'button', onclick: () => virar(i.folha) }, `${nomeAla(T, i.ala)}${i.bichos.length ? ` · ${vistos}/${i.bichos.length}` : ''}${i.chefe && vistoGuardiao(L, i.chefe) ? ' ★' : ''}`);
    }))];
  };

  function virar(para) {
    n = Math.max(0, Math.min(folhas.length - 1, para));
    cheias = [];
    const f = folhas[n];
    let paginas;
    if (f.capa) paginas = capa(f);
    else if (f.chefe) paginas = guardiao(f.chefe);
    else {
      const lista = f.bichos || f.pets, fazer = f.bichos ? monstro : pet;
      paginas = [0, 1].map((i) => h('div', { class: 'pagina' }, f.ala != null && i === 0 ? h('p', { class: 'faixa' }, nomeAla(T, f.ala)) : '', lista.slice(i * porPagina, (i + 1) * porPagina).map(fazer)));
    }
    miolo.className = `folha${f.chefe ? ' do-chefe' : ''}`;
    miolo.replaceChildren(...paginas);
    numero.textContent = `${n + 1} / ${folhas.length}`;
    anterior.disabled = n === 0; seguinte.disabled = n === folhas.length - 1;
    girar(raiz, cheias);
  }

  const anterior = h('button', { type: 'button', onclick: () => virar(n - 1), 'aria-label': 'Página anterior' }, '◀');
  const seguinte = h('button', { type: 'button', onclick: () => virar(n + 1), 'aria-label': 'Próxima página' }, '▶');
  raiz.classList.add('livro');
  raiz.replaceChildren(miolo, h('div', { class: 'rodape' }, anterior, h('button', { type: 'button', onclick: () => virar(0) }, 'Capa'), numero, h('button', { type: 'button', class: 'fechar', onclick: fechar }, 'Fechar'), seguinte));
  raiz.hidden = false;
  virar(0);
}
