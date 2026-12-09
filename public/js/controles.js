// Toque e teclado numa interface só (AGENTS.md): o jogo chama ler() a cada quadro e nunca olha tecla nem dedo.
// Toque: metade esquerda é o joystick (andar), metade direita arrasta para girar e olhar para cima e para baixo, e há os botões.
// Teclado: W/S ou ↑/↓ andam, A/D andam de lado, ←/→ ou Q/E giram, Shift corre, C esquiva, Espaço pula, J ataca, F usa.
// Mouse (PC): clicar na cena prende o mouse; depois ele olha e o clique ataca. Esc solta.
// Controle (gamepad, no PC ou no celular): lido a cada ler() pela Gamepad API, no mapeamento padrão (Xbox/PlayStation).

const TECLAS = {
  KeyW: 'frente', ArrowUp: 'frente', KeyS: 'tras', ArrowDown: 'tras', KeyA: 'esq', KeyD: 'dir',
  ArrowLeft: 'girarEsq', KeyQ: 'girarEsq', ArrowRight: 'girarDir', KeyE: 'girarDir',
  Space: 'pular', KeyJ: 'atacar', KeyF: 'usar', Digit1: 'hab1', Digit2: 'hab2', Digit3: 'hab3', Digit4: 'hab4', Digit5: 'hab5', Digit6: 'hab6', Digit7: 'hab7', Digit8: 'hab8', KeyR: 'pocao', KeyI: 'ficha', KeyH: 'ajuda', KeyM: 'mapa', KeyK: 'mudo', KeyN: 'mapa', KeyV: 'camera', Tab: 'menu', ShiftLeft: 'correr', ShiftRight: 'correr', KeyC: 'esquiva',
};
const UM_TOQUE = ['atacar', 'usar', 'esquiva', 'pular', 'hab1', 'hab2', 'hab3', 'hab4', 'hab5', 'hab6', 'hab7', 'hab8', 'pocao', 'ficha', 'ajuda', 'mudo', 'camera', 'menu', 'mapa', 'minimapa']; // valem uma vez por aperto
const RAIO_JOYSTICK = 46;      // px: arrastar isso é andar na velocidade máxima
const GIRO_POR_PIXEL = 0.009;  // rad por px arrastado na metade direita
const MOUSE_POR_PIXEL = 0.0025; // rad por px do mouse preso
const SALTO_FALSO = 120;        // px num evento só: mão humana não faz isso entre dois eventos
// botões do controle pela ordem do mapeamento padrão: A B X Y, LB RB LT RT, Select Start, L3 R3, cima baixo esquerda direita
const BOTOES = ['pular', 'esquiva', 'atacar', 'usar', 'hab1', 'hab2', 'pocao', 'atacar', 'ficha', 'menu', 'correr', 'ajuda', 'hab4', 'hab6', 'hab3', 'hab5'];
const DIRECOES = { hab4: 'cima', hab6: 'baixo', hab3: 'esq', hab5: 'dir' }; // o direcional também escolhe nos menus
const ZONA_MORTA = 0.2;         // analógico gasto não anda sozinho
const OLHAR_CONTROLE = 1.5;     // rad/s com o analógico direito todo para cima

export function criarControles(area, { aoMudarModo } = {}) {
  const apertadas = new Set();
  const pedidos = new Set();    // ações de um toque só (atacar, usar), consumidas no ler()
  let giroAcumulado = 0, olharAcumulado = 0;
  let joystick = null;          // { id, x0, y0, dx, dy }
  let arrasto = null;           // { id, x }
  let modo = matchMedia('(pointer: coarse)').matches ? 'toque' : 'teclado';

  const usar = (m) => { if (m !== modo) { modo = m; aoMudarModo?.(m); } };

  let botoesAntes = new Set(), correndo = false, ultimaLeitura = performance.now();
  const lerControle = () => {
    const p = [...(navigator.getGamepads?.() ?? [])].find((g) => g?.connected);
    if (!p) return null;
    const eixo = (i) => { const v = p.axes[i] ?? 0; return Math.abs(v) < ZONA_MORTA ? 0 : v; };
    const agora = new Set(p.buttons.flatMap((b, i) => (b.pressed && BOTOES[i] ? [BOTOES[i]] : [])));
    let direcao = null;
    for (const a of agora) if (!botoesAntes.has(a)) { pedidos.add(a); direcao ??= DIRECOES[a] ?? null; }
    botoesAntes = agora;
    const g = { frente: -eixo(1), lado: eixo(0), giro: eixo(2), olhar: -eixo(3), agora, direcao };
    // L3 liga a corrida e ela segue até soltar o analógico: segurar o analógico apertado cansa o dedo
    if (pedidos.has('correr')) correndo = true;
    if (Math.hypot(g.frente, g.lado) < 0.3) correndo = false;
    if (agora.size || g.frente || g.lado || g.giro || g.olhar) usar('teclado'); // some com os botões de toque
    return g;
  };

  const teclaDown = (e) => {
    const acao = TECLAS[e.code];
    if (!acao || e.target.closest?.('input, textarea')) return; // escrevendo o nome do herói
    e.preventDefault();
    usar('teclado');
    if (!e.repeat && UM_TOQUE.includes(acao)) pedidos.add(acao);
    apertadas.add(acao);
  };
  const teclaUp = (e) => { const acao = TECLAS[e.code]; if (acao) apertadas.delete(acao); };
  addEventListener('keydown', teclaDown);
  addEventListener('keyup', teclaUp);
  addEventListener('blur', () => apertadas.clear());

  const preso = () => document.pointerLockElement === area;
  // menu, ficha, loja e queda são <section> dentro da área: com uma aberta, o mouse fica solto para clicar
  const telaAberta = () => !!area.querySelector?.('section:not([hidden])');
  // movimento cru (sem a aceleração do Windows); se o navegador não aceitar, prende do jeito normal
  const travarMouse = () => {
    if (preso() || !area.requestPointerLock || telaAberta()) return;
    const p = area.requestPointerLock({ unadjustedMovement: true });
    p?.catch?.(() => area.requestPointerLock()?.catch?.(() => {}));
  };
  addEventListener('mousemove', (e) => {
    if (!preso()) return;
    // o Chrome no Windows às vezes manda um salto falso de centenas de pixels num evento só: a vista pulava
    if (Math.abs(e.movementX) > SALTO_FALSO || Math.abs(e.movementY) > SALTO_FALSO) return;
    giroAcumulado += e.movementX * MOUSE_POR_PIXEL;
    olharAcumulado -= e.movementY * MOUSE_POR_PIXEL;
  });

  const down = (e) => {
    if (e.pointerType === 'mouse') {
      // clique num menu, na ficha ou na loja (que ficam dentro da área) é do botão: prender o mouse ali sumia com o cursor
      if (e.button !== 0 || e.target.closest?.('section, button')) return;
      usar('teclado');
      if (preso()) pedidos.add('atacar'); else travarMouse();
      return;
    }
    usar('toque');
    if (e.clientX < innerWidth / 2 && !joystick) joystick = { id: e.pointerId, x0: e.clientX, y0: e.clientY, dx: 0, dy: 0 };
    else if (!arrasto) arrasto = { id: e.pointerId, x: e.clientX, y: e.clientY };
    area.setPointerCapture?.(e.pointerId);
  };
  const move = (e) => {
    if (joystick?.id === e.pointerId) { joystick.dx = e.clientX - joystick.x0; joystick.dy = e.clientY - joystick.y0; }
    if (arrasto?.id === e.pointerId) {
      giroAcumulado += (e.clientX - arrasto.x) * GIRO_POR_PIXEL;
      olharAcumulado -= (e.clientY - arrasto.y) * GIRO_POR_PIXEL; // arrastar para cima olha para cima
      arrasto.x = e.clientX; arrasto.y = e.clientY;
    }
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
    /** Há um controle (gamepad) ligado? */
    get temControle() { return [...(navigator.getGamepads?.() ?? [])].some((g) => g?.connected); },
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
    /** Botão que se segura (Atacar repete, o escudo do Guardião fica levantado). */
    segurar(acao, ligado) { if (ligado) { usar('toque'); pedidos.add(acao); apertadas.add(acao); } else apertadas.delete(acao); },
    /**
     * Estado deste quadro. frente e lado vão de -1 a 1; giro é em rad/s pelo teclado mais o giro
     * já arrastado no toque ou no mouse (em rad, aplicado de uma vez); olhar é o quanto o mouse subiu/desceu
     * a vista (rad); atacar/usar/esquiva/pular valem só neste quadro.
     */
    ler() {
      if (preso() && telaAberta()) document.exitPointerLock?.(); // um pedido de prender que chegou depois de abrir o menu
      let frente = (apertadas.has('frente') ? 1 : 0) - (apertadas.has('tras') ? 1 : 0);
      let lado = (apertadas.has('dir') ? 1 : 0) - (apertadas.has('esq') ? 1 : 0);
      const j = this.joystick;
      if (j) { frente = -j.dy / RAIO_JOYSTICK; lado = j.dx / RAIO_JOYSTICK; }
      let giroTecla = (apertadas.has('girarDir') ? 1 : 0) - (apertadas.has('girarEsq') ? 1 : 0);
      const agora = performance.now(), dt = Math.min(0.1, (agora - ultimaLeitura) / 1000);
      ultimaLeitura = agora;
      const g = lerControle();
      if (g) {
        if (g.frente || g.lado) { frente = g.frente; lado = g.lado; }
        giroTecla += g.giro;
        olharAcumulado += g.olhar * OLHAR_CONTROLE * dt;
      }
      const segura = (a) => apertadas.has(a) || !!g?.agora.has(a);
      const estado = {
        frente, lado, giroTecla, giroArrasto: giroAcumulado, olhar: olharAcumulado, pular: pedidos.has('pular'),
        atacar: pedidos.has('atacar') || segura('atacar'),
        usar: pedidos.has('usar'), esquiva: pedidos.has('esquiva'), segurandoEsquiva: segura('esquiva'), correr: apertadas.has('correr') || correndo,
        direcao: g?.direcao ?? null, // só do direcional do controle, para escolher nos menus
        hab: [1, 2, 3, 4, 5, 6, 7, 8].findIndex((n) => pedidos.has('hab' + n)), // -1: nenhuma
        pocao: pedidos.has('pocao'), ficha: pedidos.has('ficha'), ajuda: pedidos.has('ajuda'), mudo: pedidos.has('mudo'), camera: pedidos.has('camera'), menu: pedidos.has('menu'), mapa: pedidos.has('mapa'), minimapa: pedidos.has('minimapa'),
      };
      giroAcumulado = 0; olharAcumulado = 0;
      pedidos.clear();
      return estado;
    },
  };
}
