// Os efeitos de magia: faíscas em quadradinhos (combinam com o visual pixelado), brilhos, anéis, raios e os projéteis do
// Mago com rastro e explosão. criarMagias(cena) serve para o mundo (mundo3d.js) e para a mão do herói (mao3d.js).
import * as THREE from '../vendor/three-0.187.0/three.module.min.js';

/** As cores de cada magia (o id da habilidade): [clara, forte]. */
export const CORES_MAGIA = {
  dardo: ['#E8D8FF', '#9A5CFF'], dardoVeneno: ['#E4FFC0', '#5FD03A'], bolaFogo: ['#FFE9A0', '#FF6A1A'],
  cura: ['#F4FFD0', '#58E07A'], curaGrupo: ['#FFF6C8', '#58E07A'], escudoArcano: ['#D8F4FF', '#3AA8E0'],
  lentidao: ['#E8FBFF', '#6FB0FF'], relampago: ['#FFFFFF', '#FFD84A'], luzCaminho: ['#FFFFF0', '#FFE08A'],
};

const MAX = 700;
// a faísca encostada na câmera não pode virar um quadradão (altura * 0.022 é o maior tamanho)
const VERTICE = `attribute float tam; attribute vec4 cor; varying vec4 vCor; uniform float altura;
void main() { vCor = cor; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
  gl_PointSize = clamp(tam * projectionMatrix[1][1] * altura * 0.5 / -mv.z, 1.0, max(2.0, altura * 0.022)); }`;
// cor sólida e não somada: somando, de dia tudo virava branco
const PIXEL = 'varying vec4 vCor; void main() { gl_FragColor = vCor; }';
const soma = { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false };

let texBrilho = null;
/** Um halo redondo em degraus (pixel art), para somar por cima da cena. */
const halo = () => {
  if (texBrilho) return texBrilho;
  const n = 32, dados = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const d = Math.hypot(x + 0.5 - n / 2, y + 0.5 - n / 2) / (n / 2), v = Math.round(Math.max(0, 1 - d) ** 1.6 * 6) / 6 * 255;
    dados.set([v, v, v, 255], (y * n + x) * 4);
  }
  texBrilho = new THREE.DataTexture(dados, n, n); texBrilho.needsUpdate = true;
  return texBrilho;
};

export function brilho(cor, tam) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo(), color: cor, opacity: 0.75, fog: false, ...soma }));
  s.scale.setScalar(tam);
  return s;
}

export function criarMagias(cena) {
  const pos = new Float32Array(MAX * 3), cores = new Float32Array(MAX * 4), tams = new Float32Array(MAX);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('cor', new THREE.BufferAttribute(cores, 4));
  g.setAttribute('tam', new THREE.BufferAttribute(tams, 1));
  const mat = new THREE.ShaderMaterial({ uniforms: { altura: { value: 270 } }, vertexShader: VERTICE, fragmentShader: PIXEL, transparent: true, depthWrite: false });
  const pontos = new THREE.Points(g, mat); pontos.frustumCulled = false; pontos.renderOrder = 5;
  const buf = new THREE.Vector2();
  pontos.onBeforeRender = (r) => { mat.uniforms.altura.value = r.getDrawingBufferSize(buf).y; };
  cena.add(pontos);

  const faiscas = Array.from({ length: MAX }, () => ({ t: 0, vida: 0 }));
  let proxima = 0;
  const cor = new THREE.Color();
  /** Uma faísca: lugar, velocidade, cor, tamanho, vida (s), peso (+ cai, - sobe) e freio. */
  const faisca = (x, y, z, vx, vy, vz, c, tam = 0.05, vida = 0.5, peso = 0, freio = 0) => {
    const f = faiscas[proxima]; proxima = (proxima + 1) % MAX; // cheio: a mais antiga dá lugar
    cor.set(c);
    Object.assign(f, { x, y, z, vx, vy, vz, r: cor.r, g: cor.g, b: cor.b, tam, vida, t: vida, peso, freio });
  };
  const az = () => Math.random() - 0.5;
  /** Estouro de faíscas para todos os lados. */
  const estouro = (x, y, z, cs, n = 24, vel = 2.2, tam = 0.07, vida = 0.45, peso = 2) => {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, e = Math.acos(Math.random() * 2 - 1), v = vel * (0.4 + Math.random() * 0.6);
      faisca(x, y, z, Math.sin(e) * Math.cos(a) * v, Math.cos(e) * v, Math.sin(e) * Math.sin(a) * v, cs[i % cs.length], tam, vida * (0.6 + Math.random() * 0.8), peso, 2.5);
    }
  };

  const vivos = []; // cada um: (dt) => true enquanto continua
  const durante = (dura, fn, fim) => { let t = 0; vivos.push((dt) => { t += dt; fn(Math.min(1, t / dura), dt); if (t < dura) return true; fim?.(); return false; }); };
  const clarao = (x, y, z, c, tam, dura = 0.25) => {
    const s = brilho(c, tam); s.position.set(x, y, z); cena.add(s);
    durante(dura, (k) => { s.scale.setScalar(tam * (0.5 + k)); s.material.opacity = 0.75 * (1 - k); }, () => { s.removeFromParent(); s.material.dispose(); });
  };
  /** Um anel de faíscas que se abre no chão. */
  const anel = (x, y, z, cs, raio, dura = 0.45) => {
    let antes = 0;
    durante(dura, (k) => {
      const r = raio * (1 - (1 - k) ** 2), n = Math.ceil(8 + r * 14);
      if (r - antes < raio * 0.06) return;
      antes = r;
      for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + r; faisca(x + Math.cos(a) * r, y + 0.05, z + Math.sin(a) * r, 0, 0.35, 0, cs[i % cs.length], 0.07, 0.28); }
    });
  };

  /** Faíscas subindo em espiral em volta de quem foi curado. */
  const curar = (x, y, z, cs = CORES_MAGIA.cura, raio = 0.9) => {
    anel(x, y, z, cs, raio * 1.4);
    clarao(x, y + 0.5, z, cs[1], 1.4, 0.4);
    durante(0.7, (k) => {
      for (let b = 0; b < 3; b++) {
        const a = k * 9 + b * Math.PI * 2 / 3;
        faisca(x + Math.cos(a) * raio, y + k * 1.1, z + Math.sin(a) * raio, 0, 0.5, 0, cs[b % 2], 0.08, 0.5);
      }
      faisca(x + az() * raio * 2, y + Math.random() * 0.4, z + az() * raio * 2, 0, 0.9, 0, cs[0], 0.05, 0.7);
    });
  };
  /** Faíscas girando em volta de um ponto que anda (o Escudo Arcano). */
  const orbitar = (onde, cs, vivo, raio = 0.85) => {
    let t = 0;
    vivos.push((dt) => {
      t += dt;
      const [x, y, z] = onde();
      for (let b = 0; b < 3; b++) {
        const a = t * 3.2 + b * Math.PI * 2 / 3;
        faisca(x + Math.cos(a) * raio, y + 0.45 + Math.sin(a * 1.7 + b) * 0.18, z + Math.sin(a) * raio, 0, 0, 0, cs[b % 2], 0.045, 0.22);
      }
      return vivo();
    });
  };
  /** O raio que pula de alvo em alvo: um zigue-zague que treme por um instante. O primeiro ponto é de onde sai. */
  const raio = (alvos, cs = CORES_MAGIA.relampago) => {
    for (const [x, y, z] of alvos.slice(1)) { clarao(x, y, z, cs[1], 1.1, 0.3); estouro(x, y, z, cs, 18, 2.4); }
    durante(0.28, () => {
      for (let i = 1; i < alvos.length; i++) {
        const a = alvos[i - 1], b = alvos[i], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 0.08);
        const quebras = Math.max(2, Math.ceil(n / 7)), desvio = Array.from({ length: quebras + 1 }, (_, q) => (q && q < quebras ? [az() * 0.35, az() * 0.35, az() * 0.35] : [0, 0, 0]));
        for (let j = 0; j <= n; j++) {
          const k = j / n, q = Math.min(quebras - 1, Math.floor(k * quebras)), m = k * quebras - q;
          const p = [0, 1, 2].map((e) => a[e] + (b[e] - a[e]) * k + desvio[q][e] * (1 - m) + desvio[q + 1][e] * m);
          faisca(...p, 0, 0, 0, cs[j % 4 ? 1 : 0], j % 4 ? 0.07 : 0.1, 0.09); // dura mais que um quadro lento, senão some
        }
      }
    });
  };
  /** Halo e faíscas que seguem um objeto enquanto ele estiver na cena (a Luz do Caminho). */
  const rastro = (obj, cs) => {
    const h = brilho(cs[1], 1.2); cena.add(h);
    let t = 0;
    vivos.push((dt) => {
      if (!obj.parent) { h.removeFromParent(); h.material.dispose(); return false; }
      t += dt; h.position.copy(obj.position); h.scale.setScalar(1.2 + Math.sin(t * 5) * 0.12);
      if (Math.random() < dt * 22) faisca(obj.position.x + az() * 0.3, obj.position.y + az() * 0.3, obj.position.z + az() * 0.3, 0, -0.25, 0, cs[0], 0.04, 0.8);
      return true;
    });
  };

  /**
   * O projétil de magia: núcleo girando, halo e rastro. Quem move é o combate (position.set), como nos outros projéteis;
   * quando ele tira da cena (acertou ou acabou o alcance), estoura sozinho aqui. userData.raio: tamanho da explosão.
   */
  const projetil = (tipo, x, y, z) => {
    const cs = CORES_MAGIA[tipo] || CORES_MAGIA.dardo, fogo = tipo === 'bolaFogo';
    const obj = new THREE.Group(); obj.position.set(x, y, z);
    const nucleo = new THREE.Mesh(new THREE.OctahedronGeometry(fogo ? 0.11 : 0.06, fogo ? 1 : 0), new THREE.MeshBasicMaterial({ color: cs[0] }));
    const casca = new THREE.Mesh(new THREE.OctahedronGeometry(fogo ? 0.17 : 0.1, 0), new THREE.MeshBasicMaterial({ color: cs[1], opacity: 0.7, ...soma }));
    const luz = brilho(cs[1], 0.1);
    obj.add(nucleo, casca, luz); cena.add(obj);
    let t = 0, andou = 0;
    const antes = obj.position.clone(), p = new THREE.Vector3();
    vivos.push((dt) => {
      if (!obj.parent) {
        const r = obj.userData.raio || 0, { x: ex, y: ey, z: ez } = antes;
        clarao(ex, ey, ez, cs[1], r ? r * 2.2 : 0.9, r ? 0.4 : 0.22);
        estouro(ex, ey, ez, cs, r ? 90 : 22, r ? r * 2.6 : 1.8, r ? 0.12 : 0.06, r ? 0.65 : 0.4, fogo ? -0.8 : 2);
        if (r) anel(ex, ey - 0.35, ez, cs, r, 0.35);
        for (const m of [nucleo, casca]) { m.geometry.dispose(); m.material.dispose(); }
        luz.material.dispose();
        return false;
      }
      t += dt;
      nucleo.rotation.set(t * 9, t * 13, 0); casca.rotation.set(-t * 7, 0, t * 11);
      andou += antes.distanceTo(obj.position); // o halo cresce ao se afastar: na saída ele taparia a vista
      luz.scale.setScalar((fogo ? 1 : 0.55) * Math.min(1, 0.2 + andou / 2.5) * (1 + Math.sin(t * 30) * 0.12));
      // o rastro enche o caminho andado desde o último quadro, para não ficar picotado
      const n = Math.max(1, Math.ceil(antes.distanceTo(obj.position) / 0.08));
      for (let i = 0; i < n; i++) {
        p.lerpVectors(antes, obj.position, (i + 1) / n);
        const a = t * 18 + i / n * 2, rr = 0.1;
        if (fogo) faisca(p.x + az() * 0.16, p.y + az() * 0.16, p.z + az() * 0.16, az() * 0.3, 0.4 + Math.random() * 0.4, az() * 0.3, cs[Math.random() < 0.35 ? 0 : 1], 0.09, 0.35);
        else for (const s of [1, -1]) faisca(p.x + Math.cos(a) * rr * s, p.y + Math.sin(a) * rr * s, p.z, az() * 0.1, az() * 0.1, az() * 0.1, cs[s > 0 ? 0 : 1], 0.04, 0.3);
      }
      antes.copy(obj.position);
      return true;
    });
    return obj;
  };

  const passo = (dt) => {
    for (let i = vivos.length - 1; i >= 0; i--) if (!vivos[i](dt)) vivos.splice(i, 1);
    for (let i = 0; i < MAX; i++) {
      const f = faiscas[i];
      if (f.t <= 0) { tams[i] = 0; cores.fill(0, i * 4, i * 4 + 4); continue; }
      f.t -= dt;
      const k = Math.max(0, 1 - f.freio * dt);
      f.vx *= k; f.vz *= k; f.vy = f.vy * k - f.peso * dt;
      f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt;
      const a = Math.min(1, Math.max(0, f.t / f.vida) * 1.6);
      pos[i * 3] = f.x; pos[i * 3 + 1] = f.y; pos[i * 3 + 2] = f.z;
      cores[i * 4] = f.r; cores[i * 4 + 1] = f.g; cores[i * 4 + 2] = f.b; cores[i * 4 + 3] = a;
      tams[i] = f.tam * (0.5 + a * 0.5);
    }
    g.attributes.position.needsUpdate = g.attributes.cor.needsUpdate = g.attributes.tam.needsUpdate = true;
  };

  return { passo, faisca, estouro, clarao, anel, curar, orbitar, raio, rastro, projetil };
}
