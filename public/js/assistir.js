// Gestão, "Assistir": a ala do herói em 3D, com a câmera atrás dele (3ª pessoa) ou nos olhos dele (1ª). Só lê o servidor (op 'assistir'): nada é enviado nem salvo.
import { api, errorText } from '../api.js';
import { montarAla, naHora } from './mundo3d.js';
import { criarJogo } from './combate.js';
import { criarMao } from './mao3d.js';
import * as sons from './sons.js';

const nada = () => {};

/** Começa a assistir. O primeiro erro (não está jogando) sobe para a Gestão mostrar. */
export async function assistir({ pedir, id, tabelas, renderer, cena, camera, olho, atras, telas }) {
  let estado = await pedir('assistir', { id });
  let jogo = null, mundo = null, alaN = null, fim = false, antes = performance.now(), primeira = false, mao = null;

  const montar = async () => {
    const ala = naHora(await api(`ala?n=${estado.ala}&herois=${estado.herois}`), tabelas.dia);
    if (fim) return;
    desmontar();
    mundo = montarAla(ala);
    cena.add(mundo.cena); if (mundo.ceu) cena.add(mundo.ceu);
    cena.fog = mundo.nevoa; cena.background = mundo.nevoa.color;
    // sem pet nem mercenário próprios: os dele chegam junto com ele, como os de um amigo
    const ficha = { ...estado.heroi.ficha, ala: estado.ala, pet: null, mercenarios: [], chaves: [...(estado.heroi.ficha.chaves || [])] };
    jogo = criarJogo({ mundo, ala, tabelas, heroi: { ...estado.heroi, ficha }, olho, estado, assistindo: id,
      efeitos: { toast: nada, numero: nada, ferido: nada, salvar: nada, sincronizar: nada, viajar: nada, balcao: nada, servidor: nada, som: sons.som } });
    jogo.receber(estado);
    sons.musica(ala.info.musica || null);
    alaN = estado.ala;
    texto.dataset.ala = ala.nome;
  };
  const desmontar = () => { if (mundo) { cena.remove(mundo.cena); if (mundo.ceu) cena.remove(mundo.ceu); } };

  const painel = document.createElement('div'), texto = document.createElement('span'), parar = document.createElement('button'), trocar = document.createElement('button');
  painel.style.cssText = 'position:fixed;top:8px;left:8px;z-index:20;display:flex;gap:12px;align-items:center;padding:8px 12px;background:#2A1A10E6;color:#FFF4DC;border-radius:8px';
  parar.type = 'button'; parar.textContent = 'Parar de assistir';
  trocar.type = 'button'; trocar.textContent = 'Câmera: 3ª pessoa';
  trocar.addEventListener('click', () => { primeira = !primeira; trocar.textContent = `Câmera: ${primeira ? '1ª' : '3ª'} pessoa`; });
  for (const b of [trocar, parar]) b.style.cssText = 'background:#FFE08A;color:#2A1A10;border:0;border-radius:6px;padding:6px 10px;font:inherit;cursor:pointer';
  texto.setAttribute('role', 'status');
  painel.append(texto, trocar, parar);

  const hud = document.querySelector('#hud'), arma = document.querySelector('#espada');
  parar.addEventListener('click', () => {
    fim = true; desmontar(); mao?.liberar(); painel.remove(); sons.musica(null);
    hud.style.display = arma.style.display = ''; telas.hidden = false;
  });
  await montar();
  arma.getContext('2d').clearRect(0, 0, arma.width, arma.height);
  hud.style.display = arma.style.display = 'none'; telas.hidden = true;
  document.body.append(painel);

  const consultar = async () => {
    if (fim) return;
    try {
      estado = await pedir('assistir', { id });
      if (fim) return;
      if (estado.ala !== alaN) await montar(); else jogo.receber(estado);
      const a = jogo.amigos.get(id);
      texto.textContent = `👁 ${estado.heroi.nome} · ${texto.dataset.ala}${a ? ` · nv ${a.nivel} · ${a.vida > 0 ? `vida ${a.vida}/${a.vidaMax}` : 'caiu!'}` : ''}`;
    } catch (e) { texto.textContent = errorText(e); }
    setTimeout(consultar, tabelas.consulta.comAmigos);
  };
  consultar();

  const quadro = (agora) => {
    if (fim) return;
    const dt = Math.min(0.05, Math.max(0, agora - antes) / 1000); antes = agora;
    jogo.assistir(dt);
    const h = jogo.heroi;
    camera.rotation.set(0, -h.angulo, 0, 'YXZ');
    const a = jogo.amigos.get(id);
    if (a) a.sprite.visible = !primeira; // nos olhos dele, o boneco taparia a vista
    if (primeira) camera.position.set(h.x, h.y + olho, h.z); else atras(h, mundo);
    mundo.ceu?.position.copy(camera.position);
    mundo.animar(agora / 1000, camera.position);
    sons.ouvir(h.x, h.z, h.angulo);
    renderer.render(cena, camera);
    if (primeira && a && a.vida > 0) {
      mao ||= criarMao(estado.heroi.classe, jogo.classe.arma);
      mao.passo(dt, h, mundo.luzEm(h.x, h.z));
      mao.desenhar(renderer, camera.aspect);
    }
    requestAnimationFrame(quadro);
  };
  requestAnimationFrame(quadro);
}
