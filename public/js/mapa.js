// O mapa da ala (marco 19): a planta da parte que o herói já viu, com santuários, portas, saídas, baús (os abertos
// apagados, os escondidos em roxo) e o próprio herói, e o contador de segredos e baús. A parte vista fica neste aparelho
// (localStorage 'lume.visto:<herói>:<ala>'), porque cada um explora do seu jeito.

const COR = {
  fora: '#120C0A', chao: '#B8A886', parede: '#4A3A2E', agua: '#3F7FC0', buraco: '#1A1210', grade: '#8A8494', cerca: '#4F8A4A',
  porta: '#B07A44', saida: '#6FD87A', heroi: '#FFE08A', amigo: '#6FB0FF', santuario: '#6FE0FF', bau: '#E8B84A', aberto: '#6A5E50',
  segredo: '#C48CFF', guardiao: '#E8533A', morador: '#F3E3BF',
};
const PAREDE = '#WVBPtELFThwdCS';
const VIZ = [[1, 0], [-1, 0], [0, 1], [0, -1]];

/**
 * ala: a ala do servidor; mundo: de mundo3d (parede); chave: um pedaço do token do herói.
 * ver(x, z): marca o que se vê dali (chamar algumas vezes por segundo). desenhar(canvas, estado) e contagem(grupo).
 */
export function criarMapa(ala, mundo, chave) {
  const L = ala.largura, A = ala.altura, nome = `lume.visto:${chave}:${ala.numero}`;
  const visto = new Uint8Array(L * A);
  try { const s = localStorage.getItem(nome) || ''; for (let i = 0; i < s.length && i < visto.length; i++) visto[i] = s.charCodeAt(i) === 49 ? 1 : 0; } catch {}
  let mudou = false, gravado = performance.now();
  const casa = (x, y) => ala.grade[y]?.[x] ?? '#';

  /** A visão: busca pelas casas que não bloqueiam até 6 casas de caminho, anotando as paredes que encontra. */
  function ver(hx, hz) {
    const x0 = Math.floor(hx), y0 = Math.floor(hz), fila = [[x0, y0, 0]], passou = new Set([`${x0},${y0}`]);
    while (fila.length) {
      const [x, y, d] = fila.shift();
      if (x < 0 || y < 0 || x >= L || y >= A) continue;
      if (!visto[y * L + x]) { visto[y * L + x] = 1; mudou = true; }
      if (d >= 6 || (d > 0 && mundo.parede(x + 0.5, y + 0.5))) continue;
      for (const [dx, dy] of VIZ) { const k = `${x + dx},${y + dy}`; if (!passou.has(k)) { passou.add(k); fila.push([x + dx, y + dy, d + 1]); } }
    }
    if (mudou && performance.now() - gravado > 3000) gravar();
  }
  function gravar() {
    if (!mudou) return;
    try { localStorage.setItem(nome, String.fromCharCode(...visto.map((v) => 48 + v))); } catch {}
    mudou = false; gravado = performance.now();
  }

  /** Quantos baús e segredos (baús escondidos atrás de passagens) a ala tem, e quantos o grupo já abriu. */
  function contagem(grupo) {
    const baus = ala.objetos.filter((o) => o.tipo === 'bau'), aberto = (o) => grupo.baus.includes(`${ala.numero}:${Math.floor(o.x)},${Math.floor(o.y)}`);
    const seg = baus.filter((o) => o.flags[0] === 'segredo');
    return { baus: baus.length, bausAbertos: baus.filter(aberto).length, segredos: seg.length, segredosAchados: seg.filter(aberto).length };
  }

  /** A planta no canvas: casas vistas, os objetos delas, os amigos e o herói (um triângulo apontando para onde olha). */
  /** O mapa inteiro, na tela do mapa (N). */
  function desenhar(canvas, estado) {
    const k = 8; // desenha nítido e a tela estica (pixelated) até caber
    canvas.width = L * k; canvas.height = A * k;
    canvas.style.width = `min(88vw, ${(66 * L / A).toFixed(1)}vh)`;
    pintar(canvas.getContext('2d'), estado, 0, 0, L, A, k);
  }
  /** O minimapa (M): as casas vistas num quadrado de 2 × raio + 1 casas em volta do herói, com o norte para cima. */
  function desenharMini(canvas, estado, raio = 10) {
    const k = 6, n = raio * 2 + 1;
    if (canvas.width !== n * k) { canvas.width = n * k; canvas.height = n * k; }
    pintar(canvas.getContext('2d'), estado, Math.floor(estado.heroi.x) - raio, Math.floor(estado.heroi.z) - raio, n, n, k);
  }
  /** Pinta o pedaço da ala que começa na casa (x0, y0), com w × hh casas de k pixels: casas vistas, objetos, amigos e o herói. */
  function pintar(c, { heroi, amigos, grupo, guardiaoVencido }, x0, y0, w, hh, k) {
    c.save();
    c.fillStyle = COR.fora; c.fillRect(0, 0, w * k, hh * k);
    c.translate(-x0 * k, -y0 * k);
    const aberta = (x, y) => !mundo.parede(x + 0.5, y + 0.5);
    for (let y = Math.max(0, y0); y < Math.min(A, y0 + hh); y++) for (let x = Math.max(0, x0); x < Math.min(L, x0 + w); x++) {
      if (!visto[y * L + x]) continue;
      const ch = casa(x, y);
      c.fillStyle = ch === '~' ? COR.agua : ch === 'o' ? COR.buraco : ch === 'G' ? COR.grade : ch === 'H' ? COR.cerca
        : ch === 'X' ? COR.saida : 'DK'.includes(ch) ? COR.porta : ch === 'S' ? (aberta(x, y) ? COR.segredo : COR.parede) : PAREDE.includes(ch) ? COR.parede : COR.chao;
      c.fillRect(x * k, y * k, k, k);
    }
    const ponto = (x, y, cor, r = 0.36) => { c.fillStyle = cor; c.beginPath(); c.arc(x * k, y * k, Math.max(2, k * r), 0, Math.PI * 2); c.fill(); };
    for (const o of ala.objetos) {
      const x = Math.floor(o.x), y = Math.floor(o.y);
      if (!visto[y * L + x] || x < x0 || y < y0 || x >= x0 + w || y >= y0 + hh) continue;
      if (o.tipo === 'santuario') ponto(x + 0.5, y + 0.5, COR.santuario, 0.45);
      else if (o.tipo === 'bau') {
        const aberto = grupo.baus.includes(`${ala.numero}:${x},${y}`);
        c.fillStyle = aberto ? COR.aberto : o.flags[0] === 'segredo' ? COR.segredo : COR.bau;
        c.fillRect((x + 0.2) * k, (y + 0.25) * k, k * 0.6, k * 0.5);
      } else if (o.tipo === 'guardiao' && !guardiaoVencido) ponto(x + 0.5, y + 0.5, COR.guardiao, 0.6);
      else if (o.tipo === 'npc') ponto(x + 0.5, y + 0.5, COR.morador, 0.28);
    }
    for (const a of amigos) ponto(a.x, a.z, COR.amigo, 0.4);
    const s = Math.sin(heroi.angulo), co = Math.cos(heroi.angulo), r = k * 1.8; // grande: é o que se procura primeiro
    c.fillStyle = COR.heroi; c.strokeStyle = '#2A1A10'; c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(heroi.x * k + s * r, heroi.z * k - co * r);
    c.lineTo(heroi.x * k - s * r * 0.6 + co * r * 0.6, heroi.z * k + co * r * 0.6 + s * r * 0.6);
    c.lineTo(heroi.x * k - s * r * 0.6 - co * r * 0.6, heroi.z * k + co * r * 0.6 - s * r * 0.6);
    c.closePath(); c.fill(); c.stroke();
    c.restore();
  }

  return { ver, gravar, contagem, desenhar, desenharMini };
}

/** O contador em palavras (mapa e menu). */
export const textoContagem = (n) => `Segredos achados: ${n.segredosAchados} de ${n.segredos} · Baús abertos: ${n.bausAbertos} de ${n.baus}`;
