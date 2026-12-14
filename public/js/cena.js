// Cenas de história dentro do jogo: tocam na primeira vez que o Guardião cai (combate.js, vencerGuardiao).
// Cada roteiro monta os atores com os desenhos que já existem, então segue o "Desenho" do menu (2D, 3D ou detalhado).

const liso = (k) => { const v = Math.min(1, Math.max(0, k)); return v * v * (3 - 2 * v); };
const mix = (a, b, k) => a + (b - a) * liso(k);

/** Um roteiro por Guardião: dur em segundos (máximo 60), falas [começo, quem, texto] e montar(), que devolve o passo(t). */
export const ROTEIROS = {
  'rei-gosmas': {
    dur: 19,
    falas: [
      [0.6, 'Rei das Gosmas', 'Ai… a coroa está girando. Ou sou eu?'],
      [4.2, 'Rei das Gosmas', 'Tá bom, tá bom! Pode ficar com o jardim!'],
      [7.6, '', 'Ele deixou cair a Chave de Bronze.'],
      [11, '', 'O Pátio clareia, e a porta norte agora se abre.'],
      [15, 'Pergaminho', '"Malvar disse que era só um ajuste na Pedra… e a luz foi embora."'],
    ],
    montar({ x, z, chao, camera, ator, objeto, som, clarear }) {
      const rei = ator('rei-gosmas', x, z), gosma = ator('gosma', x, z), chave = objeto('chave', x, z, [1.15, 0.72, 0.4]); // bronze
      let passou = 0; // sons já tocados
      const sons = [[4.2, 'dividir'], [7.4, 'chave'], [11, 'santuario']];
      const olhar = (px, py, pz, ax, ay, az) => { camera.position.set(px, chao + py, pz); camera.lookAt(ax, chao + ay, az); };
      return (t) => {
        while (passou < sons.length && t >= sons[passou][0]) som(sons[passou++][1]);
        // o rei: tonto, balançando, e encolhe até sumir
        const encolhe = liso((t - 4.2) / 2);
        rei.pose(x, z, { escala: 1.2 * (1 - encolhe), inclina: Math.sin(t * 7) * 0.16 * (1 - encolhe), ve: t < 6.2 });
        // sobra uma gosminha, que foge aos pulinhos
        const foge = liso((t - 7.6) / 3.2);
        gosma.pose(x + foge * 3, z + foge * 0.6, { escala: liso((t - 5.4) / 1), alto: Math.abs(Math.sin(t * 9)) * 0.25 * (t > 7.6), ve: t > 5.4 && t < 10.8 });
        chave.pose(x, z, { escala: 1, alto: mix(0, 0.45, (t - 7.2) / 1.2) + Math.sin(t * 3) * 0.04, gira: t * 2, ve: t > 7.2 });
        if (t >= 11) clarear();

        // a mira fica um pouco abaixo do assunto: a barra de baixo é mais alta que a de cima
        if (t < 7) { // o rei inteiro, rodando e chegando devagar
          const a = mix(-0.4, 0.35, t / 7), d = mix(4, 3.2, t / 7);
          olhar(x + Math.sin(a) * d, mix(1.5, 1.2, t / 7), z + Math.cos(a) * d, x, 0.47, z);
        } else if (t < 11) olhar(x + 0.6, 0.9, z + 2.4, mix(x, x + 1.2, (t - 7.4) / 3), 0.2, z);
        else if (t < 15) olhar(x, mix(1, 2.2, (t - 11) / 4), mix(z + 3.8, z + 3, (t - 11) / 4), x, 0.5, z - 4); // sobe olhando a porta norte
        else olhar(x - 0.5, mix(1.1, 0.8, (t - 15) / 4), mix(z + 2, z + 1.4, (t - 15) / 4), x, 0.35, z);
      };
    },
  },
};

/**
 * Prepara a cena. info: { x, z, corpo (o desenhador de monstros do combate), esconder (corpos que somem durante a cena) }.
 * Devolve null se o Guardião não tem roteiro. O app chama passo(dt) a cada quadro até devolver false, e depois fim().
 */
export function criarCena(nome, { mundo, camera, info, som, pular }) {
  const r = ROTEIROS[nome];
  if (!r) return null;
  const criados = [], escondidos = [];
  const peca = (s) => {
    const base = s.scale.clone(), chao = s.position.y - base.y / 2; // o pé do desenho
    criados.push(s);
    s.visible = false;
    return {
      pose(x, z, { escala = 1, alto = 0, inclina = 0, gira, ve = true } = {}) {
        s.visible = ve && escala > 0.01;
        s.scale.copy(base).multiplyScalar(Math.max(0.01, escala));
        s.position.set(x, chao + base.y * escala / 2 + alto, z);
        if (s.isSprite) s.material.rotation = inclina;
        else { s.rotation.z = inclina; s.rotation.y = gira ?? Math.atan2(camera.position.x - x, camera.position.z - z); }
        s.mexer?.(t * 6, t);
      },
    };
  };
  let t = 0, tocar = null, falaAtual = null, el = null;
  const montar = () => {
    for (const s of info.esconder) if (s.visible) { s.visible = false; escondidos.push(s); }
    el = document.createElement('div');
    el.id = 'cena';
    el.innerHTML = '<div class="luz"></div><p aria-live="polite"><b></b><span></span></p><button type="button">Pular</button>';
    el.querySelector('button').addEventListener('click', pular);
    document.body.append(el);
    document.body.classList.add('em-cena');
    tocar = r.montar({
      x: info.x, z: info.z, chao: mundo.alturaEm(info.x, info.z), camera, som,
      ator: (desenho, x, z) => peca(info.corpo(desenho, x, z)),
      objeto: (desenho, x, z, tom) => {
        const s = mundo.criarObjeto(desenho, x, z);
        if (tom) s.material.color.setRGB(...tom);
        return peca(s);
      },
      clarear: () => el.classList.add('claro'),
    });
  };
  return {
    passo(dt) {
      if (!tocar) montar();
      t += dt;
      tocar(t);
      const fala = r.falas.findLast((f) => f[0] <= t);
      if (fala && fala !== falaAtual) {
        falaAtual = fala;
        el.querySelector('b').textContent = fala[1];
        el.querySelector('span').textContent = fala[2];
      }
      return t < r.dur;
    },
    fim() {
      for (const s of criados) s.removeFromParent();
      for (const s of escondidos) s.visible = true;
      el?.remove();
      document.body.classList.remove('em-cena');
    },
  };
}
