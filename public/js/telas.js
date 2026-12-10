// Telas de entrada, todas deitadas: senha → meus heróis → onde jogar (campanha) → jogar.
// O herói é do jogador: o navegador guarda o token do jogador (lume.jogador), e o código de 6 letras leva os heróis a outro aparelho.
// Trocar de herói é só aqui, antes de jogar. Ao entrar numa campanha, o servidor leva o herói para ela (api/entrar).
// aoJogar(token, antes) é chamado dentro do clique, para o jogo poder pedir tela cheia e prender o mouse; antes() roda depois disso.
import { api, errorText } from '../api.js';

/** lume.jogador = { jogador: token, codigo } */
const conta = {
  ler() { try { return JSON.parse(localStorage.getItem('lume.jogador')); } catch { return null; } },
  gravar(j) { localStorage.setItem('lume.jogador', JSON.stringify(j)); },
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
  el.append(...filhos.flat(2).filter((x) => x != null && x !== false));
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

export function abrirTelas(raiz, tabelas, aoJogar, aoAssistir) {
  const classes = tabelas.classes;
  const nomeAtributo = { for: 'Força', vig: 'Vigor', int: 'Inteligência', agi: 'Agilidade' };
  let tela = 0; // muda a cada tela: o lobby para de se atualizar quando sai dele
  const mostrar = (...filhos) => { tela++; raiz.replaceChildren(h('div', { class: 'cartao' }, ...filhos)); raiz.querySelector('input, button.principal')?.focus(); };
  const erro = h('p', { class: 'erro', role: 'alert' });
  const falhou = (e) => { erro.textContent = errorText(e); if (e.status === 403 && /senha/i.test(e.message)) { senha.set(''); telaSenha(); } };
  const ocupado = async (botao, fn) => { botao.disabled = true; erro.textContent = ''; try { await fn(); } catch (e) { falhou(e); } finally { botao.disabled = false; } };
  const descreve = (x) => `${classes[x.classe]?.nome || x.classe} · nível ${x.nivel}`;
  const nomeCampanha = (c) => (c.chave ? `Chave ${c.chave}` : 'Campanha aberta');
  const ondeParou = (m) => (m.ala ? `parou na ala ${m.ala}` : 'parou na Vila');
  /** A campanha pela chave (fechada) ou pelo código (aberta): os heróis que jogam ou já jogaram nela. */
  const pedirHerois = (c) => api('herois', { senha: senha.get(), ...(c.chave ? { chave: c.chave } : { codigo: c.codigo }) });

  function telaSenha() {
    const campo = h('input', { type: 'password', autocomplete: 'off', placeholder: 'Senha', 'aria-label': 'Senha' });
    const botao = h('button', { class: 'principal', type: 'submit' }, 'Entrar');
    mostrar(h('h1', {}, 'Castelo Lume'), h('p', {}, 'Qual é a senha?'),
      h('form', { onsubmit: (e) => { e.preventDefault(); ocupado(botao, async () => { await api('senha', { senha: campo.value }); senha.set(campo.value); await comecar(); }); } }, campo, botao), erro);
  }

  /** O jogador deste navegador; o primeiro adota os heróis que o navegador guardava antes (lume.campanhas). */
  async function comecar() {
    if (!conta.ler()) {
      let antigas = [];
      try { antigas = JSON.parse(localStorage.getItem('lume.campanhas')) || []; } catch {}
      conta.gravar(await api('jogador', { senha: senha.get(), herois: antigas.flatMap((c) => c.herois.map((x) => x.token)) }));
      localStorage.removeItem('lume.campanhas');
    }
    telaHerois();
  }

  async function telaHerois() {
    const lista = h('div', { class: 'cartoes' });
    const eu = conta.ler();
    mostrar(h('div', { class: 'topo' },
      h('div', {}, h('h1', {}, 'Castelo Lume'), h('p', {}, 'Com qual herói você vai jogar?')),
      h('button', { class: 'codigo', onclick: telaCodigo }, h('small', {}, 'Seu código de jogador'), h('b', {}, eu.codigo))),
    lista, botaoInstalar(), erro);
    const minha = tela;
    try {
      const { herois } = await api('meus', { jogador: eu.jogador });
      if (tela !== minha) return;
      const onde = (x) => !x.mundos.length ? 'Ainda não jogou em nenhum mundo'
        : `Jogou em ${x.mundos.length} mundo${x.mundos.length > 1 ? 's' : ''} · ${x.mundos[0].atual ? 'agora' : 'último'}: ${nomeCampanha(x.mundos[0])}`;
      lista.replaceChildren(...herois.map((x) => h('button', { class: 'cartao-heroi', onclick: () => telaMundo(x) },
        h('b', {}, x.nome), h('span', {}, descreve(x)), h('small', {}, onde(x)))),
      h('button', { class: 'cartao-heroi novo', onclick: telaCriar }, '+ Criar herói'));
    } catch (e) {
      if (e.status === 401) { localStorage.removeItem('lume.jogador'); return comecar(); }
      falhou(e);
    }
  }

  /** Onde o herói vai jogar: onde já jogou, as abertas com gente jogando, por chave ou uma nova. */
  function telaMundo(x) {
    const agora = h('div', { class: 'lista' });
    const chave = h('input', { maxlength: 6, placeholder: 'CHAVE', 'aria-label': 'Chave da campanha', autocapitalize: 'characters' });
    const entrar = h('button', { type: 'submit' }, 'Entrar');
    const abrir = (c) => (e) => ocupado(e.currentTarget, async () => telaCampanha(await pedirHerois(c), x));
    const renomear = (e) => {
      const nome = prompt('Novo nome do herói (até 16 letras):', x.nome)?.trim();
      if (nome && nome !== x.nome) ocupado(e.currentTarget, async () => {
        x.nome = (await api('renomear', { senha: senha.get(), jogador: conta.ler().jogador, heroi: x.id, nome })).nome;
        telaMundo(x);
      });
    };
    mostrar(h('div', { class: 'topo' },
      h('div', {}, h('h1', {}, `Onde ${x.nome} vai jogar?`), h('p', {}, `${x.nome} · ${descreve(x)}`)),
      h('div', {}, h('button', { class: 'link', onclick: renomear }, 'Renomear'), h('button', { class: 'link', onclick: telaHerois }, 'Trocar de herói'))),
    h('div', { class: 'lobby' },
      h('section', {}, h('h2', {}, `Onde ${x.nome} já jogou`),
        x.mundos.length ? h('div', { class: 'lista' }, x.mundos.map((m) => h('div', { class: 'campanha' },
          h('b', {}, nomeCampanha(m)), h('span', {}, `${m.atual ? 'Está aqui' : 'Esteve aqui'}, ${ondeParou(m)}`),
          h('button', { class: 'principal jogar', onclick: abrir(m) }, 'Voltar a jogar'))))
          : h('p', {}, 'Ainda em nenhum. Entre numa campanha ou comece uma nova.')),
      h('section', {}, h('h2', {}, 'Jogando agora'), agora),
      h('section', {}, h('h2', {}, 'Entrar por chave'),
        h('form', { onsubmit: (e) => { e.preventDefault(); ocupado(entrar, async () => telaCampanha(await api('herois', { senha: senha.get(), chave: chave.value }), x)); } }, chave, entrar),
        h('button', { class: 'principal', onclick: () => telaNova(x) }, 'Nova campanha'),
        h('small', {}, `Num mundo novo, ${x.nome} começa na Vila, com tudo que já tem.`))), erro);
    const minha = tela;

    // jogando agora: as abertas com alguém no jogo; atualiza sozinho enquanto a tela está aberta
    const atualizar = async () => {
      if (tela !== minha) return;
      try {
        const { campanhas } = await api('lobby', { senha: senha.get() });
        if (tela !== minha) return;
        agora.replaceChildren(...(campanhas.length ? campanhas.map((c) => h('div', { class: 'campanha' },
          h('span', {}, c.herois.map((y) => `${y.nome} (${descreve(y)})`).join(', '), ` · ala ${c.herois[0].ala}`),
          h('button', { onclick: abrir(c) }, `Entrar com ${x.nome}`))) : [h('p', {}, 'Ninguém jogando numa campanha aberta agora.')]));
      } catch (e) { falhou(e); }
      setTimeout(atualizar, 5000);
    };
    atualizar();
  }

  /** O código deste jogador, e entrar com o de outro aparelho (os heróis daqui se juntam aos de lá). */
  function telaCodigo() {
    const eu = conta.ler();
    const campo = h('input', { maxlength: 6, placeholder: 'CÓDIGO', 'aria-label': 'Código do outro aparelho', autocapitalize: 'characters' });
    const entrar = h('button', { class: 'principal', type: 'submit' }, 'Entrar');
    // 6 números abrem a gestão (plano §11.4), sozinhos; quem confere é o servidor, e nada na tela fala disso
    const seisNumeros = () => /^\d{6}$/.test(campo.value);
    const gestao = () => ocupado(entrar, async () => {
      const codigo = campo.value, minha = tela;
      const pedir = (op, dados = {}) => api('gestao', { senha: senha.get(), codigo, op, ...dados });
      const [{ abrirGestao }, dados] = await Promise.all([import('./gestao.js'), pedir('lista')]);
      if (tela !== minha) return;
      tela++;
      abrirGestao(raiz, tabelas, pedir, dados, { h, sair: telaHerois, jogar: aoJogar, assistir: (id) => aoAssistir(pedir, id), jogador: eu.jogador });
    });
    campo.addEventListener('input', () => { if (seisNumeros() && !entrar.disabled) gestao(); });
    mostrar(h('h1', {}, 'Seus heróis em outro aparelho'), h('div', { class: 'colunas' },
      h('section', { class: 'campanha' }, h('h2', {}, 'Este é o seu código'), h('b', { class: 'grande' }, eu.codigo),
        h('p', {}, 'Digite no outro celular ou no PC para jogar com os mesmos heróis. Não mostre para quem não é da família.')),
      h('section', { class: 'campanha' }, h('h2', {}, 'Já joga em outro aparelho?'), h('p', {}, 'Digite o código que aparece lá:'),
        h('form', { onsubmit: (e) => { e.preventDefault(); if (seisNumeros()) return gestao(); ocupado(entrar, async () => {
          conta.gravar(await api('juntar', { senha: senha.get(), jogador: eu.jogador, codigo: campo.value })); telaHerois();
        }); } }, campo, entrar),
        h('small', {}, 'Se este aparelho já tiver heróis, eles se juntam aos de lá.'))),
    h('button', { class: 'link', onclick: telaHerois }, 'Voltar aos meus heróis'), erro);
  }

  function telaNova(x) {
    const criar = (aberta) => (e) => ocupado(e.currentTarget, async () => telaCampanha(await api('campanha', { senha: senha.get(), aberta }), x));
    mostrar(h('h1', {}, 'Nova campanha'), h('p', {}, 'Qualquer um pode entrar?'),
      h('div', { class: 'escolha' },
        h('button', { class: 'principal', onclick: criar(true) }, 'Sim, aberta', h('small', {}, 'Aparece em "Jogando agora" para todos')),
        h('button', { class: 'principal', onclick: criar(false) }, 'Não, com chave', h('small', {}, 'Só entra quem souber a chave'))),
      h('button', { class: 'link', onclick: () => telaMundo(x) }, 'Voltar'), erro);
  }

  /** A campanha escolhida: quem joga ou já jogou nela, e jogar com o herói (o servidor o leva para cá, se vier de outra). */
  function telaCampanha(c, x) {
    const lista = c.herois.map((y) => h('div', { class: y.id === x.id ? 'heroi eu' : 'heroi outro' },
      h('span', {}, h('b', {}, y.nome), ` ${descreve(y)}`), y.id === x.id && h('small', {}, 'você')));
    const aqui = x.mundos.find((m) => m.codigo === c.codigo);
    const lotada = !aqui && c.herois.length >= 8;
    const jogar = h('button', { class: 'principal', disabled: lotada, onclick: () => {
      erro.textContent = '';
      aoJogar(x.token, aqui?.atual ? null : () => api('entrar', { senha: senha.get(), jogador: conta.ler().jogador, heroi: x.id, ...(c.chave ? { chave: c.chave } : { codigo: c.codigo }) }));
    } }, `Jogar com ${x.nome}`);
    mostrar(h('h1', {}, nomeCampanha(c)),
      h('p', {}, c.chave ? 'Passe a chave para quem for jogar junto.' : 'Aparece em "Jogando agora" enquanto alguém joga.'),
      h('div', { class: 'lista' }, lista.length ? lista : h('p', {}, `Ninguém jogou aqui ainda. ${x.nome} é o primeiro!`)),
      lotada ? h('p', {}, 'Esta campanha já tem 8 heróis.') : jogar,
      h('button', { class: 'link', onclick: () => telaMundo(x) }, 'Escolher outro mundo'), erro);
  }

  function telaCriar() {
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
      const r = await api('heroi', { senha: senha.get(), jogador: conta.ler().jogador, nome: nome.value, classe, atributos: pontos });
      telaMundo({ id: r.heroi.id, nome: r.heroi.nome, classe: r.heroi.classe, nivel: 1, token: r.token, mundos: [] });
    }));
    desenhar();
    mostrar(h('h1', {}, 'Criar herói'), h('div', { class: 'colunas' }, h('div', {}, nome, cartoes), h('div', {}, linhas, resta, criar, h('button', { class: 'link', onclick: telaHerois }, 'Voltar'))), erro);
  }

  (async () => {
    // até o marco 6 o aparelho guardava um herói só (lume.token): entra na lista que o jogador novo adota
    const antigo = localStorage.getItem('lume.token');
    if (antigo) {
      let l = [];
      try { l = JSON.parse(localStorage.getItem('lume.campanhas')) || []; } catch {}
      localStorage.setItem('lume.campanhas', JSON.stringify([...l, { herois: [{ token: antigo }] }]));
      localStorage.removeItem('lume.token'); localStorage.removeItem('lume.campanha');
    }
    if (!senha.get()) return telaSenha();
    try { await comecar(); } catch (e) { telaSenha(); falhou(e); }
  })();
}
