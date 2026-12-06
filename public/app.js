// Protótipo 3D (marco 2): anda pela ala de exemplo e acerta a gosma. Endereço: /webrpg/?ala=9&fps&h=150
import * as THREE from './vendor/three-0.187.0/three.module.min.js';
import { api, errorText } from './api.js';
import { montarAla } from './js/mundo3d.js';
import { criarControles } from './js/controles.js';
import * as arte from './js/arte.js';

THREE.ColorManagement.enabled = false; // contas de cor direto no sRGB, como na cena de referência

const q = new URLSearchParams(location.search);
const ALTURA = Math.min(400, Math.max(80, +q.get('h') || 150)); // linhas da imagem: pouca = mais pixelado e mais leve
const VEL = 2.6, GIRO = 2.4, ALCANCE = 1.7, MIRA = 0.6;    // casas/s, rad/s, casas, rad para cada lado
const PULO = 3.4, GRAVIDADE = 13; // sobe ~0,45 casa
const OLHAR_MAX = 0.6; // rad para cima ou para baixo com o mouse
const OLHO = 0.7; // olhos a 0,7 casa do chão: o estrado de meia casa fica abaixo do olhar

const $ = (s) => document.querySelector(s);
const tela = $('#tela'), hud = $('#hud'), espadaCv = $('#espada'), inicio = $('#inicio');
let ala;
try {
  ala = await api('ala?n=' + (q.get('ala') || '9'));
} catch (e) {
  inicio.querySelector('p').textContent = errorText(e);
  throw e;
}
$('#jogar').disabled = false;

// ---------- three.js em baixa resolução ----------
const renderer = new THREE.WebGLRenderer({ canvas: tela, antialias: false, powerPreference: 'high-performance' });
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
renderer.setPixelRatio(1);
const cena = new THREE.Scene();
const mundo = montarAla(ala);
cena.add(mundo.cena);
cena.fog = mundo.nevoa;
cena.background = mundo.nevoa.color;
const camera = new THREE.PerspectiveCamera(40, 2, 0.05, 60);

let W = 0, H = 0;
function ajustar() {
  const aspecto = innerWidth / innerHeight;
  H = ALTURA; W = Math.round(ALTURA * aspecto);
  renderer.setSize(W, H, false);
  espadaCv.width = W; espadaCv.height = H;
  camera.aspect = aspecto;
  camera.fov = 2 * Math.atan(Math.tan((70 / 2) * Math.PI / 180) / aspecto) * 180 / Math.PI; // 70° na horizontal
  camera.updateProjectionMatrix();
}
addEventListener('resize', ajustar);
ajustar();

// ---------- herói ----------
const heroi = { ...mundo.inicio, passo: 0, olhar: 0, vy: 0, noAr: false };
if (q.get('pos')) { const [x, z, a] = q.get('pos').split(',').map(Number); Object.assign(heroi, { x, z, angulo: (a || 0) * Math.PI / 180 }); } // para testes: ?pos=x,z,graus
heroi.y = mundo.alturaEm(heroi.x, heroi.z);

// ---------- espada na mão ----------
const espadaImg = arte.sprite(arte.ESPADA);
let golpe = -1; // segundos desde o golpe; -1 = parada
function desenharEspada(andando) {
  const ctx = espadaCv.getContext('2d');
  ctx.clearRect(0, 0, W, H);
  ctx.imageSmoothingEnabled = false;
  const P = Math.max(2, Math.round(H / 32));
  const balanco = andando ? Math.round(Math.abs(Math.sin(heroi.passo)) * P * 1.5) : 0;
  let ox = 0, oy = 0;
  if (golpe >= 0) { const t = Math.sin(Math.min(1, golpe / 0.25) * Math.PI); ox = -t * W * 0.12; oy = -t * H * 0.22; }
  ctx.drawImage(espadaImg, Math.round(W * 0.62 + ox), Math.round(H - espadaImg.height * P + P * 2 + balanco + oy), espadaImg.width * P, espadaImg.height * P);
}

// ---------- monstros: vida, piscar, fumaça e voltar ----------
for (const m of mundo.monstros) Object.assign(m, { vida: 3, pisca: 0, volta: 0 });
const fumacas = [];
function numeroDeDano(m, valor) {
  const p = new THREE.Vector3(m.x, m.sprite.position.y + m.sprite.scale.y * 0.6, m.z).project(camera);
  const el = document.createElement('div');
  el.className = 'dano';
  el.textContent = valor;
  el.style.left = ((p.x + 1) / 2 * 100) + '%';
  el.style.top = ((1 - p.y) / 2 * 100) + '%';
  hud.append(el);
  el.addEventListener('animationend', () => el.remove());
}
function atacar() {
  // mira assistida: o monstro vivo mais perto do centro, dentro do alcance e do ângulo
  let alvo = null, melhor = Infinity;
  for (const m of mundo.monstros) {
    if (m.vida <= 0) continue;
    const dx = m.x - heroi.x, dz = m.z - heroi.z, dist = Math.hypot(dx, dz);
    let ang = Math.atan2(dx, -dz) - heroi.angulo;
    ang = Math.atan2(Math.sin(ang), Math.cos(ang));
    if (dist <= ALCANCE && Math.abs(ang) <= MIRA && Math.abs(ang) < melhor) { alvo = m; melhor = Math.abs(ang); }
  }
  if (!alvo) return;
  alvo.vida -= 1;
  alvo.pisca = 0.12;
  numeroDeDano(alvo, '-1');
  navigator.vibrate?.(30);
  if (alvo.vida <= 0) {
    alvo.sprite.visible = false;
    alvo.volta = 3;
    const f = mundo.criarSprite('fumaca', alvo.x, alvo.z);
    f.material.transparent = true;
    fumacas.push({ s: f, t: 0, base: f.scale.clone() });
  }
}

// ---------- controles e o que aparece por cima ----------
const controles = criarControles(hud, { aoMudarModo: (m) => { document.body.dataset.modo = m; } });
document.body.dataset.modo = controles.modo;
$('#atacar').addEventListener('pointerdown', (e) => { e.stopPropagation(); controles.apertar('atacar'); });
const anel = $('#joystick'), bolinha = anel.firstElementChild;

const fpsEl = q.has('fps') ? $('#fps') : null;
if (fpsEl) fpsEl.hidden = false;
let quadros = 0, tempoFps = 0, piorQuadro = 0;

// ---------- laço ----------
let antes = performance.now();
function quadro(agora) {
  const dt = Math.min(0.05, (agora - antes) / 1000);
  antes = agora;
  const c = controles.ler();

  heroi.angulo += c.giroTecla * GIRO * dt + c.giroArrasto;
  heroi.olhar = Math.max(-OLHAR_MAX, Math.min(OLHAR_MAX, heroi.olhar + c.olhar));
  const sen = Math.sin(heroi.angulo), cos = Math.cos(heroi.angulo);
  const mag = Math.min(1, Math.hypot(c.frente, c.lado));
  const k = mag > 0 ? VEL * dt * mag / Math.hypot(c.frente, c.lado) : 0;
  const mx = (sen * c.frente + cos * c.lado) * k, mz = (-cos * c.frente + sen * c.lado) * k;
  // a subida conta a partir do chão embaixo, não dos pés: pulando não se alcança o que andando não se alcança
  const chaoAqui = mundo.alturaEm(heroi.x, heroi.z);
  if (mundo.podeEstar(heroi.x + mx, heroi.z, chaoAqui)) heroi.x += mx; // eixo por eixo: desliza na parede
  if (mundo.podeEstar(heroi.x, heroi.z + mz, chaoAqui)) heroi.z += mz;
  const andando = mag > 0.05;
  if (andando) heroi.passo += dt * 9;
  const chao = mundo.alturaEm(heroi.x, heroi.z);
  if (c.pular && !heroi.noAr) { heroi.vy = PULO; heroi.noAr = true; }
  if (heroi.noAr || heroi.y > chao + 0.01) {
    heroi.vy -= GRAVIDADE * dt; heroi.y += heroi.vy * dt;
    if (heroi.y <= chao) { heroi.y = chao; heroi.vy = 0; heroi.noAr = false; }
  } else heroi.y += (chao - heroi.y) * Math.min(1, dt * 12); // sobe degrau suave

  if (c.atacar && golpe < 0) { golpe = 0; atacar(); }
  if (golpe >= 0) { golpe += dt; if (golpe > 0.4) golpe = -1; }

  for (const m of mundo.monstros) {
    if (m.pisca > 0) { m.pisca -= dt; m.sprite.material.map = m.pisca > 0 ? m.branco : m.normal; }
    if (m.volta > 0) { m.volta -= dt; if (m.volta <= 0) { m.vida = 3; m.sprite.visible = true; } }
  }
  for (let i = fumacas.length - 1; i >= 0; i--) {
    const f = fumacas[i];
    f.t += dt;
    f.s.scale.copy(f.base).multiplyScalar(1 + f.t * 2);
    f.s.material.opacity = Math.max(0, 1 - f.t / 0.5);
    if (f.t > 0.5) { f.s.removeFromParent(); fumacas.splice(i, 1); }
  }

  camera.position.set(heroi.x, heroi.y + OLHO, heroi.z); // sem balanço ao andar: fazia as texturas tremerem
  camera.rotation.set(heroi.olhar, -heroi.angulo, 0, 'YXZ');
  renderer.render(cena, camera);
  desenharEspada(andando);

  const j = controles.joystick;
  anel.hidden = !j;
  if (j) { anel.style.left = j.x0 + 'px'; anel.style.top = j.y0 + 'px'; bolinha.style.transform = `translate(${j.dx}px, ${j.dy}px)`; }

  if (fpsEl) {
    quadros++; tempoFps += dt; piorQuadro = Math.max(piorQuadro, dt);
    if (tempoFps >= 0.5) { fpsEl.textContent = `${Math.round(quadros / tempoFps)} fps · pior ${Math.round(piorQuadro * 1000)} ms · ${W}×${H}`; quadros = 0; tempoFps = 0; piorQuadro = 0; }
  }
  requestAnimationFrame(quadro);
}

// ---------- começar: tela cheia e deitado no celular ----------
const comecar = () => { inicio.hidden = true; antes = performance.now(); requestAnimationFrame(quadro); };
if (q.has('jogar')) comecar(); // para testes: começa sem o botão (e sem tela cheia)
$('#jogar').addEventListener('click', async () => {
  if (controles.modo === 'teclado') controles.travarMouse();
  if (controles.modo === 'toque') {
    try { await document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }); } catch { /* iPhone não tem */ }
    try { await screen.orientation?.lock?.('landscape'); } catch { /* só funciona em tela cheia, no Android */ }
  }
  comecar();
});
