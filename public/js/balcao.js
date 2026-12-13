// A janela de conversa com os moradores da Vila e com o santuário (marco 7): loja, ferreiro, curandeira, mural,
// viagem e a mochila (pela ficha). As contas ficam em combate.js (jogo.vila) e itens.js; aqui só a tela.
import * as I from './itens.js';
import { abrirLivro } from './livros.js';
import { ARENA } from './arena.js';

const QUEM = {
  mercenario: 'Seu mercenário', capitao: 'Capitão Brás, dos mercenários', final2: 'Fim do Ato 2! Malvar foi vencido de novo', noturna: 'Zélia, a mercadora da noite', mercador: 'Mercador Teobaldo', ferreira: 'Ferreira Ruta', tratadora: 'Tratadora Lia, dos bichinhos', curandeira: 'Curandeira Ilma', mural: 'Mural de Pedidos',
  dora: 'Velha Dora', pipo: 'Menino Pipo', cozinheiro: 'Vô Bento, o cozinheiro', bibliotecario: 'Mestre Anselmo, o bibliotecário', carcereiro: 'Bruno, o carcereiro', princesa: 'A princesa', rei: 'O rei', placar: 'Placar da Taverna', final: 'Fim! O Castelo Lume está livre', santuario: 'Santuário', mochila: 'Mochila',
  pescador: 'Seu Tião, o pescador', organizador: 'Mestre Gaspar, organizador dos jogos',
};

/** O que aparece em cima de cada morador: [nome, função]. O mural e o placar são coisas: só o nome. */
export const NPCS = {
  mercador: ['Teobaldo', 'Mercador'], noturna: ['Zélia', 'Mercadora da noite'], ferreira: ['Ruta', 'Ferreira'], tratadora: ['Lia', 'Tratadora de bichinhos'],
  curandeira: ['Ilma', 'Curandeira'], capitao: ['Brás', 'Capitão dos mercenários'], dora: ['Dora', 'Contadora de histórias'], pipo: ['Pipo', 'Menino da Vila'],
  cozinheiro: ['Vô Bento', 'Cozinheiro'], bibliotecario: ['Mestre Anselmo', 'Bibliotecário'], carcereiro: ['Bruno', 'Carcereiro'],
  organizador: ['Mestre Gaspar', 'Organizador dos jogos'],
  princesa: ['A princesa', 'Realeza'], rei: ['O rei', 'Realeza'], mural: ['Mural de Pedidos'], placar: ['Placar da Taverna'],
  'livro-monstros': ['Livro dos Monstros', 'Usar para ler'], 'livro-pets': ['Livro dos Pets', 'Usar para ler'],
};

/** Tempo da campanha, da criação até vencer Malvar: dias, horas e minutos. */
export function tempo(s) {
  const d = Math.floor(s / 86400), hs = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60);
  return [d && `${d} dia${d > 1 ? 's' : ''}`, hs && `${hs} h`, `${m} min`].filter(Boolean).join(' ');
}

const NOME_ESPACO = { arma: 'Arma', armadura: 'Armadura', botas: 'Botas', calca: 'Calça', luvas: 'Luvas', anel: 'Anel' };

function h(tag, props = {}, ...filhos) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (k === 'style') el.style.cssText = v;
    else if (v !== false && v != null) el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...filhos.flat().filter((x) => x != null && x !== false));
  return el;
}

/**
 * Abre a janela. quem: id do morador, 'santuario' ou 'mochila'. aoViajar(destino) troca de ala.
 * Devolve false se não há o que abrir (moradores que só falam: a fala vira aviso).
 */
export function abrirBalcao(raiz, jogo, T, quem, fala, { aoViajar, toast, placar }) {
  const v = jogo.vila, f = jogo.ficha;
  raiz.classList.remove('livro');
  if (quem.startsWith('livro-')) { // os livros da casa têm a tela deles (livros.js)
    abrirLivro(raiz, quem, T, v.livro(), () => { raiz.hidden = true; raiz.replaceChildren(); });
    document.exitPointerLock?.();
    return true;
  }
  let para = null; // o amigo escolhido para receber, na mochila
  if (!v.missaoDe(quem) && !['mercenario', 'capitao', 'noturna', 'mercador', 'ferreira', 'tratadora', 'curandeira', 'cozinheiro', 'bibliotecario', 'carcereiro', 'mural', 'santuario', 'mochila', 'placar', 'final', 'final2', 'movel', 'pescador'].includes(quem) && !(quem === 'organizador' && v.arena.liberada())) { if (fala) toast(`${QUEM[quem] || quem}: "${fala}"`, 4); return false; }
  if (quem === 'organizador') fala = 'Bem-vindo aos Jogos! Escolha o desafio e suba ao palco.'; // a fala da ala é a de quem ainda não venceu o Rei
  const msg = h('p', { class: 'msg', role: 'status' });
  const corpo = h('div', { class: 'itens' });
  const fazer = (fn) => async () => { msg.textContent = '…'; msg.textContent = (await fn()) || ''; desenhar(); }; // comprar móvel espera o servidor
  const nomeCor = (item) => h('b', { style: `color:${I.raridade(T, item).cor}` }, I.nomeItem(T, item));
  const descreve = (item) => {
    const b = I.bonus(T, item), p = I.podeUsar(T, item, jogo.classeId, f.atributos);
    const txt = I.textoBonus(b);
    return h('span', {}, nomeCor(item), ` ${I.raridade(T, item).nome} · ${txt}`, p.ok ? '' : h('small', { class: 'falta' }, ` ${p.motivo}`));
  };
  const linha = (...filhos) => h('div', { class: 'item' }, ...filhos);
  const botao = (texto, fn, desligado = false) => h('button', { type: 'button', onclick: fazer(fn), disabled: desligado }, texto);

  // Arena dos Desafios: a escolha (dificuldade, monstros e chefes já vencidos; começa com todos marcados)
  const opcoes = quem === 'organizador' ? v.arena.opcoes() : null;
  const escolha = opcoes && { dificuldade: 'facil', monstros: new Set(opcoes.monstros), chefes: new Set(opcoes.chefes) };
  const marcas = (lista, marcados, nome) => h('div', { class: 'item', style: 'flex-wrap:wrap;justify-content:flex-start' },
    ...lista.map((k) => h('button', { type: 'button', 'aria-pressed': String(marcados.has(k)), style: marcados.has(k) ? '' : 'opacity:.45',
      onclick: () => { if (!marcados.delete(k)) marcados.add(k); msg.textContent = ''; desenhar(); } }, `${marcados.has(k) ? '✔ ' : ''}${nome(k)}`)));

  function desenhar() {
    const l = [];
    if (quem === 'organizador') {
      const agora = v.arena.andamento();
      if (agora && agora.estado !== 'vencida') { // vencida: já dá para escolher outro
        l.push(linha(h('span', {}, h('b', {}, `${agora.dono} está na arena`), ` · onda ${agora.onda || 1} de ${agora.total}`),
          h('button', { type: 'button', onclick: () => { fechar(); aoViajar({ ala: ARENA, x: null, z: null }); } }, 'Entrar')));
      } else {
        l.push(h('h3', {}, 'Dificuldade'));
        for (const [k, d] of Object.entries(T.arena.dificuldades)) {
          l.push(linha(h('span', {}, h('b', {}, d.nome), ` · ${d.ondas} ondas · ${d.nivel ? `monstros ${Math.abs(d.nivel)} níveis ${d.nivel > 0 ? 'acima' : 'abaixo'}` : 'monstros do seu nível'}`),
            h('button', { type: 'button', 'aria-pressed': String(escolha.dificuldade === k), onclick: () => { escolha.dificuldade = k; desenhar(); } }, escolha.dificuldade === k ? '✔' : 'Escolher')));
        }
        l.push(h('h3', {}, 'Monstros das ondas'), marcas(opcoes.monstros, escolha.monstros, (k) => T.monstros[k].nome));
        l.push(h('h3', {}, 'Chefes (um ou mais em toda onda)'), marcas(opcoes.chefes, escolha.chefes, (k) => T.guardioes[k].nome));
        l.push(h('p', { class: 'nota' }, 'Só quem você já venceu aparece. Os amigos da Vila podem entrar depois que você começar.'));
        l.push(h('button', { type: 'button', disabled: !escolha.monstros.size || !escolha.chefes.size, onclick: async () => {
          msg.textContent = '…';
          const erro = await v.arena.comecar({ dificuldade: escolha.dificuldade, monstros: [...escolha.monstros], chefes: [...escolha.chefes] });
          if (erro) { msg.textContent = erro; return; }
          fechar(); aoViajar({ ala: ARENA, x: null, z: null });
        } }, 'Lutar!'));
      }
    }
    if (quem === 'mercador') {
      l.push(h('h3', {}, 'Comprar'));
      l.push(linha(h('span', {}, h('b', {}, 'Poção'), ' · cura 40% da vida'), botao(`${T.vila.pocao} ouro`, () => v.comprarPocao())));
      for (const item of v.estoque()) l.push(linha(descreve(item), botao(`${I.preco(T, item)} ouro`, () => v.comprar(item))));
      l.push(h('h3', {}, 'Vender'));
      if (!f.mochila.length) l.push(h('p', {}, 'A mochila está vazia.'));
      for (const item of f.mochila) l.push(linha(descreve(item), botao(`Vender ${I.precoVenda(T, item)}`, () => v.vender(item.id))));
    }
    if (quem === 'ferreira') {
      l.push(h('p', {}, 'Cada melhoria deixa o item 20% mais forte, até +3.'));
      for (const t of I.ESPACOS) {
        const item = f[t];
        if (!item) { l.push(linha(h('span', {}, `${NOME_ESPACO[t]}: nada equipado.`))); continue; }
        const c = I.custoMelhorar(T, item);
        l.push(linha(descreve(item), botao(c === null ? 'No máximo' : `Melhorar ${c} ouro`, () => v.melhorar(t), c === null)));
      }
      l.push(h('h3', {}, 'Encantar a arma'));
      l.push(h('p', {}, 'Um encanto por vez: um novo toma o lugar do antigo.'));
      for (const [e, d] of Object.entries(T.itens.encantos)) {
        const p = I.podeEncantar(T, f.arma, e, jogo.vila.guardioes());
        l.push(linha(h('span', {}, h('b', { style: `color:${d.cor}` }, d.nome), ` · ${d.texto}`, p.ok ? '' : h('small', { class: 'falta' }, ` ${p.motivo}`)),
          botao(f.arma ? `${I.custoEncanto(T, f.arma, e)} ouro` : 'Sem arma', () => v.encantar(e), !p.ok)));
      }
    }
    if (quem === 'tratadora') {
      l.push(h('p', {}, 'Os bichinhos não se machucam: os monstros nem olham para eles. Só um vai com você por vez. Os de nível baixo são só enfeite; os que ajudam pedem um herói mais forte.'));
      for (const p of v.pets()) {
        const ativo = v.petAtivo() === p.id;
        const idade = p.tem ? (p.adulto ? ' · Adulto!' : ` · ${p.vitorias}/${T.petAdulto.vitorias} vitórias para crescer`) : '';
        l.push(linha(h('span', {}, h('b', {}, p.nome), ` · ${p.texto}`, p.falta ? h('small', { class: 'falta' }, ` ${p.falta}`) : '', idade ? h('small', {}, idade) : ''),
          p.tem ? botao(ativo ? 'Deixar no quintal' : 'Levar', () => v.escolherPet(ativo ? null : p.id)) : botao(`${p.preco} ouro`, () => v.comprarPet(p.id), !!p.falta)));
      }
    }
    if (quem === 'mercenario') { // conversar com o mercenário (USAR perto dele): os status e dispensar
      const ms = v.mercenarios();
      if (!ms.length) l.push(h('p', {}, 'Ele já foi embora.'));
      for (const m of ms) {
        l.push(h('h3', {}, `${m.nome} · ${T.classes[m.classe].nome} nível ${m.nivel}`));
        l.push(h('p', {}, `Vida ${m.vida}/${m.vidaMax} · dano ${m.dano.toFixed(1)} por golpe · ${m.alcance < 3 ? 'luta de perto' : `ataca de longe (${m.alcance} casas)`}${m.cura ? ` · cura você quando sua vida cai (até a cada ${m.cura.cada} s)` : ''}`));
        l.push(h('p', {}, `${m.alcance < 3 ? 'Ele vai primeiro no monstro que está batendo em você.' : 'Ele ataca de longe e recua quando um monstro chega perto.'} Quase sem vida, volta para perto de você. Cura-se no santuário e na Vila; se cair, vai embora.`));
        l.push(linha(h('span', {}, 'Não precisa mais dele?'), botao('Dispensar', () => v.dispensar(m.id))));
      }
    }
    if (quem === 'capitao') { // marco 22: mercenários
      const ms = v.mercenarios(), max = T.mercenarios.max;
      l.push(h('h3', {}, `Seus mercenários (${ms.length} de ${max})`));
      if (!ms.length) l.push(h('p', {}, 'Ninguém ainda. Eles seguem você e lutam junto. Se caírem, vão embora de vez; o santuário e a Vila curam.'));
      for (const m of ms) l.push(linha(h('span', {}, h('b', {}, m.nome), ` · ${T.classes[m.classe].nome} nv ${m.nivel} · vida ${m.vida}/${m.vidaMax}`), botao('Dispensar', () => v.dispensar(m.id))));
      l.push(h('h3', {}, 'Para contratar'));
      for (const c of v.candidatos()) l.push(linha(h('span', {}, h('b', {}, c.nome), ` · ${T.classes[c.classe].nome} nv ${c.nivel}`), botao(`${c.preco} ouro`, () => v.contratar(c), ms.length >= max)));
    }
    if (quem === 'noturna') { // marco 21: só à noite, na praça
      l.push(h('p', {}, 'Coisas raras, de lugares estranhos. Amanhã já são outras.'));
      for (const item of v.noturna()) l.push(linha(descreve(item), botao(`${v.precoNoturna(item)} ouro`, () => v.comprar(item, v.precoNoturna(item)))));
    }
    if (quem === 'movel') { // marco 31: um canto da casa do grupo. Quem compra paga; o móvel fica para o grupo todo
      const m = v.movel();
      if (m) {
        l.push(h('p', {}, 'Quem compra paga do próprio ouro; o móvel fica na casa para o grupo todo. Trocar por outro não devolve o ouro.'));
        for (const [op, d] of Object.entries(m.opcoes)) l.push(linha(h('span', {}, h('b', {}, d.nome)), botao(m.atual === op ? 'Na casa' : `${d.preco} ouro`, () => v.comprarMovel(op), m.atual === op)));
        if (m.slot === 'cama' && m.atual) l.push(linha(h('span', {}, 'Uma soneca enche a vida e a mana (e cura os mercenários).'), botao('Dormir', () => v.dormir())));
      }
    }
    if (quem === 'pescador') { // marco 30: os peixes do lago e os recordes do grupo
      l.push(h('p', {}, 'De frente para a água, Usar lança a linha. Quando a boia afundar ("!"), aperte Atacar. Depois segure Atacar para puxar e solte quando o peixe brigar, senão a linha arrebenta.'));
      for (const p of v.peixes()) l.push(linha(h('span', {}, h('b', {}, p.nome), p.noite ? h('small', {}, ' · só à noite') : '',
        ` · recorde do grupo: ${p.recorde ? `${p.recorde.tamanho} cm (${p.recorde.nome})` : '—'}`, p.meu ? h('small', {}, ` · o seu maior: ${p.meu} cm`) : '')));
    }
    const ms = v.missaoDe(quem); // marco 21: a missão do morador
    if (ms) {
      l.push(h('h3', {}, `Missão: ${ms.d.nome}`));
      if (ms.acabou) l.push(h('p', {}, 'Missão completa. Obrigado!'));
      else {
        l.push(h('p', { class: 'fala' }, `"${ms.et.pede}"`));
        l.push(linha(h('span', {}, h('b', {}, `Etapa ${ms.etapa + 1} de ${ms.total}: `), `${ms.et.texto} · ${ms.feito}/${ms.et.quantos}`),
          botao(ms.pronta ? 'Entregar' : 'Em andamento', () => v.entregarMissao(ms.id), !ms.pronta)));
      }
    }
    if (quem === 'carcereiro') {
      l.push(h('h3', {}, 'Armaduras pesadas'));
      for (const item of v.pesadas()) l.push(linha(descreve(item), botao(`${I.preco(T, item)} ouro`, () => v.comprar(item))));
    }
    if (quem === 'bibliotecario') l.push(linha(h('span', {}, h('b', {}, 'Pergaminho de magia'), ' · recupera toda a mana'), botao(`${T.vila.pergaminho} ouro`, () => v.pergaminho())));
    if (quem === 'cozinheiro') l.push(linha(h('span', {}, h('b', {}, 'Sopa da casa'), ' · recupera toda a vida'), botao(`${T.vila.sopa} ouro`, () => v.sopa())));
    if (quem === 'curandeira') l.push(linha(h('span', {}, 'Recupera toda a vida e a mana.'), botao(`Curar ${T.vila.cura} ouro`, () => v.curar())));
    if (quem === 'final2') { // o fim do Ato 2
      l.push(h('p', {}, 'Malvar, o Magnífico, encolheu de novo e saiu rolando escada abaixo. Os quatro Espelhos da Vaidade se partiram, e com eles a vaidade dele (pelo menos por uns dias).'));
      l.push(h('p', {}, 'A Mata, o Lago, o Formigueiro e os Picos estão em paz. Na Vila já estão contando a história, cada vez com um dragão maior.'));
      l.push(h('p', {}, 'Obrigado por jogar o Ato 2!'));
    }
    if (quem === 'final') {
      l.push(h('p', {}, 'Malvar fugiu do tamanho de um rato, a Pedra da Aurora brilha no alto do trono e todo o castelo acendeu. O rei voltou a ser gente e já está perguntando por sopa.'));
      l.push(h('p', {}, 'Obrigado por jogar!'));
    }
    if (comPlacar) l.push(tabelaPlacar);
    if (quem === 'mural') {
      l.push(h('p', {}, 'Pedidos dos moradores. Volte aqui quando terminar.'));
      for (const p of v.pedidos()) {
        l.push(linha(h('span', {}, h('b', {}, p.def.texto), ` · ${Math.min(p.feito, p.def.quantos)}/${p.def.quantos} · +${p.def.ouro} ouro, +${p.def.xp} XP`),
          botao(p.pronto ? 'Entregar' : 'Em andamento', () => v.entregar(p.id), !p.pronto)));
      }
    }
    if (quem === 'santuario') {
      l.push(h('p', {}, 'O santuário cura. Daqui você pode viajar para a Vila e os santuários acesos.'));
      const destinos = v.destinos();
      if (!destinos.length) l.push(h('p', {}, 'Nenhum outro santuário aceso ainda.'));
      for (const d of destinos) l.push(linha(h('span', {}, h('b', {}, d.nome)), h('button', { type: 'button', onclick: () => { fechar(); aoViajar(d); } }, 'Viajar')));
    }
    if (quem === 'mochila') {
      l.push(h('h3', {}, 'Equipado'));
      for (const t of I.ESPACOS) l.push(f[t] ? linha(descreve(f[t]), botao('Guardar', () => v.tirar(t))) : linha(h('span', {}, t === 'arma' ? 'Arma inicial' : `${NOME_ESPACO[t]}: nada`)));
      // relíquias dos Guardiões (marco 17): uma equipada por vez
      const rels = v.reliquias();
      l.push(h('h3', {}, `Relíquias (${rels.length} de ${Object.keys(T.reliquias).length})`));
      if (!rels.length) l.push(h('p', {}, 'Cada Guardião vencido deixa uma relíquia para todo o grupo.'));
      for (const r of rels) l.push(linha(h('span', {}, h('b', { style: 'color:#F2C14E' }, r.nome), ` · ${I.textoBonus(r)}`), botao(r.ativa ? 'Guardar' : 'Equipar', () => v.usarReliquia(r.ativa ? null : r.id))));
      // dar ouro ou item a um amigo na mesma ala (marco 20)
      const amigos = v.amigos();
      if (!amigos.some((a) => a.id === para)) para = amigos[0]?.id ?? null;
      if (amigos.length) {
        l.push(h('h3', {}, 'Dar a um amigo'));
        if (amigos.length > 1) l.push(linha(h('span', {}, 'Para:'), ...amigos.map((a) => botao(a.id === para ? `✓ ${a.nome}` : a.nome, () => { para = a.id; }))));
        const nome = amigos.find((a) => a.id === para).nome;
        l.push(linha(h('span', {}, `Ouro para ${nome}:`), ...[10, 50, 100, 500].map((n) => botao(String(n), () => v.darOuro(para, n), v.ouro() < n))));
      }
      l.push(h('h3', {}, `Mochila (${f.mochila.length})`));
      if (!f.mochila.length) l.push(h('p', {}, 'Vazia. Itens caem de monstros e baús, e o Mercador da Vila vende.'));
      for (const item of f.mochila) l.push(linha(descreve(item), h('span', { class: 'botoes' }, botao('Equipar', () => v.equipar(item.id)), para !== null ? botao('Dar', () => v.darItem(para, item.id)) : '')));
    }
    corpo.replaceChildren(...l);
    ouro.textContent = `${v.ouro()} ouro · ${f.pocoes} poções`;
  }
  const ouro = h('p', { class: 'ouro' });
  const comPlacar = ['placar', 'final', 'final2'].includes(quem);
  // o placar vem do servidor: as campanhas que venceram Malvar, do tempo mais curto ao mais longo
  const tempos = (lista, vazio) => (lista.length ? lista.map((p, i) => linha(h('span', {}, h('b', {}, `${i + 1}. ${tempo(p.segundos)}`), ' · ', p.herois.map((x) => `${x.nome} (nv ${x.nivel})`).join(', ')))) : [h('p', {}, vazio)]);
  const tabelaPlacar = h('div', {}, h('p', {}, 'Carregando o placar…'));
  if (comPlacar && placar) {
    placar().then((r) => tabelaPlacar.replaceChildren(h('h3', {}, 'Quem salvou o castelo mais rápido'),
      ...tempos(r.placar, 'Ninguém venceu Malvar ainda.'),
      h('h3', {}, 'Quem venceu o Ato 2 mais rápido'),
      ...tempos(r.placar2 || [], 'Ninguém venceu o Ato 2 ainda.'),
      h('h3', {}, 'Desafio da Semana (o mais rápido)'),
      ...tempos(r.desafio || [], 'Ninguém venceu o desafio desta semana ainda.'),
      h('h3', {}, 'Mais fundo nas Catacumbas'),
      ...((r.fundo || []).length ? r.fundo.map((p, i) => linha(h('span', {}, h('b', {}, `${i + 1}. andar ${p.andar}`), ' · ', p.herois.map((x) => `${x.nome} (nv ${x.nivel})`).join(', ')))) : [h('p', {}, 'Ninguém desceu às Catacumbas ainda.')])))
      .catch(() => tabelaPlacar.replaceChildren(h('p', {}, 'Sem conexão para ver o placar.')));
  }
  const fechar = () => { raiz.hidden = true; raiz.replaceChildren(); };
  raiz.replaceChildren(h('h2', {}, quem === 'movel' ? v.movel()?.nome : QUEM[quem] || quem), fala ? h('p', { class: 'fala' }, `"${fala}"`) : '', ouro, corpo, msg,
    h('button', { type: 'button', class: 'fechar', onclick: fechar }, 'Fechar'));
  raiz.hidden = false;
  document.exitPointerLock?.();
  desenhar();
  return true;
}
