// Telas de entrada, todas deitadas (docs/plano-acesso-e-sons.md): senha → lobby → campanha → criar herói → jogar.
// O lobby tem quatro partes: suas campanhas, jogando agora (as abertas), entrar por chave e nova campanha.
// O navegador guarda as campanhas e os tokens dos seus heróis: só joga com um herói quem tem o token dele.
// aoJogar(token) é chamado dentro do clique, para o jogo poder pedir tela cheia e prender o mouse.
import { api, errorText } from '../api.js';

/** lume.campanhas = [{ codigo, chave, herois: [{ id, nome, classe, token }] }] */
const salvas = {
  ler() { try { return JSON.parse(localStorage.getItem('lume.campanhas')) || []; } catch { return []; } },
  gravar(l) { localStorage.setItem('lume.campanhas', JSON.stringify(l)); },
  /** Guarda a campanha (e o herói novo, se vier). */
  lembrar(c, heroi = null) {
    const l = this.ler();
    let s = l.find((x) => x.codigo === c.codigo);
    if (!s) l.push(s = { codigo: c.codigo, chave: c.chave || null, herois: [] });
    if (heroi && !s.herois.some((x) => x.id === heroi.id)) s.herois.push(heroi);
    this.gravar(l);
  },
  esquecer(codigo) { this.gravar(this.ler().filter((x) => x.codigo !== codigo)); },
  daCampanha(codigo) { return this.ler().find((x) => x.codigo === codigo); },
};
const senha = { get: () => localStorage.getItem('lume.senha'), set: (v) => localStorage.setItem('lume.senha', v) };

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

// ---------- instalar como app: no Android o navegador avisa (beforeinstallprompt) e o botão abre a instalação;
// no iPhone não tem aviso, então o botão explica o caminho pelo Safari. Instalado (tela cheia), o botão some.
let pedidoInstalar = null;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); pedidoInstalar = e; });
navigator.serviceWorker?.register('sw.js').catch(() => {});
const instalado = () => matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches || navigator.standalone;
function botaoInstalar() {
  if (instalado()) return null;
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
  const dica = h('p', { class: 'dica', hidden: true });
  const b = h('button', { class: 'link', onclick: async () => {
    if (pedidoInstalar) { try { await pedidoInstalar.prompt(); await pedidoInstalar.userChoice; pedidoInstalar = null; return; } catch { /* sem a janela do navegador: explica o caminho */ } }
    dica.hidden = false;
    dica.textContent = ios ? 'No Safari: toque em Compartilhar (o quadrado com a seta) e depois em "Adicionar à Tela de Início".'
      : 'Abra esta página no Chrome (não dentro do WhatsApp). No menu ⋮, toque em "Instalar app" ou "Adicionar à tela inicial". Se não aparecer, recarregue a página e tente de novo.';
  } }, 'Instalar o jogo no celular');
  return h('div', { class: 'instalar' }, b, dica);
}

export function abrirTelas(raiz, tabelas, aoJogar) {
  const classes = tabelas.classes;
  const nomeAtributo = { for: 'Força', vig: 'Vigor', int: 'Inteligência', agi: 'Agilidade' };
  let tela = 0; // muda a cada tela: o lobby para de se atualizar quando sai dele
  const mostrar = (...filhos) => { tela++; raiz.replaceChildren(h('div', { class: 'cartao' }, ...filhos)); raiz.querySelector('input, button.principal')?.focus(); };
  const erro = h('p', { class: 'erro', role: 'alert' });
  const falhou = (e) => { erro.textContent = errorText(e); if (e.status === 403) { senha.set(''); telaSenha(); } };
  const ocupado = async (botao, fn) => { botao.disabled = true; erro.textContent = ''; try { await fn(); } catch (e) { falhou(e); } finally { botao.disabled = false; } };
  /** A campanha pela chave (fechada) ou pelo código (aberta). */
  const pedirHerois = (c) => api('herois', { senha: senha.get(), ...(c.chave ? { chave: c.chave } : { codigo: c.codigo }) });
  const descreve = (x) => `${classes[x.classe]?.nome || x.classe} · nível ${x.nivel}`;
  const jogarCom = (token) => h('button', { class: 'principal jogar', onclick: () => aoJogar(token) }, 'Jogar');

  function telaSenha() {
    const campo = h('input', { type: 'password', autocomplete: 'off', placeholder: 'Senha', 'aria-label': 'Senha' });
    const botao = h('button', { class: 'principal', type: 'submit' }, 'Entrar');
    mostrar(h('h1', {}, 'Castelo Lume'), h('p', {}, 'Qual é a senha?'),
      h('form', { onsubmit: (e) => { e.preventDefault(); ocupado(botao, async () => { await api('senha', { senha: campo.value }); senha.set(campo.value); telaLobby(); }); } }, campo, botao), erro);
  }

  function telaLobby() {
    const suas = h('div', { class: 'lista' }), agora = h('div', { class: 'lista' });
    const chave = h('input', { maxlength: 6, placeholder: 'CHAVE', 'aria-label': 'Chave da campanha', autocapitalize: 'characters' });
    const entrar = h('button', { type: 'submit' }, 'Entrar');
    const nova = h('button', { class: 'principal', onclick: telaNova }, 'Nova campanha');
    mostrar(h('h1', {}, 'Castelo Lume'), h('div', { class: 'lobby' },
      h('section', {}, h('h2', {}, 'Suas campanhas'), suas),
      h('section', {}, h('h2', {}, 'Jogando agora'), agora),
      h('section', {}, h('h2', {}, 'Entrar por chave'),
        h('form', { onsubmit: (e) => { e.preventDefault(); ocupado(entrar, async () => telaCampanha(await api('herois', { senha: senha.get(), chave: chave.value }))); } }, chave, entrar),
        nova)), botaoInstalar(), erro);
    const minha = tela;

    // suas campanhas: confere no servidor (nível dos heróis, campanha apagada depois de 90 dias)
    const lista = salvas.ler();
    if (!lista.length) suas.append(h('p', {}, 'Nenhuma ainda. Entre numa campanha ou comece uma nova.'));
    for (const s of lista) {
      const linha = h('div', { class: 'campanha' }, h('b', {}, s.chave ? `Chave ${s.chave}` : 'Campanha aberta'));
      suas.append(linha);
      pedirHerois(s).then((c) => {
        for (const x of c.herois) {
          const meu = s.herois.find((m) => m.id === x.id);
          if (meu) linha.append(h('div', { class: 'heroi' }, h('span', {}, h('b', {}, x.nome), ` ${descreve(x)}`), jogarCom(meu.token)));
        }
        linha.append(h('button', { class: 'link', onclick: () => telaCampanha(c) }, c.herois.length < 8 ? 'Abrir (criar herói)' : 'Abrir'));
      }).catch((e) => {
        if (e.status === 404) { salvas.esquecer(s.codigo); linha.append(h('p', {}, 'Esta campanha não existe mais.')); }
        else linha.append(h('p', {}, errorText(e)));
      });
    }

    // jogando agora: as abertas com alguém no jogo; atualiza sozinho enquanto o lobby está na tela
    const atualizar = async () => {
      if (tela !== minha) return;
      try {
        const { campanhas } = await api('lobby', { senha: senha.get() });
        if (tela !== minha) return;
        agora.replaceChildren(...(campanhas.length ? campanhas.map((c) => h('div', { class: 'campanha' },
          h('span', {}, c.herois.map((x) => `${x.nome} (${descreve(x)})`).join(', '), ` · ala ${c.herois[0].ala}`),
          h('button', { onclick: (e) => ocupado(e.currentTarget, async () => telaCampanha(await api('herois', { senha: senha.get(), codigo: c.codigo }))) },
            salvas.daCampanha(c.codigo) ? 'Abrir (sua)' : 'Entrar'))) : [h('p', {}, 'Ninguém jogando numa campanha aberta agora.')]));
      } catch (e) { falhou(e); }
      setTimeout(atualizar, 5000);
    };
    atualizar();
  }

  function telaNova() {
    const criar = (aberta) => (e) => ocupado(e.currentTarget, async () => telaCampanha(await api('campanha', { senha: senha.get(), aberta })));
    mostrar(h('h1', {}, 'Nova campanha'), h('p', {}, 'Qualquer um pode entrar?'),
      h('div', { class: 'escolha' },
        h('button', { class: 'principal', onclick: criar(true) }, 'Sim, aberta', h('small', {}, 'Aparece em "Jogando agora" para todos')),
        h('button', { class: 'principal', onclick: criar(false) }, 'Não, com chave', h('small', {}, 'Só entra quem souber a chave'))),
      h('button', { class: 'link', onclick: telaLobby }, 'Voltar'), erro);
  }

  function telaCampanha(c) {
    salvas.lembrar(c);
    const meus = salvas.daCampanha(c.codigo).herois;
    const lista = c.herois.map((x) => {
      const meu = meus.find((m) => m.id === x.id);
      return h('div', { class: meu ? 'heroi' : 'heroi outro' }, h('span', {}, h('b', {}, x.nome), ` ${descreve(x)}`), meu ? jogarCom(meu.token) : h('small', {}, 'de outro jogador'));
    });
    mostrar(h('h1', {}, c.chave ? `Chave ${c.chave}` : 'Campanha aberta'),
      h('p', {}, c.chave ? 'Passe a chave para quem for jogar junto.' : 'Aparece em "Jogando agora" enquanto alguém joga.'),
      h('div', { class: 'lista' }, lista.length ? lista : h('p', {}, 'Ainda não tem heróis. Crie o primeiro!')),
      c.herois.length < 8 && h('button', { class: meus.length ? '' : 'principal', onclick: () => telaCriar(c) }, '+ Criar herói'),
      h('button', { class: 'link', onclick: telaLobby }, 'Voltar ao lobby'), erro);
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
      const r = await api('heroi', { senha: senha.get(), ...(c.chave ? { chave: c.chave } : { codigo: c.codigo }), nome: nome.value, classe, atributos: pontos });
      salvas.lembrar(c, { id: r.heroi.id, nome: r.heroi.nome, classe: r.heroi.classe, token: r.token });
      telaCampanha(await pedirHerois(c));
    }));
    desenhar();
    mostrar(h('h1', {}, 'Criar herói'), h('div', { class: 'colunas' }, h('div', {}, nome, cartoes), h('div', {}, linhas, resta, criar, h('button', { class: 'link', onclick: () => telaCampanha(c) }, 'Voltar'))), erro);
  }

  (async () => {
    // até o marco 6 o aparelho guardava um herói só (lume.token): passa para a lista nova
    const antigo = localStorage.getItem('lume.token');
    if (antigo) {
      try { const { heroi: x } = await api('eu', { token: antigo }); salvas.lembrar({ codigo: x.campanha, chave: x.chave }, { id: x.id, nome: x.nome, classe: x.classe, token: antigo }); } catch {}
      localStorage.removeItem('lume.token'); localStorage.removeItem('lume.campanha');
    }
    if (!senha.get()) return telaSenha();
    telaLobby();
  })();
}
