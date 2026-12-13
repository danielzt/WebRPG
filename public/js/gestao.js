// A tela de gestão (plano §11.4; servidor em src/Gestao.php). Quem abre é telas.js, pelo código escondido.
// Pets, relíquias, missões, Guardiões e itens saem das tabelas: conteúdo novo aparece aqui sozinho.
// Campo novo na ficha ou no estado do jogo não aparece sozinho (AGENTS.md, "Gestão").
import { errorText } from '../api.js';
import { ESPACOS, nomeItem, podeUsar, novoId, raridade } from './itens.js';

const ATRIBUTOS = { for: 'Força', vig: 'Vigor', int: 'Inteligência', agi: 'Agilidade' };
const NOME_ESPACO = { arma: 'Arma', armadura: 'Armadura', botas: 'Botas', calca: 'Calça', luvas: 'Luvas', anel: 'Anel' };
const ACOES = { monstros: 'Renascer monstros', baus: 'Encher os baús', portas: 'Fechar portas', santuarios: 'Apagar santuários', arena: 'Encerrar a arena', zerar: 'Zerar o jogo inteiro' };

/**
 * pedir(op, dados) fala com o servidor; dados é a lista que ele devolveu. h é o criador de elementos de telas.js.
 * sair() volta aos heróis; jogar(token) entra no jogo; jogador é o token deste aparelho (recebe as cópias).
 */
export function abrirGestao(raiz, T, pedir, dados, { h, sair, jogar, assistir, jogador }) {
  const erro = h('p', { class: 'erro', role: 'alert' });
  const mostrar = (...filhos) => raiz.replaceChildren(h('div', { class: 'gestao' }, ...filhos, erro));
  const fazer = async (botao, fn) => { botao.disabled = true; erro.textContent = ''; try { await fn(); } catch (e) { erro.textContent = errorText(e); } finally { botao.disabled = false; } };

  const botao = (texto, onclick, props = {}) => h('button', { type: 'button', onclick, ...props }, texto);
  const caixa = (titulo, ...filhos) => h('div', { class: 'caixa' }, titulo && h('h2', {}, titulo), ...filhos);
  const junto = (...filhos) => h('div', { class: 'junto' }, ...filhos);
  const topo = (titulo, sub, ...botoes) => h('div', { class: 'barra-topo' }, h('div', {}, h('h1', {}, titulo), sub && h('small', {}, sub)), junto(...botoes));
  const abas = (nomes, atual, ir) => h('div', { class: 'abas' }, Object.entries(nomes).map(([id, nome]) => botao(nome, () => ir(id), { class: id === atual ? 'ativa' : '' })));
  const tabela = (cabecalho, linhas) => h('div', { class: 'rola' }, h('table', {},
    cabecalho && h('tr', {}, cabecalho.map((c) => h('th', {}, c))), linhas));
  const celulas = (...c) => h('tr', {}, c.map((x) => h('td', {}, x)));
  const escolha = (opcoes, valor, onchange, rotulo) => h('select', { onchange: (e) => onchange?.(e.target.value), 'aria-label': rotulo },
    opcoes.map(([v, texto]) => h('option', { value: v, selected: String(v) === String(valor ?? '') }, texto)));
  const marca = (texto, marcado, onchange) => h('label', {}, h('input', { type: 'checkbox', checked: marcado, onchange: (e) => onchange(e.target.checked) }), ` ${texto}`);
  const numero = (valor, min, max, onchange, rotulo) => h('input', { type: 'number', value: valor, min, max, 'aria-label': rotulo, onchange: (e) => {
    const v = Math.min(max, Math.max(min, Math.round(+e.target.value || 0)));
    e.target.value = v; onchange(v);
  } });
  const campo = (rotulo, el) => [h('span', {}, rotulo), el];

  const classe = (x) => T.classes[x.classe]?.nome || x.classe;
  const nomeJogo = (c) => (c ? c.chave || `${c.codigo} (aberta)` : 'nenhum');
  const jogoDe = (id) => dados.jogos.find((c) => c.id === id);
  const quando = (s) => new Date(s * 1000).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  const online = (texto) => h('span', { class: 'online' }, texto);
  const nomeAla = (n) => (n === 0 ? 'Vila' : n === 1000 ? T.arena.nome : T.moradas.alas[n]?.nome || `Ala ${n}`);

  const botaoAssistir = (id) => botao('👁 Assistir', (e) => fazer(e.currentTarget, () => assistir(id)), { class: 'ok' });

  // ---------- listas ----------
  const cabecalho = (aba) => [topo('Gestão', null, botao('Sair da gestão', sair)),
    abas({ herois: `Heróis (${dados.herois.length})`, jogos: `Jogos (${dados.jogos.length})` }, aba, (a) => (a === 'herois' ? lista() : jogos()))];

  function lista() {
    const linhas = dados.herois.map((x) => {
      const tr = celulas(h('b', {}, x.nome), classe(x), x.ficha.nivel, x.jogo ? x.ouro : '—', nomeJogo(jogoDe(x.jogo)), x.jogador || 'sem dono',
        x.jogando ? online('● agora') : quando(x.acesso), junto(x.jogando && botaoAssistir(x.id), botao('Editar', (e) => fazer(e.currentTarget, async () => { dados = await pedir('lista'); editar(x.id); }))));
      tr.dataset.busca = `${x.nome} ${x.jogador} ${nomeJogo(jogoDe(x.jogo))}`.toLowerCase();
      tr.dataset.classe = x.classe;
      return tr;
    });
    const busca = h('input', { placeholder: 'Buscar nome ou código', 'aria-label': 'Buscar', oninput: () => filtrar() });
    const porClasse = escolha([['', 'Todas as classes'], ...Object.entries(T.classes).map(([id, c]) => [id, c.nome])], '', () => filtrar(), 'Classe');
    const filtrar = () => { for (const tr of linhas) tr.hidden = !tr.dataset.busca.includes(busca.value.trim().toLowerCase()) || (porClasse.value && tr.dataset.classe !== porClasse.value); };
    mostrar(...cabecalho('herois'), caixa(null, junto(busca, porClasse),
      tabela(['Herói', 'Classe', 'Nível', 'Ouro', 'Jogo atual', 'Jogador', 'Último acesso', ''], linhas)));
  }

  function jogos() {
    mostrar(...cabecalho('jogos'), caixa(null, tabela(['Jogo', 'Tipo', 'Heróis', 'Guardiões vencidos', 'Último acesso', ''], dados.jogos.map((c) => celulas(
      h('b', {}, c.chave || c.codigo), c.chave ? 'com chave' : 'aberta', dados.herois.filter((x) => x.jogo === c.id).map((x) => x.nome).join(', ') || '—', c.guardioes.length,
      c.jogando ? online(`● ${c.jogando} jogando`) : quando(c.acesso), botao('Gerenciar', (e) => fazer(e.currentTarget, async () => { dados = await pedir('lista'); gerenciar(c.id); })))))));
  }

  // ---------- um herói: mexe numa cópia e só grava no Salvar ----------
  function editar(id) {
    const original = dados.herois.find((x) => x.id === id);
    if (!original) return lista();
    const x = structuredClone(original), f = x.ficha, c = jogoDe(x.jogo);
    for (const k of ['pets', 'reliquias', 'mochila', 'chaves', 'fragmentos']) f[k] ||= [];
    for (const k of ['missoes', 'petVitorias']) if (!f[k] || Array.isArray(f[k])) f[k] = {}; // o PHP devolve [] quando vazio
    let aba = 'atributos';
    const TH = T.heroi, principal = T.classes[x.classe].principal;
    const mudarNivel = (n) => {
      f.pontos = Math.min(100, Math.max(0, f.pontos + (n - f.nivel) * TH.pontosPorNivel));
      f.nivel = n; desenhar();
    };
    const alternar = (listaDe, valor, sim) => { f[listaDe] = f[listaDe].filter((v) => v !== valor); if (sim) f[listaDe].push(valor); };
    const nivelValido = (v) => Math.min(TH.nivelMaximo, Math.max(1, v));
    const novo = { tipo: `arma:${x.classe}`, r: 'comum', n: f.nivel, m: 0, e: '' };

    const nomeDe = (i) => h('span', { style: `color:${raridade(T, i).cor}` }, `${nomeItem(T, i)} (${raridade(T, i).nome})`);

    const paineis = {
      atributos: () => h('div', { class: 'duas' },
        caixa('Herói', h('div', { class: 'campos' },
          campo('Nome', h('input', { value: x.nome, maxlength: 16, 'aria-label': 'Nome', oninput: (e) => { x.nome = e.target.value; } })),
          campo(`Nível (1 a ${TH.nivelMaximo})`, junto(botao('−', () => mudarNivel(nivelValido(f.nivel - 1)), { 'aria-label': 'Tirar um nível' }),
            numero(f.nivel, 1, TH.nivelMaximo, mudarNivel, 'Nível'), botao('+', () => mudarNivel(nivelValido(f.nivel + 1)), { 'aria-label': 'Dar um nível' }))),
          campo('XP', numero(f.xp, 0, 10_000_000, (v) => { f.xp = v; }, 'XP')),
          campo('Ouro', c ? numero(x.ouro, 0, 10_000_000, (v) => { x.ouro = v; }, 'Ouro') : h('small', {}, 'sem jogo, sem ouro')),
          campo('Poções', numero(f.pocoes, 0, 99, (v) => { f.pocoes = v; }, 'Poções')))),
        caixa('Atributos', h('div', { class: 'campos' },
          Object.entries(ATRIBUTOS).map(([k, nome]) => campo(nome, numero(f.atributos[k], 1, 99, (v) => { f.atributos[k] = v; }, nome))),
          campo('Pontos para usar', numero(f.pontos, 0, 100, (v) => { f.pontos = v; }, 'Pontos para usar'))),
        junto(botao('Redistribuir pontos', () => {
          for (const k of Object.keys(ATRIBUTOS)) {
            const base = TH.atributoInicial + (k === principal ? TH.bonusClasse : 0);
            f.pontos += f.atributos[k] - base; f.atributos[k] = base;
          }
          f.pontos = Math.min(100, Math.max(0, f.pontos)); desenhar();
        }, { class: 'fraco' }),
        botao('Encher vida e mana', (e) => { f.vida = f.mana = null; e.currentTarget.textContent = 'Cheias ao salvar ✓'; }, { class: 'fraco' }),
        botao('Nível máximo', () => mudarNivel(TH.nivelMaximo), { class: 'fraco' })))),

      itens: () => {
        const tipos = [...Object.entries(T.itens.armas).map(([b, nome]) => [`arma:${b}`, nome]),
          ...Object.entries(T.itens.armaduras).map(([b, a]) => [`armadura:${b}`, a.nome]),
          ...Object.entries(T.itens.pecas).flatMap(([t, p]) => Object.entries(p.tipos).map(([b, d]) => [`${t}:${b}`, d.nome]))];
        const criar = () => {
          const [t, b] = novo.tipo.split(':');
          return { id: novoId(), t, b, r: novo.r, n: novo.n, m: novo.m, ...(t === 'arma' && novo.e ? { e: novo.e } : {}) };
        };
        const equipar = (i) => {
          const item = f.mochila[i];
          f.mochila.splice(i, 1, ...(f[item.t] ? [f[item.t]] : []));
          f[item.t] = item; desenhar();
        };
        const kit = () => {
          const tipoDe = (t) => (t === 'arma' ? x.classe : Object.keys(t === 'armadura' ? T.itens.armaduras : T.itens.pecas[t].tipos)
            .find((b) => (t === 'armadura' ? T.itens.armaduras[b] : T.itens.pecas[t].tipos[b]).pede === principal));
          for (const t of ESPACOS) {
            const b = tipoDe(t) || Object.keys(t === 'armadura' ? T.itens.armaduras : T.itens.pecas[t].tipos)[0];
            if (f[t]) f.mochila.push(f[t]);
            f[t] = { id: novoId(), t, b, r: 'dourado', n: f.nivel, m: T.itens.melhorarMax };
          }
          desenhar();
        };
        const aviso = (i) => { const p = podeUsar(T, i, x.classe, f.atributos); return !p.ok && h('small', {}, ` · ${p.motivo}`); };
        return h('div', {},
          caixa('Equipado', tabela(null, ESPACOS.map((e) => celulas(NOME_ESPACO[e], f[e] ? h('span', {}, nomeDe(f[e]), aviso(f[e])) : h('small', {}, 'vazio'),
            f[e] ? botao('Remover', () => { f[e] = null; desenhar(); }, { class: 'perigo' }) : '')))),
          caixa('Dar item', junto(
            escolha(tipos, novo.tipo, (v) => { novo.tipo = v; }, 'Item'),
            escolha(Object.entries(T.itens.raridades).map(([id, r]) => [id, r.nome]), novo.r, (v) => { novo.r = v; }, 'Raridade'),
            h('label', {}, 'nv ', numero(novo.n, 1, TH.nivelMaximo, (v) => { novo.n = v; }, 'Nível do item')),
            h('label', {}, '+ ', escolha([...Array(T.itens.melhorarMax + 1).keys()].map((v) => [v, v]), novo.m, (v) => { novo.m = +v; }, 'Melhorias')),
            escolha([['', 'sem encanto'], ...Object.entries(T.itens.encantos).map(([id, e]) => [id, e.nome])], novo.e, (v) => { novo.e = v; }, 'Encanto (só em arma)'),
            botao('Dar', () => { f.mochila.unshift(criar()); desenhar(); }, { class: 'ok' }),
            botao('Kit Lendário do nível do herói', kit, { class: 'fraco' }))),
          caixa(`Mochila (${f.mochila.length})`, tabela(null, f.mochila.map((i, n) => celulas(h('span', {}, nomeDe(i), aviso(i)), junto(
            botao('Equipar', () => equipar(n), { class: 'fraco', disabled: i.t === 'arma' && i.b !== x.classe }),
            botao('Remover', () => { f.mochila.splice(n, 1); desenhar(); }, { class: 'perigo' }))))),
          f.mochila.length ? botao('Esvaziar mochila', () => { f.mochila = []; desenhar(); }, { class: 'perigo' }) : h('small', {}, 'vazia')));
      },

      extras: () => {
        const colecao = (titulo, tabelaDe, minha, atual, rotulo, nenhum) => caixa(titulo,
          h('div', { class: 'marcas' }, Object.entries(tabelaDe).map(([id, d]) => marca(d.nome, f[minha].includes(id), (sim) => {
            alternar(minha, id, sim); if (!sim && f[atual] === id) f[atual] = null; desenhar();
          }))),
          junto(h('span', {}, rotulo), escolha([['', nenhum], ...f[minha].map((id) => [id, tabelaDe[id]?.nome || id])], f[atual], (v) => { f[atual] = v || null; }, rotulo),
            botao('Dar tudo', () => { f[minha] = Object.keys(tabelaDe); desenhar(); }, { class: 'fraco' })));
        return h('div', {},
          colecao('Pets', T.pets, 'pets', 'pet', 'Acompanhando:', 'nenhum'),
          colecao('Relíquias', T.reliquias, 'reliquias', 'reliquia', 'Equipada:', 'nenhuma'),
          caixa('Missões dos moradores', h('div', { class: 'campos' }, Object.entries(T.missoes).map(([id, m]) => campo(m.nome,
            escolha([...m.etapas.map((_, i) => [i, `na etapa ${i + 1}`]), [m.etapas.length, 'concluída']], f.missoes[id] || 0, (v) => { f.missoes[id] = +v; }, m.nome))))));
      },

      local: () => {
        if (!c) return caixa('Onde está', h('small', {}, 'Ainda não entrou em nenhum jogo.'));
        const irPara = (n) => { if (n !== f.ala) { f.ala = n; f.pos = f.santuario = null; } desenhar(); };
        const alas = [...new Set([...T.alasProntas, f.ala])].sort((a, b) => a - b);
        const fragmentos = [...new Set(Object.values(T.guardioes).map((g) => g.fragmento).filter(Boolean))];
        return h('div', {},
          caixa('Onde está (no jogo atual)', junto(h('span', {}, 'Ala'), escolha(alas.map((n) => [n, `${n} · ${nomeAla(n)}`]), f.ala, (v) => irPara(+v), 'Ala'),
            botao('Mandar para a Vila', () => irPara(0))), h('small', {}, 'Ao trocar de ala, o herói aparece na entrada.')),
          caixa('Chaves e fragmentos', h('div', { class: 'marcas' },
            [...new Set([...dados.chaves, ...f.chaves])].map((k) => marca(`Chave ${k}`, f.chaves.includes(k), (sim) => alternar('chaves', k, sim))),
            fragmentos.map((n) => marca(`Fragmento ${n}`, f.fragmentos.includes(n), (sim) => alternar('fragmentos', n, sim))))));
      },
    };

    function desenhar() {
      const rolagem = raiz.scrollTop;
      mostrar(
        topo(original.nome, [`${classe(x)} · jogador ${x.jogador || 'sem dono'} · jogo ${nomeJogo(c)}`, x.jogando && online(' · ● jogando agora')],
          botao('← Heróis', lista),
          x.jogando && botaoAssistir(id),
          botao('▶ Jogar com este herói', (e) => fazer(e.currentTarget, async () => jogar((await pedir('jogar', { id })).token)), { class: 'ok', disabled: !c }),
          botao('Duplicar', (e) => fazer(e.currentTarget, async () => { dados = await pedir('duplicar', { id, jogador }); lista(); })),
          botao('Apagar', (e) => confirm(`Apagar ${original.nome} para sempre?`) && fazer(e.currentTarget, async () => { dados = await pedir('apagarHeroi', { id }); lista(); }), { class: 'perigo' })),
        abas({ atributos: 'Nível e atributos', itens: 'Itens', extras: 'Pets, relíquias e missões', local: 'Onde está' }, aba, (a) => { aba = a; desenhar(); }),
        paineis[aba](),
        h('div', { class: 'rodape-salvar' },
          h('small', {}, (x.jogando ?'Este herói está jogando: ao salvar, o aparelho é desconectado e precisa recarregar.' : 'Nada muda até salvar.')),
          botao('Descartar', lista, { class: 'fraco' }),
          botao('Salvar', (e) => fazer(e.currentTarget, async () => {
            dados = await pedir('heroi', { id, nome: x.nome, ficha: f, ouro: x.ouro });
            editar(id);
            raiz.querySelector('.rodape-salvar small').textContent = 'Salvo ✓';
          }), { class: 'ok' })));
      raiz.scrollTop = rolagem;
    }
    desenhar();
  }

  // ---------- um jogo ----------
  function gerenciar(id) {
    const c = jogoDe(id);
    if (!c) return jogos();
    const vencidos = new Set(c.guardioes);
    const mudar = (botaoDe, op, d) => fazer(botaoDe, async () => { dados = await pedir(op, { id, ...d }); gerenciar(id); });
    mostrar(
      topo(`Jogo ${c.chave || c.codigo}`, [`${c.chave ? 'com chave' : 'aberta'} · criado em ${quando(c.criada)}`, c.jogando ? online(` · ● ${c.jogando} jogando`) : null],
        botao('← Jogos', jogos),
        botao('Apagar jogo', (e) => confirm('Apagar este jogo? Os heróis ficam, mas sem o mundo e sem o ouro dele.') && fazer(e.currentTarget, async () => { dados = await pedir('apagarJogo', { id }); jogos(); }), { class: 'perigo' })),
      caixa('Heróis deste jogo', junto(dados.herois.filter((x) => x.jogo === id).map((x) => botao(`${x.nome} · ${classe(x)} ${x.ficha.nivel}`, () => editar(x.id))))),
      caixa('Guardiões vencidos (do grupo)',
        h('div', { class: 'marcas' }, Object.entries(T.guardioes).map(([g, d]) => marca(d.nome, vencidos.has(g), (sim) => { vencidos[sim ? 'add' : 'delete'](g); }))),
        botao('Salvar Guardiões', (e) => mudar(e.currentTarget, 'jogo', { guardioes: [...vencidos].filter((g) => T.guardioes[g]) }), { class: 'ok' })),
      c.arena && caixa('Arena dos Desafios', h('p', {}, `${c.arena.dono} abriu (${T.arena.dificuldades[c.arena.dificuldade]?.nome}): onda ${c.arena.onda} de ${c.arena.total}, ${c.arena.estado === 'vencida' ? 'vencida' : `faltam ${c.arena.restam} monstros`}.`)),
      caixa('Mundo', junto(Object.entries(ACOES).map(([acao, nome]) => botao(nome, (e) => confirm(`${nome}? Quem está jogando é desconectado.`) && mudar(e.currentTarget, 'mundo', { acao }),
        { class: acao === 'zerar' ? 'perigo' : '' }))), h('small', {}, 'Quem está jogando precisa recarregar. Zerar mantém nível, itens e ouro dos heróis.')));
  }

  lista();
}
