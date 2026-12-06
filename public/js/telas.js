// Telas de entrada, todas deitadas: senha → campanha → heróis → criar herói → jogar (plano §11.1).
// O aparelho lembra a senha, o código da campanha e o token do herói. aoJogar é chamado dentro do clique,
// para o jogo poder pedir tela cheia e prender o mouse.
import { api, errorText } from '../api.js';

const guardar = {
  get senha() { return localStorage.getItem('lume.senha'); }, set senha(v) { localStorage.setItem('lume.senha', v); },
  get campanha() { return localStorage.getItem('lume.campanha'); }, set campanha(v) { localStorage.setItem('lume.campanha', v); },
  get token() { return localStorage.getItem('lume.token'); }, set token(v) { v ? localStorage.setItem('lume.token', v) : localStorage.removeItem('lume.token'); },
};

/** Elemento com atributos e filhos: h('button', { onclick }, 'Texto'). */
function h(tag, props = {}, ...filhos) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (v !== false && v != null) el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...filhos.flat().filter((x) => x != null && x !== false));
  return el;
}

export function abrirTelas(raiz, tabelas, aoJogar) {
  const classes = tabelas.classes;
  const nomeAtributo = { for: 'Força', vig: 'Vigor', int: 'Inteligência', agi: 'Agilidade' };
  const mostrar = (...filhos) => { raiz.replaceChildren(h('div', { class: 'cartao' }, ...filhos)); raiz.querySelector('input, button.principal')?.focus(); };
  const erro = h('p', { class: 'erro', role: 'alert' });
  const falhou = (e) => { erro.textContent = errorText(e); if (e.status === 403) guardar.senha = ''; if (e.status === 401) guardar.token = null; };
  const ocupado = async (botao, fn) => { botao.disabled = true; erro.textContent = ''; try { await fn(); } catch (e) { falhou(e); } finally { botao.disabled = false; } };

  function telaSenha() {
    const campo = h('input', { type: 'password', autocomplete: 'off', placeholder: 'Senha', 'aria-label': 'Senha' });
    const botao = h('button', { class: 'principal', type: 'submit' }, 'Entrar');
    mostrar(h('h1', {}, 'Castelo Lume'), h('p', {}, 'Qual é a senha?'),
      h('form', { onsubmit: (e) => { e.preventDefault(); ocupado(botao, async () => { await api('senha', { senha: campo.value }); guardar.senha = campo.value; telaCampanha(); }); } }, campo, botao), erro);
  }

  function telaCampanha() {
    const campo = h('input', { maxlength: 5, placeholder: 'CÓDIGO', 'aria-label': 'Código da campanha', value: guardar.campanha || '', autocapitalize: 'characters' });
    const entrar = h('button', { class: 'principal', type: 'submit' }, 'Entrar');
    const nova = h('button', { type: 'button', onclick: () => ocupado(nova, async () => telaHerois(await api('campanha', { senha: guardar.senha }))) }, 'Criar campanha nova');
    mostrar(h('h1', {}, 'Campanha'), h('p', {}, 'Para jogar junto, todos entram com o mesmo código.'),
      h('form', { onsubmit: (e) => { e.preventDefault(); ocupado(entrar, async () => telaHerois(await api('herois', { senha: guardar.senha, codigo: campo.value }))); } }, campo, entrar),
      h('p', { class: 'ou' }, 'ou'), nova, erro);
  }

  function telaHerois(c) {
    guardar.campanha = c.codigo;
    const lista = c.herois.map((x) => {
      const b = h('button', { class: 'heroi', onclick: () => ocupado(b, async () => { const r = await api('entrar', { senha: guardar.senha, codigo: c.codigo, id: x.id }); guardar.token = r.token; telaPronto(r.heroi); }) },
        h('b', {}, x.nome), ` ${classes[x.classe]?.nome || x.classe} · nível ${x.nivel}`);
      return b;
    });
    mostrar(h('h1', {}, `Campanha ${c.codigo}`), h('p', {}, lista.length ? 'Toque no seu herói.' : 'Ainda não tem heróis. Crie o primeiro!'),
      h('div', { class: 'lista' }, lista),
      c.herois.length < 4 && h('button', { class: lista.length ? '' : 'principal', onclick: () => telaCriar(c) }, '+ Criar herói'),
      h('button', { class: 'link', onclick: telaCampanha }, 'Outra campanha'), erro);
  }

  function telaCriar(c) {
    let classe = 'guerreiro';
    const pontos = { for: 0, vig: 0, int: 0, agi: 0 }, total = tabelas.heroi.pontosIniciais;
    const nome = h('input', { maxlength: 16, placeholder: 'Nome do herói', 'aria-label': 'Nome do herói' });
    const cartoes = h('div', { class: 'classes', role: 'radiogroup', 'aria-label': 'Classe' });
    const linhas = h('div', { class: 'atributos' });
    const resta = h('p', {});
    const criar = h('button', { class: 'principal', type: 'button' }, 'Criar herói');
    const desenhar = () => {
      cartoes.replaceChildren(...Object.entries(classes).map(([id, cl]) => h('button', {
        type: 'button', role: 'radio', 'aria-checked': String(id === classe), class: id === classe ? 'escolhida' : '', onclick: () => { classe = id; desenhar(); },
      }, h('b', {}, cl.nome), h('small', {}, cl.descricao))));
      const base = tabelas.heroi.atributoInicial, sobra = total - Object.values(pontos).reduce((a, b) => a + b, 0);
      linhas.replaceChildren(...Object.keys(pontos).map((k) => {
        const valor = base + pontos[k] + (classes[classe].principal === k ? tabelas.heroi.bonusClasse : 0);
        return h('div', { class: 'linha' }, h('span', {}, nomeAtributo[k]),
          h('button', { type: 'button', 'aria-label': `Tirar ponto de ${nomeAtributo[k]}`, disabled: pontos[k] <= 0, onclick: () => { pontos[k]--; desenhar(); } }, '−'),
          h('b', {}, String(valor)),
          h('button', { type: 'button', 'aria-label': `Pôr ponto em ${nomeAtributo[k]}`, disabled: sobra <= 0, onclick: () => { pontos[k]++; desenhar(); } }, '+'));
      }));
      resta.textContent = sobra ? `Distribua mais ${sobra} ponto${sobra > 1 ? 's' : ''}.` : 'Pontos distribuídos!';
      criar.disabled = sobra > 0;
    };
    criar.addEventListener('click', () => ocupado(criar, async () => {
      const r = await api('heroi', { senha: guardar.senha, codigo: c.codigo, nome: nome.value, classe, atributos: pontos });
      guardar.token = r.token; telaPronto(r.heroi);
    }));
    desenhar();
    mostrar(h('h1', {}, 'Criar herói'), h('div', { class: 'colunas' }, h('div', {}, nome, cartoes), h('div', {}, linhas, resta, criar, h('button', { class: 'link', onclick: () => telaHerois(c) }, 'Voltar'))), erro);
  }

  function telaPronto(heroi) {
    const jogar = h('button', { class: 'principal', onclick: () => aoJogar(heroi, guardar.token) }, 'Jogar');
    mostrar(h('h1', {}, heroi.nome), h('p', {}, `${classes[heroi.classe].nome} · nível ${heroi.ficha.nivel} · campanha ${heroi.campanha}`), jogar,
      h('button', { class: 'link', onclick: () => { guardar.token = null; telaCampanha(); } }, 'Trocar de herói'), erro);
  }

  (async () => {
    if (guardar.token) {
      try { return telaPronto((await api('eu', { token: guardar.token })).heroi); } catch (e) { if (e.status !== 401) { mostrar(h('p', {}, errorText(e))); return; } guardar.token = null; }
    }
    if (!guardar.senha) return telaSenha();
    if (guardar.campanha) { try { return telaHerois(await api('herois', { senha: guardar.senha, codigo: guardar.campanha })); } catch (e) { falhou(e); } }
    return guardar.senha ? telaCampanha() : telaSenha();
  })();

  return { token: () => guardar.token };
}
