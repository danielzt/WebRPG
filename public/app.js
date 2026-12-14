// Castelo Lume: telas de entrada, depois a ala em 3D com o herói (combate.js). Endereço: /webrpg/?fps&h=150
// Para testes: ?token=… entra direto com o herói, ?pos=x,z,graus muda onde ele começa, ?ala=N troca a ala.
import * as THREE from './vendor/three-0.187.0/three.module.min.js';
import { api, errorText, SESSAO } from './api.js';
import { montarAla, naHora } from './js/mundo3d.js';
import { criarControles } from './js/controles.js';
import { abrirTelas } from './js/telas.js';
import { criarJogo } from './js/combate.js';
import * as arte from './js/arte.js';
import * as sons from './js/sons.js';
import { abrirBalcao } from './js/balcao.js';
import { criarCena } from './js/cena.js';
import { criarBoneco } from './js/bonecos.js';
import { modo } from './js/monstros3d.js';
import { criarMapa, textoContagem } from './js/mapa.js';
import * as golpes from './js/golpes.js';
import { criarMao } from './js/mao3d.js';
import { assistir } from './js/assistir.js';

THREE.ColorManagement.enabled = false; // contas de cor direto no sRGB, como na cena de referência

const q = new URLSearchParams(location.search);
const ALTURA = Math.min(400, Math.max(80, +q.get('h') || 150)); // linhas da imagem: pouca = mais pixelado e mais leve
const OLHO = 0.7; // olhos a 0,7 casa do chão: o estrado de meia casa fica abaixo do olhar
const $ = (s) => document.querySelector(s);
const tela = $('#tela'), hud = $('#hud'), armaCv = $('#espada'), telas = $('#telas');

let tabelas;
try { tabelas = await api('tabelas'); } catch (e) { telas.textContent = errorText(e); throw e; }

// ---------- three.js em baixa resolução ----------
const renderer = new THREE.WebGLRenderer({ canvas: tela, antialias: false, powerPreference: 'high-performance' });
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
renderer.setPixelRatio(1);
const cena = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, 2, 0.05, 60);
// menu "Nitidez": as linhas da imagem. Liso é a resolução da própria tela.
const NITIDEZ = {
  pixelado: () => ALTURA,
  médio: () => 360,
  liso: () => Math.min(1440, Math.round(innerHeight * devicePixelRatio)),
};
let nitidez = localStorage.getItem('lume.nitidez');
if (!NITIDEZ[nitidez]) nitidez = 'liso'; // o padrão (decisão de 2026-12-12)
let W = 0, H = 0;
function ajustar() {
  const aspecto = innerWidth / innerHeight;
  H = NITIDEZ[nitidez](); W = Math.round(H * aspecto);
  renderer.setSize(W, H, false);
  armaCv.width = W; armaCv.height = H;
  camera.aspect = aspecto;
  camera.fov = 2 * Math.atan(Math.tan((70 / 2) * Math.PI / 180) / aspecto) * 180 / Math.PI; // 70° na horizontal
  camera.updateProjectionMatrix();
}
addEventListener('resize', ajustar);
ajustar();

// ---------- controles e botões de toque ----------
const controles = criarControles(hud, { aoMudarModo: (m) => { document.body.dataset.modo = m; } });
document.body.dataset.modo = controles.modo;
for (const b of document.querySelectorAll('#hud [data-acao]')) {
  const acao = b.dataset.acao;
  b.addEventListener('pointerdown', (e) => { e.stopPropagation(); b.setPointerCapture(e.pointerId); controles.segurar(acao, true); });
  for (const ev of ['pointerup', 'pointercancel']) b.addEventListener(ev, () => controles.segurar(acao, false));
}
const anel = $('#joystick'), bolinha = anel.firstElementChild;

// ---------- som: o navegador só deixa tocar depois de um toque ou tecla ----------
for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, sons.ligar, { capture: true });
// ---------- menu: câmera, som e sair (botão MENU, ou Esc/Tab no teclado) ----------
const menu = $('#menu');
const AJUDA_CONTROLE = `Controle
Analógico esquerdo: andar · direito: girar e olhar
A pular · B esquiva · X ou RT atacar · Y usar
LB e RB: habilidades 1 e 2 · direcional: 3 a 6
LT poção · L3 correr · R3 pedir ajuda
Select ficha · Start menu
Nos menus: direcional escolhe, A confirma, B fecha`;
let terceira = localStorage.getItem('lume.camera') === '3';
const mostrarMenu = () => {
  menu.querySelector('.camera').textContent = `Câmera: ${terceira ? '3ª pessoa (vê o herói)' : '1ª pessoa'}`;
  menu.querySelector('.som').textContent = `Som: ${sons.ligado() ? 'ligado' : 'desligado'}`;
  menu.querySelector('.musica').textContent = `Música: ${sons.musicaLigada() ? 'ligada' : 'desligada'}`;
  menu.querySelector('.simples').textContent = `Desenho: ${NOME_DESENHO[desenho()]}`;
  menu.querySelector('.nitidez').textContent = `Nitidez: ${nitidez}`;
  menu.querySelector('.vila').disabled = alaAtual?.numero === 0;
  menu.querySelector('.minimapa').textContent = `Minimapa: ${localStorage.getItem('lume.minimapa') !== '0' ? 'ligado' : 'desligado'}`;
  menu.querySelector('.dica').textContent = controles.temControle ? AJUDA_CONTROLE : controles.modo === 'toque' ? '' : 'Teclado: V troca a câmera, M abre o mapa, K liga e desliga o som. O minimapa liga e desliga aqui no menu.';
};
const mostrarSom = () => mostrarMenu();
const alternarSom = () => { sons.alternar(); mostrarMenu(); };
const trocarCamera = () => { terceira = !terceira; localStorage.setItem('lume.camera', terceira ? '3' : '1'); mostrarMenu(); };
const abrirMenu = (abrir = menu.hidden) => {
  menu.hidden = !abrir;
  if (!abrir) return;
  mapa.hidden = true; // uma tela por vez
  mostrarMenu(); document.exitPointerLock?.();
  menu.querySelector('.contagem').textContent = jogo && mapaAla ? textoContagem(mapaAla.contagem(jogo.grupo)) : ''; // marco 19
};
$('#abrirMenu').addEventListener('pointerdown', (e) => { e.stopPropagation(); if (jogo) abrirMenu(); });

// ---------- o mapa da ala (marco 19): tecla N, botão MAPA ou pelo menu ----------
const mapa = $('#mapa');
let mapaAla = null, alaAtual = null;
function abrirMapa(abrir = mapa.hidden) {
  mapa.hidden = !abrir;
  if (!abrir || !jogo || !mapaAla) return;
  menu.hidden = true; // uma tela por vez
  document.exitPointerLock?.();
  const g = alaAtual.objetos.find((o) => o.tipo === 'guardiao');
  mapa.querySelector('h2').textContent = alaAtual.nome;
  mapaAla.desenhar(mapa.querySelector('canvas'), { heroi: jogo.heroi, amigos: [...jogo.amigos.values()], grupo: jogo.grupo, ficha: jogo.ficha, guardiaoVencido: !!g && jogo.grupo.guardioes.includes(g.nome) });
  mapa.querySelector('.contagem').textContent = textoContagem(mapaAla.contagem(jogo.grupo));
}
mapa.querySelector('.fechar').addEventListener('click', () => abrirMapa(false));
$('#abrirMapa').addEventListener('pointerdown', (e) => { e.stopPropagation(); if (jogo) abrirMapa(); });
menu.querySelector('.mapa').addEventListener('click', () => { abrirMenu(false); abrirMapa(true); });
// voltar para a Vila pelo menu: leva à chegada da Vila; não vale caído nem com a barra do Guardião na tela (não é fuga da luta)
const motivoSemVila = () => !jogo ? 'Espere o jogo carregar.' : alaAtual?.numero === 0 ? 'Você já está na Vila.' : jogo.heroi.morto > 0 ? 'Espere voltar de pé.'
  : jogo.painel().chefe && alaAtual?.numero !== 1000 ? 'Não dá para fugir no meio da luta com o Guardião!' : '';
menu.querySelector('.vila').addEventListener('click', () => {
  const motivo = motivoSemVila();
  if (motivo) { toast(motivo, 2); return; }
  abrirMenu(false); toast('Voltando para a Vila…', 1.5); viajar(0, null, null);
});
// o minimapa no canto (tecla M ou pelo menu); a escolha fica no aparelho
const minimapa = $('#minimapa');
let miniLigado = localStorage.getItem('lume.minimapa') !== '0';
const trocarMinimapa = () => { miniLigado = !miniLigado; localStorage.setItem('lume.minimapa', miniLigado ? '1' : '0'); mostrarMenu(); };
menu.querySelector('.minimapa').addEventListener('click', trocarMinimapa);
function desenharMinimapa() {
  minimapa.hidden = !miniLigado || !jogo || !mapaAla;
  if (minimapa.hidden) return;
  const g = alaAtual.objetos.find((o) => o.tipo === 'guardiao');
  mapaAla.desenharMini(minimapa, { heroi: jogo.heroi, amigos: [...jogo.amigos.values()], grupo: jogo.grupo, ficha: jogo.ficha, guardiaoVencido: !!g && jogo.grupo.guardioes.includes(g.nome) });
}
menu.querySelector('.continuar').addEventListener('click', () => { abrirMenu(false); if (controles.modo !== 'toque') controles.travarMouse(); });
menu.querySelector('.camera').addEventListener('click', trocarCamera);
menu.querySelector('.som').addEventListener('click', alternarSom);
menu.querySelector('.musica').addEventListener('click', () => { sons.alternarMusica(); mostrarMenu(); });
/** Os três jeitos de desenhar, do mais bonito ao mais leve (o menu roda nesta ordem; pelos fps, só desce). */
const DESENHOS = ['detalhado', '3d', '2d'];
const NOME_DESENHO = { detalhado: '3D detalhado', '3d': '3D (mais leve)', '2d': '2D (modo simples, o mais leve)' };
const desenho = () => (modo.simples ? '2d' : modo.detalhado ? 'detalhado' : '3d');
/** porFps: o jogo desceu sozinho um degrau, e o menu ainda pode voltar. */
const trocarDesenho = (porFps = false) => {
  const novo = DESENHOS[(DESENHOS.indexOf(desenho()) + 1) % DESENHOS.length];
  modo.simples = novo === '2d'; modo.detalhado = novo === 'detalhado';
  // a escolha no menu grava as duas chaves; pelos fps, só a do degrau, para ainda poder descer outro
  if (!porFps || novo === '2d') localStorage.setItem('lume.simples', modo.simples ? '1' : '0');
  if (!porFps || novo === '3d') localStorage.setItem('lume.detalhado', modo.detalhado ? '1' : '0');
  jogo?.refazerCorpos(); mostrarMenu();
  if (porFps) toast(`O jogo estava lento: desenho em ${NOME_DESENHO[novo]}. Dá para voltar no menu.`, 5);
};
menu.querySelector('.simples').addEventListener('click', () => trocarDesenho());
menu.querySelector('.nitidez').addEventListener('click', () => {
  const niveis = Object.keys(NITIDEZ);
  nitidez = niveis[(niveis.indexOf(nitidez) + 1) % niveis.length];
  localStorage.setItem('lume.nitidez', nitidez);
  ajustar(); mostrarMenu();
});
menu.querySelector('.sair').addEventListener('click', async () => {
  // salva a ficha e o que falta do mundo, e volta para a lista (recarregar limpa a cena, a música e a tela cheia)
  const j = jogo; jogo = null;
  try { const { dados, ok } = j.paraEnviar(); await api('mundo', { token, ...dados }); ok(); await api('salvar', { token, ficha: j.fichaParaSalvar() }); } catch {}
  if (document.fullscreenElement) await document.exitFullscreen?.().catch(() => {});
  location.replace(location.pathname);
});
mostrarMenu();
telas.addEventListener('click', (e) => { if (e.target.closest('button')) sons.som('clique'); });

// ---------- painel: avisos, números de dano, ferimento ----------
const aviso = $('#aviso');
let avisoAte = 0;
// cena de história (cena.js): o jogo para, e os avisos esperam ela acabar
let historia = null, esperaCena = 0, naFila = [];
function abrirCena(nome, info) {
  if (!historia) historia = criarCena(nome, { mundo, camera, info, som: sons.som, pular: fecharCena });
  esperaCena = 1.2; // a fumaça do chefe termina antes
}
function fecharCena() {
  if (!historia) return;
  historia.fim(); historia = null;
  naFila.forEach(([texto, s], i) => setTimeout(() => toast(texto, s), i * 3500));
  naFila = [];
}
const toast = (texto, segundos = 2) => { if (historia) { naFila.push([texto, segundos]); return; } aviso.textContent = texto; aviso.hidden = false; avisoAte = performance.now() + segundos * 1000; };
const projetar = (x, y, z) => { const p = new THREE.Vector3(x, y, z).project(camera); return [(p.x + 1) / 2 * 100, (1 - p.y) / 2 * 100, p.z < 1]; };
const numero = (m, valor) => {
  const [l, t] = projetar(m.x, m.sprite.position.y + m.sprite.scale.y * 0.6, m.z);
  const el = document.createElement('div');
  el.className = 'dano'; el.textContent = valor; el.style.left = l + '%'; el.style.top = t + '%';
  hud.append(el);
  el.addEventListener('animationend', () => el.remove());
};
const flash = $('#ferido');
const ferido = () => { flash.classList.remove('pisca'); void flash.offsetWidth; flash.classList.add('pisca'); navigator.vibrate?.(60); };

// ---------- o herói entrou em outro lugar: o jogo para aqui, sem salvar mais nada ----------
function desconectar(motivo) {
  if (!jogo) return;
  fecharCena();
  jogo = null;
  document.exitPointerLock?.();
  for (const id of ['#balcao', '#menu', '#ficha', '#morte', '#mapa']) { const el = document.querySelector(id); if (el) el.hidden = true; }
  const caixa = document.querySelector('#telas'), cartao = document.createElement('div'), p = document.createElement('p'), botao = document.createElement('button');
  cartao.className = 'cartao'; p.textContent = motivo; botao.className = 'principal'; botao.textContent = 'Jogar aqui';
  botao.addEventListener('click', () => location.reload()); // recarregar entra de novo, e aí é o outro lugar que sai
  cartao.append(p, botao); caixa.replaceChildren(cartao); caixa.hidden = false; botao.focus();
}

// ---------- salvar a ficha no servidor ----------
let jogo = null, token = null, salvando = false, deNovo = false;
async function salvar() {
  if (!jogo) return;
  if (salvando) { deNovo = true; return; }
  salvando = true;
  try { await api('salvar', { token, ficha: jogo.fichaParaSalvar() }); }
  catch (e) { if (e.status === 401) desconectar(e.message); else toast(`Não salvou: ${errorText(e)}`, 3); }
  salvando = false;
  if (deNovo) { deNovo = false; salvar(); }
}
// ---------- o mundo da campanha: monstros, progresso do grupo e amigos (uma consulta por vez, no intervalo de tabelas.consulta ou quando algo acontece) ----------
let consultando = false, consultarDeNovo = false, assistido = false;
async function sincronizar() {
  if (!jogo) return;
  if (consultando) { consultarDeNovo = true; return; }
  consultando = true;
  const envio = jogo.paraEnviar();
  try { const r = await api('mundo', { token, ...envio.dados, presentes: true }); envio.ok(); jogo.receber(r); assistido = r.assistido; } // só esta lê a resposta
  catch (e) { if (e.status === 401) desconectar(e.message); } // o resto vai de novo na próxima
  consultando = false;
  if (consultarDeNovo) { consultarDeNovo = false; sincronizar(); }
}
// com amigo na ala (ou alguém assistindo pela Gestão) consulta mais vezes, para o herói andar perto do tempo real
const ciclo = () => { sincronizar(); setTimeout(ciclo, jogo?.amigos.size || assistido ? tabelas.consulta.comAmigos : tabelas.consulta.sozinho); };
ciclo();
const beacon = (rota, dados) => navigator.sendBeacon?.(rota, new Blob([JSON.stringify({ ...dados, sessao: SESSAO })], { type: 'application/json' }));
// no celular, trocar de app nem sempre dispara pagehide: salva também quando a página some da tela
addEventListener('visibilitychange', () => { if (document.hidden && jogo) { beacon('api/salvar', { token, ficha: jogo.fichaParaSalvar() }); beacon('api/mundo', { token, ...jogo.paraEnviar().dados }); } });
addEventListener('pagehide', () => { mapaAla?.gravar(); if (jogo) { beacon('api/salvar', { token, ficha: jogo.fichaParaSalvar() }); beacon('api/mundo', { token, ...jogo.paraEnviar().dados }); } });

// ---------- entrar na ala ----------
let mundo = null, musicaAla = null;
let rodando = false;
async function iniciar(tk, alaN = null) {
  token = tk;
  const { heroi } = await api('eu', { token });
  // o endereço leva o número do herói (nunca o token): recarregar a página volta para ele (o token vem da lista do jogador)
  if (!q.has('token')) { const u = new URL(location.href); u.searchParams.set('heroi', heroi.id); history.replaceState(null, '', u); }
  // primeiro o mundo (diz o tamanho do grupo nesta ala), depois a ala com o bando desse tamanho
  const n = Number(alaN ?? q.get('ala') ?? heroi.ficha.ala ?? 1);
  const estado = await api('mundo', { token, ala: n });
  const ala = naHora(await api(`ala?n=${n}&herois=${estado.herois || 1}`), tabelas.dia); // a Vila de dia, ao entardecer ou à noite (marco 21)
  mundo = montarAla(ala);
  cena.add(mundo.cena);
  if (mundo.ceu) cena.add(mundo.ceu);
  cena.fog = mundo.nevoa;
  cena.background = mundo.nevoa.color;
  musicaAla = ala.info.musica || null;
  sons.musica(musicaAla);
  jogo = criarJogo({ mundo, ala, tabelas, heroi, olho: OLHO, estado, efeitos: { cena: abrirCena, toast, numero, ferido, salvar, sincronizar, som: sons.som, viajar, servidor: (rota, dados) => api(rota, { token, ...dados }), balcao: (quem, fala) => abrirBalcao(balcao, jogo, tabelas, quem, fala, { toast, aoViajar: (d) => viajar(d.ala, d.x, d.z), placar: () => api('placar', { token }) }) } });
  mapaAla?.gravar(); mapaAla = criarMapa(ala, mundo, token.slice(0, 8)); alaAtual = ala;
  if (q.has('teste')) Object.assign(window, { jogo, sons, mundo, renderer, camera, mapaAla }); // para os testes automáticos
  if (q.get('pos')) {
    const [x, z, a] = q.get('pos').split(',').map(Number);
    Object.assign(jogo.heroi, { x, z, angulo: (a || 0) * Math.PI / 180, y: mundo.alturaEm(x, z) });
  }
  armaImg = arte.sprite(arte.ARMAS[jogo.classe.arma]);
  if (q.get('cena') === ala.objetos.find((o) => o.tipo === 'guardiao')?.nome) jogo.verCena(); // ?ala=1&cena=rei-gosmas: rever sem lutar
  $('#mira').hidden = !['flecha', 'dardo'].includes(jogo.classe.ataque.tipo);
  $('#hab').textContent = jogo.classe.habilidades[0].nome.toUpperCase();
  document.querySelectorAll('#habs button[data-acao^="hab"]:not(#hab)').forEach((b, i) => { b.textContent = jogo.classe.habilidades[i + 1]?.nome.toUpperCase() ?? ''; });
  $('#esquiva').textContent = heroi.classe === 'guardiao' ? 'ESCUDO' : 'ESQUIVA';
  $('#teclas').textContent = `WASD andar · mouse olhar · clique ou J atacar · 1-${jogo.classe.habilidades.length} habilidades · Shift correr · C ${heroi.classe === 'guardiao' ? 'escudo (segurar)' : 'esquiva'} · F usar · R poção · I ficha · H pedir ajuda · M mapa · K som · Espaço pular`;
  $('#campanha').textContent = heroi.chave ? `Chave ${heroi.chave}` : 'Campanha aberta';
  telas.hidden = true;
  toast(`${ala.nome}. ${jogo.painel().objetivo}`, 4);
  antes = performance.now();
  if (!rodando) { rodando = true; requestAnimationFrame(quadro); }
}
/** Troca de ala (porta X ou viagem do santuário): manda o que falta, salva a ficha já na outra ala e monta a nova. */
let trocando = false;
async function viajar(n, x, z, a = 0) {
  if (trocando || !jogo) return;
  trocando = true;
  const j = jogo;
  try {
    fecharCena();
    const { dados, ok } = j.paraEnviar();
    await api('mundo', { token, ...dados }); ok();
    await api('salvar', { token, ficha: j.fichaParaViajar(n, x, z, a) });
    jogo = null;
    balcao.hidden = true;
    cena.remove(mundo.cena); if (mundo.ceu) cena.remove(mundo.ceu);
    await iniciar(token, n);
  } catch (e) { if (!jogo) jogo = j; toast(errorText(e), 3); }
  finally { trocando = false; }
}
const balcao = $('#balcao');
// antes: levar o herói para a campanha escolhida (telas.js), depois de pedir a tela cheia
const jogar = async (tk, antes = null) => {
  // dentro do clique: tela cheia e deitado no celular, mouse preso no PC
  if (controles.modo === 'toque') {
    document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).then(() => screen.orientation?.lock?.('landscape')).catch(() => {});
  } else controles.travarMouse();
  try { await antes?.(); await iniciar(tk); } catch (e) { telas.hidden = false; document.exitPointerLock?.(); toast(errorText(e), 4); }
};
/** Gestão: assistir um herói jogando; ao parar, a tela dela volta como estava. */
function espiar(pedir, id) {
  return assistir({ pedir, id, tabelas, renderer, cena, camera, olho: OLHO, atras: cameraAtras, telas });
}
/** Recarregou com ?heroi=: acha o token dele na lista deste jogador e entra direto; senão, as telas de entrada. */
async function voltarAoHeroi(id) {
  try {
    const eu = JSON.parse(localStorage.getItem('lume.jogador'));
    const x = eu && (await api('meus', { jogador: eu.jogador })).herois.find((h) => h.id === id);
    if (x && x.mundos[0]?.atual) { await iniciar(x.token); return; }
  } catch {}
  history.replaceState(null, '', location.pathname); // não achou: volta à lista de heróis
  telas.hidden = false; abrirTelas(telas, tabelas, jogar, espiar);
}
if (q.get('token')) iniciar(q.get('token'));
else if (Number(q.get('heroi')) > 0) voltarAoHeroi(Number(q.get('heroi')));
else abrirTelas(telas, tabelas, jogar, espiar);

// ---------- a arma na mão: em 3D (mao3d.js); o desenho 2D abaixo é o do modo simples ----------
let mao = null, maoVara = null, maoDe = null;
function mostrarArma(h, dt) {
  const ctx = armaCv.getContext('2d');
  if (terceira) { ctx.clearRect(0, 0, W, H); jogo.pontaVara.ok = false; return; }
  if (modo.simples) { desenharArma(h); return; }
  ctx.clearRect(0, 0, W, H);
  if (maoDe !== jogo) { mao?.liberar(); maoVara?.liberar(); maoVara = null; maoDe = jogo; mao = criarMao(jogo.classeId, jogo.classe.arma); }
  jogo.pontaVara.ok = false;
  if (h.morto > 0) return;
  const m = pescando ? (maoVara ||= criarMao(jogo.classeId, 'vara')) : mao; // pescando, a vara toma o lugar da arma
  m.passo(dt, h, mundo.luzEm(h.x, h.z));
  m.desenhar(renderer, camera.aspect);
  if (pescando) { // a linha sai da ponta da vara: o ponto da tela levado para logo à frente da câmera do mundo
    const p = m.ponta();
    jogo.pontaVara.set(p.x, p.y, 0.5).unproject(camera).sub(camera.position).setLength(0.4).add(camera.position);
    jogo.pontaVara.ok = true;
  }
}
let armaImg = null;
const escudoImg = arte.sprite(arte.ARMAS.escudo);
// Cada golpe é uma lista de poses da mão: t (fração do golpe), x e y (fração da tela; null = a pose de descanso),
// a (giro em volta da mão, em rad, + no sentido do relógio; 0 = como o desenho, lâmina para cima e à direita) e s (tamanho).
// Entre duas poses o movimento acelera e freia (suave); o rastro da ponta aparece entre "rastro[0]" e "rastro[1]".
const R = null;
const POSES = {
  espada: [
    // corte diagonal: a espada sobe atrás do ombro direito (preparação) e desce cortando até a esquerda
    { rastro: [0.3, 0.6], p: [{ t: 0, x: R, y: R, a: 0, s: 1 }, { t: 0.3, x: 0.8, y: 0.56, a: 0.45, s: 1 }, { t: 0.56, x: 0.34, y: 0.9, a: -2.2, s: 1.2 }, { t: 0.76, x: 0.32, y: 0.94, a: -2.3, s: 1.2 }, { t: 1, x: R, y: R, a: 0, s: 1 }] },
    // revés: a mão cruza para a esquerda com a lâmina deitada e varre para a direita
    { rastro: [0.28, 0.58], p: [{ t: 0, x: R, y: R, a: 0, s: 1 }, { t: 0.28, x: 0.3, y: 0.8, a: -2.0, s: 1.1 }, { t: 0.58, x: 0.78, y: 0.66, a: 0.8, s: 1.2 }, { t: 0.78, x: 0.8, y: 0.7, a: 0.85, s: 1.2 }, { t: 1, x: R, y: R, a: 0, s: 1 }] },
    // golpe de cima: a lâmina sobe reta, segura um instante e desce no meio da tela
    { rastro: [0.45, 0.64], p: [{ t: 0, x: R, y: R, a: 0, s: 1 }, { t: 0.3, x: 0.66, y: 0.44, a: -0.6, s: 1 }, { t: 0.45, x: 0.66, y: 0.4, a: -0.65, s: 1 }, { t: 0.64, x: 0.52, y: 1.08, a: -1.0, s: 1.3 }, { t: 0.82, x: 0.52, y: 1.1, a: -1.0, s: 1.3 }, { t: 1, x: R, y: R, a: 0, s: 1 }] },
  ],
  maca: [
    { rastro: [0.35, 0.62], p: [{ t: 0, x: R, y: R, a: 0, s: 1 }, { t: 0.35, x: 0.8, y: 0.56, a: 0.45, s: 1 }, { t: 0.62, x: 0.36, y: 0.9, a: -2.1, s: 1.2 }, { t: 0.78, x: 0.35, y: 0.92, a: -2.2, s: 1.2 }, { t: 1, x: R, y: R, a: 0, s: 1 }] },
    { rastro: [0.3, 0.6], p: [{ t: 0, x: R, y: R, a: 0, s: 1 }, { t: 0.3, x: 0.3, y: 0.8, a: -2.0, s: 1.1 }, { t: 0.6, x: 0.78, y: 0.66, a: 0.8, s: 1.2 }, { t: 0.78, x: 0.8, y: 0.7, a: 0.85, s: 1.2 }, { t: 1, x: R, y: R, a: 0, s: 1 }] },
    { escudo: true, p: [{ t: 0, x: R, y: R, a: 0, s: 1 }, { t: 0.4, x: 0.8, y: 1.15, a: 0.4, s: 1 }, { t: 1, x: R, y: R, a: 0, s: 1 }] }, // a maça desce; o escudo vem à frente
  ],
  arco: [
    { p: [{ t: 0, x: R, y: R, a: 0, s: 1 }, { t: 0.38, x: 0.56, y: 0.62, a: -0.35, s: 1.2 }, { t: 0.45, x: 0.56, y: 0.62, a: -0.35, s: 1.2 }, { t: 0.55, x: 0.58, y: 0.7, a: -0.25, s: 1.15 }, { t: 1, x: R, y: R, a: 0, s: 1 }] },
  ],
  cajado: [
    { brilho: 0.4, rastro: [0.05, 0.45], p: [{ t: 0, x: R, y: R, a: 0, s: 1 }, { t: 0.4, x: 0.56, y: 0.66, a: -Math.PI * 2, s: 1.2 }, { t: 0.55, x: 0.55, y: 0.6, a: -Math.PI * 2 - 0.2, s: 1.25 }, { t: 1, x: R, y: R, a: -Math.PI * 2, s: 1 }] },
  ],
};
// onde fica a mão (o pivô do giro) e a ponta (o rastro) em cada desenho, em pixels do desenho
const MAO = { espada: [3, 15, 15, 0], maca: [3, 13, 11, 2], arco: [6, 7, 0, 0], cajado: [2, 11, 6, 1], vara: [2, 11, 11, 0] };
const varaImg = arte.sprite(arte.ARMAS.vara);
let pescando = false; // pescando (marco 30), a vara toma o lugar da arma
const suave = (k) => k * k * (3 - 2 * k);
let rastro = [];
// Gira o desenho na grade dele (64 ângulos, guardados) e só depois amplia: os pixels ficam todos do mesmo tamanho,
// sem a escadinha torta de girar já ampliado. Devolve o desenho girado com a mão no centro.
const girados = new Map();
function girado(img, mx, my, a) {
  const n = ((Math.round(a / (Math.PI * 2) * 64) % 64) + 64) % 64, chave = img.width + 'x' + img.height + ':' + mx + ':' + n;
  if (!girados.has(chave)) {
    const d = Math.ceil(Math.hypot(img.width, img.height)) * 2 + 2, c = document.createElement('canvas'); c.width = c.height = d;
    const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    g.translate(d / 2, d / 2); g.rotate(n / 64 * Math.PI * 2); g.drawImage(img, -(mx + 1), -(my + 1));
    girados.set(chave, c);
  }
  return girados.get(chave);
}
/** O antebraço: da borda de baixo da tela até a mão, em quadradinhos (pixels grandes, como o resto). */
function antebraco(ctx, cx, cy, P, cor) {
  const ex = W * 0.92 + (cx - W * 0.7) * 0.35, ey = H + P * 6, passos = Math.ceil(Math.hypot(cx - ex, cy - ey) / P);
  for (const [cr, r] of [['#1B1830', 3], [cor, 2]]) {
    ctx.fillStyle = cr;
    for (let i = 0; i <= passos; i++) {
      const k = i / passos, x = ex + (cx - ex) * k, y = ey + (cy - ey) * k;
      ctx.fillRect(Math.round((x - r * P) / P) * P, Math.round((y - r * P) / P) * P, r * 2 * P, r * 2 * P);
    }
  }
}
function desenharArma(h) {
  const ctx = armaCv.getContext('2d');
  ctx.clearRect(0, 0, W, H);
  ctx.imageSmoothingEnabled = false;
  if (h.morto > 0) return;
  const P = Math.max(2, Math.round(H / 32));
  const balanco = h.andando ? Math.round(Math.abs(Math.sin(h.passo)) * P * 1.5) : 0;
  const arma = pescando ? 'vara' : jogo.classe.arma, [mx, my, px, py] = MAO[arma] || MAO.espada, img = pescando ? varaImg : armaImg;
  // a pose de descanso: a mão no mesmo lugar de antes (canto de baixo, à direita)
  const descanso = { x: (W * 0.62 + (mx + 1) * P) / W, y: (H - img.height * P + P * 2 + balanco + (my + 1) * P) / H };
  let pose = { x: descanso.x, y: descanso.y, a: 0, s: 1 }, g = null, k = 0;
  if (h.golpe >= 0) {
    const lista = POSES[arma] || POSES.espada;
    g = lista[Math.max(0, (h.combo || 1) - 1) % lista.length];
    k = Math.min(1, h.golpe / golpes.passo(arma, h.combo).dura);
    const q = g.p, i = Math.max(0, q.findIndex((v) => v.t > k) - 1), a = q[i], b = q[i + 1] || a;
    const e = b === a ? 0 : suave((k - a.t) / (b.t - a.t));
    const val = (v, d) => (v === R ? d : v);
    pose = { x: val(a.x, descanso.x) + (val(b.x, descanso.x) - val(a.x, descanso.x)) * e, y: val(a.y, descanso.y) + (val(b.y, descanso.y) - val(a.y, descanso.y)) * e,
      a: a.a + (b.a - a.a) * e, s: a.s + (b.s - a.s) * e };
  }
  const S = Math.round(P * pose.s), cx = pose.x * W, cy = pose.y * H; // pixel inteiro: todos do mesmo tamanho
  // rastro: um leque por onde a lâmina passou nos últimos ~110 ms, durante o corte (do meio da lâmina até a ponta)
  const agora = performance.now();
  rastro = rastro.filter((r) => agora - r.t < 110);
  if (g?.rastro && k >= g.rastro[0] && k <= g.rastro[1]) {
    const dx = (px - mx) * S, dy = (py - my) * S, c = Math.cos(pose.a), s = Math.sin(pose.a);
    const tx = dx * c - dy * s, ty = dx * s + dy * c;
    rastro.push({ x: cx + tx, y: cy + ty, mx: cx + tx * 0.4, my: cy + ty * 0.4, t: agora });
  }
  for (let i = 1; i < rastro.length; i++) {
    const a = rastro[i - 1], b = rastro[i], vida = 1 - (agora - b.t) / 110;
    ctx.fillStyle = `rgba(255, 246, 214, ${0.5 * vida})`;
    ctx.beginPath(); ctx.moveTo(a.mx, a.my); ctx.lineTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(b.mx, b.my); ctx.fill();
  }
  antebraco(ctx, cx, cy, P, arte.HEROIS[jogo.classeId]?.pal.T || '#B5402F');
  const gi = girado(img, mx, my, pose.a);
  ctx.drawImage(gi, Math.round(cx - gi.width / 2 * S), Math.round(cy - gi.height / 2 * S), gi.width * S, gi.height * S);
  // pescando: a linha 3D sai da ponta da vara desenhada (o ponto da tela levado para logo à frente da câmera)
  jogo.pontaVara.ok = pescando;
  if (pescando) jogo.pontaVara.set((cx + (px - mx) * S) / W * 2 - 1, 1 - (cy + (py - my) * S) / H * 2, 0.5).unproject(camera).sub(camera.position).setLength(0.4).add(camera.position);
  // o arqueiro: a flecha encaixada, da corda puxada (atrás da mão) até perto da mira, até sair no corte
  if (arma === 'arco' && g && k > 0.08 && k < g.p[2].t) {
    const tx = W / 2 + (cx - W / 2) * 0.3, ty = H / 2 + (cy - H / 2) * 0.3, rx = cx + 8 * S, ry = cy + 10 * S;
    ctx.lineCap = 'butt'; ctx.strokeStyle = '#2A1A10'; ctx.lineWidth = P * 2; ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(tx, ty); ctx.stroke();
    ctx.strokeStyle = '#A0703A'; ctx.lineWidth = P; ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(tx, ty); ctx.stroke();
    ctx.fillStyle = '#E8ECF2'; ctx.fillRect(Math.round(tx - P * 1.5), Math.round(ty - P * 1.5), P * 3, P * 3);
    ctx.fillStyle = '#F2F2F2'; ctx.fillRect(Math.round(rx - P), Math.round(ry - P * 2), P * 2, P * 4); // as penas
  }
  // o brilho do cristal do cajado quando o dardo sai
  if (g?.brilho && Math.abs(k - g.brilho) < 0.15) {
    const dx = (px - mx) * S, dy = (py - my) * S, tx = cx + dx * Math.cos(pose.a) - dy * Math.sin(pose.a), ty = cy + dx * Math.sin(pose.a) + dy * Math.cos(pose.a);
    const r = P * 6 * (1 - Math.abs(k - g.brilho) / 0.15), gr = ctx.createRadialGradient(tx, ty, 0, tx, ty, r);
    gr.addColorStop(0, 'rgba(200, 250, 255, .9)'); gr.addColorStop(1, 'rgba(111, 224, 255, 0)');
    ctx.fillStyle = gr; ctx.fillRect(tx - r, ty - r, r * 2, r * 2);
  }
  // o escudo: levantado (segurar a esquiva) ou na batida do combo do guardião, que vem ao centro e volta
  let esc = h.escudo ? 0 : -1;
  if (g?.escudo) esc = Math.sin(Math.min(1, k / 0.7) * Math.PI);
  if (esc >= 0 && (h.escudo || g?.escudo)) {
    const e = escudoImg, kk = P * (1.4 + esc * 0.45);
    const x = W * (0.18 + esc * 0.17), y = H - e.height * kk + P * 3 - esc * H * 0.06;
    ctx.drawImage(e, Math.round(x), Math.round(y), e.width * kk, e.height * kk);
  }
}

// ---------- ficha (pontos de atributo) ----------
const ficha = $('#ficha');
const NOMES = { for: 'Força', vig: 'Vigor', int: 'Inteligência', agi: 'Agilidade' };
function abrirFicha(abrir = ficha.hidden) {
  ficha.hidden = !abrir;
  if (!abrir) return;
  document.exitPointerLock?.();
  const f = jogo.ficha;
  ficha.querySelector('.atributos').replaceChildren(...Object.keys(NOMES).map((k) => {
    const linha = document.createElement('div');
    linha.className = 'linha';
    linha.innerHTML = `<span>${NOMES[k]}</span><b>${f.atributos[k]}</b>`;
    if (f.pontos > 0) {
      const b = document.createElement('button');
      b.textContent = '+'; b.setAttribute('aria-label', `Pôr ponto em ${NOMES[k]}`);
      b.addEventListener('click', () => { jogo.gastarPonto(k); abrirFicha(true); });
      linha.append(b);
    }
    return linha;
  }));
  ficha.querySelector('.resumo').textContent = `Nível ${f.nivel} · vida ${jogo.vidaMax()} · mana ${jogo.manaMax()} · ${f.pontos ? `${f.pontos} ponto(s) para usar` : 'sem pontos para usar'}`;
}
ficha.querySelector('.fechar').addEventListener('click', () => abrirFicha(false));
ficha.querySelector('.mochila').addEventListener('click', () => { abrirFicha(false); abrirBalcao(balcao, jogo, tabelas, 'mochila', null, { toast, aoViajar: () => {} }); });
$('#nivel').addEventListener('pointerdown', (e) => { e.stopPropagation(); if (jogo) abrirFicha(); });
const fecharTela = (t) => { if (t === menu) abrirMenu(false); else if (t === ficha) abrirFicha(false); else if (t === mapa) abrirMapa(false); else { balcao.hidden = true; balcao.replaceChildren(); } };
addEventListener('keydown', (e) => { if (e.code === 'Escape') [menu, ficha, balcao, mapa].filter((t) => !t.hidden).forEach(fecharTela); });
/** Controle nas telas abertas: o direcional passa de botão em botão, A aperta, B fecha. */
function navegarTela(t, c) {
  const botoes = () => [...t.querySelectorAll('button:not([disabled])')].filter((b) => b.offsetParent);
  let bs = botoes(), i = bs.indexOf(document.activeElement);
  if (c.esquiva) { fecharTela(t); return; }
  if (!bs.length) return;
  if (i < 0) { if (c.direcao || c.pular) bs[0].focus(); return; } // o primeiro toque só mostra onde está
  if (c.direcao) bs[(i + (c.direcao === 'baixo' || c.direcao === 'dir' ? 1 : -1) + bs.length) % bs.length].focus();
  else if (c.pular) {
    bs[i].click();
    bs = botoes(); // a ficha se redesenha depois de pôr um ponto: volta para o mesmo lugar
    if (!t.hidden && bs.length && !t.contains(document.activeElement)) bs[Math.min(i, bs.length - 1)].focus();
  }
}

// ---------- o painel a cada quadro (só mexe no DOM quando o texto muda) ----------
const escrever = (el, texto) => { if (el.textContent !== texto) el.textContent = texto; };
const barra = (el, k) => { const v = Math.max(0, Math.min(1, k)) * 100 + '%'; if (el.style.width !== v) el.style.width = v; };
const nomes = [];
// ---------- bússola: 180° à frente; cada marca fica onde está o rumo dela (fora da vista, presa na borda) ----------
const faixaBussola = $('#bussola .faixa'), marcasBussola = [];
const CARDEAIS = [['N', 0, 'norte'], ['NE', 0.25, 'risco'], ['L', 0.5, ''], ['SE', 0.75, 'risco'], ['S', 1, ''], ['SO', -0.75, 'risco'], ['O', -0.5, ''], ['NO', -0.25, 'risco']];
function desenharBussola(b) {
  const itens = [
    ...CARDEAIS.map(([t, k, c]) => ({ texto: t, ang: k * Math.PI, classe: c, preso: false })),
    ...[...b.marcas].sort((p, q) => (p.tipo === 'objetivo') - (q.tipo === 'objetivo')).map((m) => ({ texto: m.tipo === 'objetivo' ? '◆' : '●', nome: m.dist, quem: m.tipo === 'amigo' ? m.nome : '', ang: m.ang, classe: m.tipo + ' marca', preso: true })),
  ];
  while (marcasBussola.length < itens.length) { const s = document.createElement('span'); faixaBussola.append(s); marcasBussola.push(s); }
  marcasBussola.forEach((s, i) => {
    const it = itens[i];
    if (!it) { s.hidden = true; return; }
    let d = it.ang - b.angulo; d = Math.atan2(Math.sin(d), Math.cos(d)); // -π..π, 0 = à frente
    const fora = Math.abs(d) > Math.PI / 2;
    s.hidden = fora && !it.preso;
    if (s.hidden) return;
    const x = 50 + Math.max(-1, Math.min(1, d / (Math.PI / 2))) * (it.preso ? 44 : 47);
    const nome = it.quem && controles.modo !== 'toque' && Math.abs(d) < 0.35 ? `${it.quem} ${it.nome}` : it.nome; // o nome do amigo só quando ele está quase à frente (senão encavala)
    if (s.style.left !== x + '%') s.style.left = x + '%';
    s.className = it.classe;
    const texto = fora ? (d < 0 ? '◀' : '▶') + it.texto : it.texto;
    if (s.dataset.t !== texto + (nome ?? '')) { s.dataset.t = texto + (nome ?? ''); s.textContent = texto; if (nome != null) { const sm = document.createElement('small'); sm.textContent = nome; s.append(sm); } }
  });
}

function atualizarPainel(p) {
  desenharBussola(p.bussola);
  barra($('#vida i'), p.vida / p.vidaMax); escrever($('#vida span'), `${Math.ceil(p.vida)}/${p.vidaMax}`);
  barra($('#mana i'), p.mana / p.manaMax); escrever($('#mana span'), `${Math.floor(p.mana)}/${p.manaMax}`);
  barra($('#xp i'), p.xp / p.xpProximo); escrever($('#xp span'), `XP ${p.xp}/${p.xpProximo}`);
  escrever($('#nivel'), p.pontos ? `${p.nivel}+` : String(p.nivel));
  escrever($('#ouro'), `${p.ouro} ouro · ${p.pocoes} poções`);
  escrever($('#coord'), `x ${p.casa[0]} · y ${p.casa[1]}`);
  escrever($('#objetivo'), p.objetivo);
  $('#hab').classList.toggle('esperando', !p.habilidades[0].pronta); escrever($('#hab'), p.habilidades[0].nome.toUpperCase());
  $('#pocao').classList.toggle('esperando', !p.pocoes); escrever($('#pocao'), `POÇÃO ×${p.pocoes}`);
  const u = $('#usar'); u.classList.toggle('perto', !!p.usar); if (u.dataset.nome !== (p.usar || '')) u.dataset.nome = p.usar || ''; // o nome da ação sai numa etiqueta acima (CSS)
  document.querySelectorAll('#habs button[data-acao^="hab"]:not(#hab)').forEach((b, i) => { const hb = p.habilidades[i + 1]; b.hidden = !hb?.liberada; if (!hb) return; // as outras classes têm só 5
    b.classList.toggle('esperando', !hb.pronta); escrever(b, hb.nome.toUpperCase()); });
  const ef = $('#efeitos'); ef.hidden = !p.efeitos; escrever(ef, p.efeitos);
  const ch = $('#chefe');
  ch.hidden = !p.chefe;
  sons.musica(p.chefe ? 'chefe' : musicaAla); // a barra do Guardião na tela: música de luta
  if (p.chefe) { escrever(ch.querySelector('span'), p.chefe.fase2 ? `${p.chefe.nome} · ${p.chefe.fase2}` : p.chefe.nome); barra(ch.querySelector('i'), p.chefe.vida); }
  // a pescaria: o que fazer agora
  const pe = $('#pesca'), ps = p.pesca;
  pescando = !!ps; pe.hidden = !ps;
  if (ps) {
    pe.classList.toggle('fisgou', ps.estado === 'fisgou');
    escrever(pe, ps.estado === 'fisgou' ? '! ATACAR !' : ps.cedo ? 'Cedo demais! O peixe se assustou.' : 'Esperando a boia afundar…');
  }
  $('#morte').hidden = !p.morto;
  escrever($('#morte p'), alaAtual?.numero === 1000 ? (p.levantavel ? 'Um amigo pode te levantar: ele aperta USAR perto de você. Não há prazo.' : 'O desafio acabou. Você volta para a Vila.') : p.levantavel ? 'Um amigo pode te levantar: ele aperta USAR perto de você. Se ninguém vier, você volta ao santuário.' : 'Suas poções ficaram num saco onde você caiu. Volte para buscá-lo.');
  // nome sobre monstros, moradores, amigos, mercenários e, na 3ª pessoa, o próprio herói
  const lista = boneco?.visible ? [...p.nomes, { m: { x: boneco.position.x, z: boneco.position.z, sprite: boneco }, texto: p.eu, cor: 'amigo' }] : p.nomes;
  while (nomes.length < lista.length) { const d = document.createElement('div'); d.className = 'nome'; d.innerHTML = '<span></span><small></small><i></i>'; $('#nomes').append(d); nomes.push(d); }
  nomes.forEach((d, i) => {
    const n = lista[i];
    if (!n) { d.hidden = true; return; }
    const [l, t, naFrente] = projetar(n.m.x, n.m.sprite.position.y + (n.m.sprite.altura ?? n.m.sprite.scale.y / 2) + 0.12, n.m.z);
    d.hidden = !naFrente;
    d.style.left = l + '%'; d.style.top = t + '%';
    d.className = 'nome ' + n.cor;
    escrever(d.firstChild, n.texto);
    escrever(d.children[1], n.funcao || '');
    d.lastChild.hidden = n.vida == null; // morador e o próprio herói não têm barra
    if (n.vida != null) barra(d.lastChild, n.vida);
  });
  const seta = $('#seta');
  seta.hidden = !p.ajuda;
  if (p.ajuda) { seta.firstChild.style.transform = `rotate(${p.ajuda.angulo}rad)`; escrever(seta.lastChild, `${p.ajuda.nome} · ${p.ajuda.dist} casas`); }
  if (!aviso.hidden && performance.now() > avisoAte) aviso.hidden = true;
}

// ---------- o próprio herói, visto de fora na câmera em 3ª pessoa ----------
let boneco = null, bonecoDe = null, bonecoAntes = null, bonecoGolpes = 0, bonecoPulso = 0, bonecoT = 0;
function meuBoneco(h, dt) {
  if (bonecoDe !== jogo) { // ala nova: a cena é outra
    boneco?.removeFromParent();
    boneco = criarBoneco(jogo.classeId); mundo.cena.add(boneco); bonecoDe = jogo; bonecoAntes = [h.x, h.z]; bonecoGolpes = h.golpes;
  }
  boneco.visible = terceira && !(h.morto > 0);
  if (!boneco.visible) return;
  const vel = Math.hypot(h.x - bonecoAntes[0], h.z - bonecoAntes[1]) / Math.max(dt, 0.001); bonecoAntes = [h.x, h.z];
  if (h.golpes !== bonecoGolpes) { bonecoGolpes = h.golpes; bonecoPulso = 0.25; }
  bonecoPulso = Math.max(0, bonecoPulso - dt); bonecoT += dt;
  boneco.anda(bonecoT, Math.min(1, vel / 3)); boneco.golpe(h.golpe, h.combo);
  boneco.position.set(h.x, h.y, h.z); boneco.rotation.y = Math.PI - h.angulo;
  boneco.tingir(...mundo.luzEm(h.x, h.z));
}

/** 3ª pessoa: atrás e um pouco acima do herói (camera.rotation já olha para onde ele olha); chega mais perto se uma parede ficar no meio. */
function cameraAtras(h, mundo) {
  // gira em volta de um ponto acima da cabeça, olhando de leve para baixo: o herói fica inteiro na metade de baixo da tela
  camera.position.set(h.x, h.y + 0.95, h.z); camera.rotation.x -= 0.14; // a vista é estreita no alto (70° na horizontal): longe o bastante para caber o herói inteiro
  const atras = new THREE.Vector3(0, 0, 1).applyEuler(camera.rotation);
  let d = 0;
  while (d < 4.5) {
    const p = camera.position.clone().addScaledVector(atras, d + 0.1);
    // só parede (e chão alto) param a câmera: baús, mesas e estátuas ficam na frente sem empurrá-la
    if ([[-.15, -.15], [.15, -.15], [.15, .15], [-.15, .15]].some(([ox, oz]) => mundo.parede(p.x + ox, p.z + oz) || mundo.alturaEm(p.x + ox, p.z + oz) > p.y - 0.3) || mundo.coberto(p.x, p.y, p.z)) break;
    d += 0.1;
  }
  camera.position.addScaledVector(atras, d);
}

// ---------- laço ----------
const fpsEl = q.has('fps') ? $('#fps') : null;
if (fpsEl) fpsEl.hidden = false;
let quadros = 0, tempoFps = 0, piorQuadro = 0, antes = 0;
// sem escolha no menu, mede os fps jogando (em janelas de 6 s) e, abaixo de 40, desce um degrau do desenho (detalhado → 3D → 2D)
const lento = { n: 0, t: 0 };
let vendo = 0, miniT = 0;
function quadro(agora) {
  if (!jogo) { requestAnimationFrame(quadro); return; } // trocando de ala
  const real = (agora - antes) / 1000, dt = Math.min(0.05, real);
  antes = agora;
  const c = controles.ler();
  if (historia && (esperaCena -= dt) <= 0) {
    if (c.usar || c.menu || !historia.passo(dt)) fecharCena();
    else {
      if (boneco) boneco.visible = false;
      mundo.ceu?.position.copy(camera.position);
      mundo.animar(agora / 1000, camera.position);
      renderer.render(cena, camera);
    }
    requestAnimationFrame(quadro);
    return;
  }
  const aberta = [menu, ficha, balcao, mapa].find((t) => !t.hidden);
  if (aberta && controles.temControle) navegarTela(aberta, c);
  if (c.ficha) abrirFicha();
  if (c.mudo) alternarSom();
  if (c.camera) trocarCamera();
  if (c.menu) abrirMenu();
  if (c.mapa) abrirMapa();
  if (!aberta && ficha.hidden && balcao.hidden && menu.hidden && mapa.hidden) jogo.passo(dt, c);
  vendo += dt; if (vendo > 0.3) { vendo = 0; mapaAla?.ver(jogo.heroi.x, jogo.heroi.z); } // o mapa marca o que o herói viu
  miniT += dt; if (miniT > 0.1) { miniT = 0; desenharMinimapa(); } // fechar com B não vira esquiva
  // lento (abaixo de 40 fps): quem não escolheu a nitidez perde primeiro a nitidez; já no pixelado, vai para o 2D.
  // Com a nitidez escolhida acima do pixelado a lentidão vem dela: não mexe.
  const semEscolha = localStorage.getItem('lume.nitidez') === null;
  if (!modo.simples && (nitidez === 'pixelado' || semEscolha) && localStorage.getItem('lume.simples') === null && menu.hidden && real < 0.25) {
    lento.n++; lento.t += real;
    if (lento.t >= 6) {
      if (lento.n / lento.t < 40) { if (nitidez === 'pixelado') trocarDesenho(true); else { nitidez = 'pixelado'; ajustar(); } }
      lento.n = 0; lento.t = 0;
    }
  }
  const h = jogo.heroi;
  const tremor = h.tremor > 0 ? (Math.random() - 0.5) * 0.05 : 0;
  camera.rotation.set(h.olhar, -h.angulo, 0, 'YXZ');
  camera.position.set(h.x + tremor, h.y + OLHO + tremor, h.z); // sem balanço ao andar: fazia as texturas tremerem
  meuBoneco(h, dt);
  if (terceira) cameraAtras(h, mundo);
  mundo.ceu?.position.copy(camera.position);
  mundo.animar(agora / 1000, camera.position);
  sons.ouvir(h.x, h.z, h.angulo);
  renderer.render(cena, camera);
  mostrarArma(h, dt);
  atualizarPainel(jogo.painel());

  const j = controles.joystick;
  anel.hidden = !j;
  if (j) { anel.style.left = j.x0 + 'px'; anel.style.top = j.y0 + 'px'; bolinha.style.transform = `translate(${j.dx}px, ${j.dy}px)`; }
  if (fpsEl) {
    quadros++; tempoFps += dt; piorQuadro = Math.max(piorQuadro, dt);
    if (tempoFps >= 0.5) { fpsEl.textContent = `${Math.round(quadros / tempoFps)} fps · pior ${Math.round(piorQuadro * 1000)} ms · ${W}×${H}`; quadros = 0; tempoFps = 0; piorQuadro = 0; }
  }
  requestAnimationFrame(quadro);
}
