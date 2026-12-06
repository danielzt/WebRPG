// Toque e teclado numa interface só (AGENTS.md): o jogo chama ler() a cada quadro e nunca olha tecla nem dedo.
// Toque: metade esquerda é o joystick (andar), metade direita arrasta para girar, e há o botão Atacar.
// Teclado: W/S ou ↑/↓ andam, A/D andam de lado, ←/→ ou Q/E giram, Espaço pula, J ataca, F usa.
// Mouse (PC): clicar na cena prende o mouse; depois ele olha e o clique ataca. Esc solta.

const TECLAS = {
  KeyW: 'frente', ArrowUp: 'frente', KeyS: 'tras', ArrowDown: 'tras', KeyA: 'esq', KeyD: 'dir',
  ArrowLeft: 'girarEsq', KeyQ: 'girarEsq', ArrowRight: 'girarDir', KeyE: 'girarDir',
  Space: 'pular', KeyJ: 'atacar', KeyF: 'usar', ShiftLeft: 'esquiva', ShiftRight: 'esquiva',
};
const RAIO_JOYSTICK = 46;      // px: arrastar isso é andar na velocidade máxima
const GIRO_POR_PIXEL = 0.009;  // rad por px arrastado na metade direita
const MOUSE_POR_PIXEL = 0.0025; // rad por px do mouse preso

export function criarControles(area, { aoMudarModo } = {}) {
  const apertadas = new Set();
  const pedidos = new Set();    // ações de um toque só (atacar, usar), consumidas no ler()
  let giroAcumulado = 0, olharAcumulado = 0;
  let joystick = null;          // { id, x0, y0, dx, dy }
  let arrasto = null;           // { id, x }
  let modo = matchMedia('(pointer: coarse)').matches ? 'toque' : 'teclado';

  const usar = (m) => { if (m !== modo) { modo = m; aoMudarModo?.(m); } };

  const teclaDown = (e) => {
    const acao = TECLAS[e.code];
    if (!acao) return;
    e.preventDefault();
    usar('teclado');
    if (!e.repeat && (acao === 'atacar' || acao === 'usar' || acao === 'esquiva' || acao === 'pular')) pedidos.add(acao);
    apertadas.add(acao);
  };
  const teclaUp = (e) => { const acao = TECLAS[e.code]; if (acao) apertadas.delete(acao); };
  addEventListener('keydown', teclaDown);
  addEventListener('keyup', teclaUp);
  addEventListener('blur', () => apertadas.clear());

  const preso = () => document.pointerLockElement === area;
  const travarMouse = () => { if (!preso()) area.requestPointerLock?.()?.catch?.(() => {}); };
  addEventListener('mousemove', (e) => {
    if (!preso()) return;
    giroAcumulado += e.movementX * MOUSE_POR_PIXEL;
    olharAcumulado -= e.movementY * MOUSE_POR_PIXEL;
  });

  const down = (e) => {
    if (e.pointerType === 'mouse') {
      if (e.button !== 0) return;
      usar('teclado');
      if (preso()) pedidos.add('atacar'); else travarMouse();
      return;
    }
    usar('toque');
    if (e.clientX < innerWidth / 2 && !joystick) joystick = { id: e.pointerId, x0: e.clientX, y0: e.clientY, dx: 0, dy: 0 };
    else if (!arrasto) arrasto = { id: e.pointerId, x: e.clientX };
    area.setPointerCapture?.(e.pointerId);
  };
  const move = (e) => {
    if (joystick?.id === e.pointerId) { joystick.dx = e.clientX - joystick.x0; joystick.dy = e.clientY - joystick.y0; }
    if (arrasto?.id === e.pointerId) { giroAcumulado += (e.clientX - arrasto.x) * GIRO_POR_PIXEL; arrasto.x = e.clientX; }
  };
  const up = (e) => {
    if (joystick?.id === e.pointerId) joystick = null;
    if (arrasto?.id === e.pointerId) arrasto = null;
  };
  area.addEventListener('pointerdown', down);
  area.addEventListener('pointermove', move);
  area.addEventListener('pointerup', up);
  area.addEventListener('pointercancel', up);

  return {
    get modo() { return modo; },
    /** Prende o mouse para olhar (precisa vir de um clique). */
    travarMouse,
    /** Joystick atual, para desenhar: null ou { x0, y0, dx, dy } já limitado ao raio. */
    get joystick() {
      if (!joystick) return null;
      const d = Math.hypot(joystick.dx, joystick.dy), k = d > RAIO_JOYSTICK ? RAIO_JOYSTICK / d : 1;
      return { x0: joystick.x0, y0: joystick.y0, dx: joystick.dx * k, dy: joystick.dy * k, raio: RAIO_JOYSTICK };
    },
    /** Botões na tela (Atacar, Usar…) chamam isto. */
    apertar(acao) { usar('toque'); pedidos.add(acao); },
    /**
     * Estado deste quadro. frente e lado vão de -1 a 1; giro é em rad/s pelo teclado mais o giro
     * já arrastado no toque ou no mouse (em rad, aplicado de uma vez); olhar é o quanto o mouse subiu/desceu
     * a vista (rad); atacar/usar/esquiva/pular valem só neste quadro.
     */
    ler() {
      let frente = (apertadas.has('frente') ? 1 : 0) - (apertadas.has('tras') ? 1 : 0);
      let lado = (apertadas.has('dir') ? 1 : 0) - (apertadas.has('esq') ? 1 : 0);
      const j = this.joystick;
      if (j) { frente = -j.dy / RAIO_JOYSTICK; lado = j.dx / RAIO_JOYSTICK; }
      const giroTecla = (apertadas.has('girarDir') ? 1 : 0) - (apertadas.has('girarEsq') ? 1 : 0);
      const estado = {
        frente, lado, giroTecla, giroArrasto: giroAcumulado, olhar: olharAcumulado, pular: pedidos.has('pular'),
        atacar: pedidos.has('atacar') || apertadas.has('atacar'),
        usar: pedidos.has('usar'), esquiva: pedidos.has('esquiva'),
      };
      giroAcumulado = 0; olharAcumulado = 0;
      pedidos.clear();
      return estado;
    },
  };
}
