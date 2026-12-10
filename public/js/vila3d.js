// A silhueta da Vila de Lume: telhados, chaminés com fumaça, telheiros, toldos e varais de bandeirinhas.
// É cenário montado em código (como as paredes e as placas): igual nos três desenhos e sem colisão.
// Onde fica cada coisa vem da seção [ala] de src/mundo/ala0.txt.
import * as THREE from '../vendor/three-0.187.0/three.module.min.js';
import * as arte from './arte.js';

const CORES_TOLDO = ['#C0392B', '#2F8F5A', '#2F5FA8'];
const CORES_BANDEIRA = ['#E8B84A', '#C0392B', '#2F8F5A', '#2F5FA8', '#8E6BD0', '#F28CA6'];

/** "1,11,9x15 34,11,9x15" => [{ x, z, l, a }]: retângulos em casas. */
export const retangulos = (texto) => [...String(texto || '').matchAll(/(\d+),(\d+),(\d+)x(\d+)/g)].map(([, x, z, l, a]) => ({ x: +x, z: +z, l: +l, a: +a }));
export const dentroDe = (rets, x, z) => rets.some((r) => x >= r.x && z >= r.z && x < r.x + r.l && z < r.z + r.a);

/**
 * Monta as peças na cena. ceuLuz = a luz a céu aberto da hora ([r, g, b]); luzEm = a luz num ponto do chão;
 * janelas = [x, z, dx, dz] de cada janela vista da rua. Devolve animar(t) (a fumaça).
 */
export function montarVila(ala, { cena, textura, luzEm, ceuLuz, janelas }) {
  const lotes = new Map();
  /** Triângulo ou quadrilátero num lote por textura (ou só cor), com a cor da luz já multiplicada. */
  const poli = (chave, fazer, pts, uvs, cor) => {
    if (!lotes.has(chave)) lotes.set(chave, { fazer, pos: [], uv: [], cor: [] });
    const l = lotes.get(chave);
    for (let i = 2; i < pts.length; i++) for (const j of [0, i - 1, i]) { l.pos.push(...pts[j]); l.uv.push(...(uvs?.[j] ?? [0, 0])); l.cor.push(...cor); }
  };
  const vezes = (c, k) => c.map((v) => v * k);
  const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);
  const tingir = (c, luz) => hex(c).map((v, i) => v * Math.min(1.15, luz[i]));
  const caixa = (l, a, f, x, y, z, cor, luz = luzEm(x, z)) => {
    const p = new THREE.BoxGeometry(l, a, f).toNonIndexed().translate(x, y, z).attributes.position, c = tingir(cor, luz);
    for (let i = 0; i < p.count; i += 3) poli('liso', null, [0, 1, 2].map((j) => [p.getX(i + j), p.getY(i + j), p.getZ(i + j)]), null, c);
  };

  // ---------- telhados de duas águas, com beiral; a cumeeira acompanha o lado maior ----------
  const TELHA = ['telha', () => arte.telha()], OITAO = ['oitao', () => arte.enxaimel()];
  const alturaTelhado = (r) => Math.min(2, Math.min(r.l, r.a) * 0.22);
  const telhados = retangulos(ala.info.telhados);
  for (const r of telhados) {
    const aoLongoZ = r.a >= r.l, curto = aoLongoZ ? r.l : r.a, longo = aoLongoZ ? r.a : r.l, sobe = alturaTelhado(r);
    // p(u, y, v): u atravessa o telhado (0..curto), v corre na cumeeira (0..longo)
    const p = (u, y, v) => (aoLongoZ ? [r.x + u, y, r.z + v] : [r.x + v, y, r.z + u]);
    const beiral = 0.3, ponta = 0.15, base = 3.02, queda = sobe * beiral / (curto / 2), meio = curto / 2;
    for (const [u, sombra] of [[-beiral, 1], [curto + beiral, 0.78]]) {
      const agua = Math.hypot(meio + beiral, sobe + queda);
      poli(...TELHA, [p(u, base - queda, -ponta), p(u, base - queda, longo + ponta), p(meio, base + sobe, longo + ponta), p(meio, base + sobe, -ponta)],
        [[-ponta, 0], [longo + ponta, 0], [longo + ponta, agua], [-ponta, agua]], vezes(ceuLuz, sombra));
    }
    // o oitão: o triângulo de enxaimel nas duas pontas
    for (const v of [0, longo]) poli(...OITAO, [p(0, base, v), p(curto, base, v), p(meio, base + sobe, v)], [[0, base], [curto, base], [meio, base + sobe]], vezes(ceuLuz, 0.9));
  }

  // ---------- chaminés: sobre as lareiras (casas F) que ficam debaixo de um telhado ----------
  const fumacas = [];
  const grade = ala.grade;
  for (const r of telhados) for (let z = r.z; z < r.z + r.a; z++) for (let x = r.x; x < r.x + r.l; x++) {
    if (grade[z]?.[x] !== 'F') continue;
    const topo = 3.4 + alturaTelhado(r), cx = x + 0.5, cz = z + 0.5;
    caixa(0.6, topo - 3, 0.6, cx, (3 + topo) / 2, cz, '#8A7E6A', ceuLuz);
    caixa(0.76, 0.14, 0.76, cx, topo, cz, '#5A5560', ceuLuz);
    const tex = textura(arte.nuvem(3), false);
    for (let i = 0; i < 4; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
      s.material.color.setRGB(...vezes(ceuLuz, 0.75));
      cena.add(s); fumacas.push({ s, x: cx, y: topo + 0.1, z: cz, fase: i / 4 });
    }
  }

  // ---------- telheiros: uma água de telha sobre quatro mourões (forja e mural) ----------
  for (const r of retangulos(ala.info.telheiros)) {
    const alto = 2.65, baixo = 2.15, x1 = r.x + r.l, z1 = r.z + r.a;
    // o lado alto é o que encosta na muralha (a borda do mapa)
    const oeste = r.x < ala.largura / 2, ya = oeste ? alto : baixo, yb = oeste ? baixo : alto;
    const luz = luzEm(r.x + r.l / 2, r.z + r.a / 2);
    poli(...TELHA, [[r.x, ya, r.z], [r.x, ya, z1], [x1, yb, z1], [x1, yb, r.z]], [[r.z, 0], [z1, 0], [z1, r.l], [r.z, r.l]], luz);
    for (const [px, h] of [[r.x + 0.08, ya], [x1 - 0.08, yb]]) {
      for (const pz of [r.z + 0.08, z1 - 0.08]) caixa(0.14, h, 0.14, px, h / 2, pz, '#7A5232');
      caixa(0.12, 0.12, r.a, px, h - 0.07, r.z + r.a / 2, '#5A3A22', luz);
    }
  }

  // ---------- toldos listrados em cima das janelas da rua ----------
  janelas.forEach(([x, z, dx, dz]) => {
    const cor = CORES_TOLDO[(x * 3 + z) % 3], tx = -dz, tz = dx, luz = luzEm(x + 0.5 + dx, z + 0.5 + dz);
    const em = (u, y, sai) => [x + 0.5 + dx * (0.5 + sai) + tx * u, y, z + 0.5 + dz * (0.5 + sai) + tz * u];
    for (let i = 0; i < 6; i++) {
      const u0 = -0.45 + i * 0.15, u1 = u0 + 0.15, c = tingir(i % 2 ? '#E8B84A' : cor, luz);
      poli('liso', null, [em(u0, 1.82, 0.01), em(u1, 1.82, 0.01), em(u1, 1.6, 0.42), em(u0, 1.6, 0.42)], null, c);
      poli('liso', null, [em(u0, 1.6, 0.42), em(u1, 1.6, 0.42), em((u0 + u1) / 2, 1.5, 0.42)], null, c); // o babado
    }
  });

  // ---------- varais de bandeirinhas: "x1,z1>x2,z2", pendurados num fio que cede no meio ----------
  const linhas = [];
  for (const [, ax, az, bx, bz] of String(ala.info.varais || '').matchAll(/([\d.]+),([\d.]+)>([\d.]+),([\d.]+)/g)) {
    const dx = bx - ax, dz = bz - az, tam = Math.hypot(dx, dz), n = Math.round(tam / 0.55);
    const em = (k, desce = 0) => [+ax + dx * k, 2.85 - Math.sin(Math.PI * k) * Math.min(0.6, tam * 0.035) - desce, +az + dz * k];
    for (let i = 0; i < n; i++) {
      const k0 = i / n, k1 = (i + 1) / n, meio = (k0 + k1) / 2;
      linhas.push(...em(k0), ...em(k1));
      const [mx, , mz] = em(meio);
      poli('liso', null, [em(meio - 0.3 / n), em(meio + 0.3 / n), em(meio, 0.28)], null, tingir(CORES_BANDEIRA[i % CORES_BANDEIRA.length], luzEm(mx, mz)));
    }
  }
  if (linhas.length) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(linhas, 3));
    cena.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#2A1A10' })));
  }

  for (const l of lotes.values()) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(l.pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(l.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(l.cor, 3));
    cena.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: l.fazer ? textura(l.fazer()) : null, vertexColors: true, side: THREE.DoubleSide })));
  }

  return (t) => {
    for (const f of fumacas) {
      const u = (t * 0.22 + f.fase) % 1, tam = 0.35 + u * 0.7;
      f.s.position.set(f.x + u * 0.8, f.y + u * 1.6, f.z + u * 0.25);
      f.s.scale.set(tam, tam * 0.65, 1);
      f.s.material.opacity = 0.8 * (1 - u);
    }
  };
}
