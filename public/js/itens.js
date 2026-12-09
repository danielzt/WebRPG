// Itens, loja, ferreiro e pedidos do mural (marco 7). Só contas, sem tela: o combate e a vila usam, e
// tests/js/itens.test.mjs confere. Números em tabelas.php (itens, vila, pedidos).
// Um item é { id, t: 'arma' | 'armadura', b: classe (arma) ou tipo de armadura, r: raridade, n: nível, m: melhorias, e?: encanto }.

const NOME_ATRIBUTO = { for: 'Força', vig: 'Vigor', int: 'Inteligência', agi: 'Agilidade' };

/** Id curto e único o bastante para a mochila de um herói. */
export const novoId = (r = Math.random) => Math.floor(r() * 36 ** 6).toString(36).padStart(6, '0');

export const raridade = (T, item) => T.itens.raridades[item.r] || T.itens.raridades.comum;

export function nomeItem(T, item) {
  const base = item.t === 'arma' ? T.itens.armas[item.b] : T.itens.armaduras[item.b]?.nome;
  return `${base || 'Item'}${item.e ? ` ${T.itens.encantos[item.e]?.de || ''}` : ''} nv ${item.n}${item.m ? ` +${item.m}` : ''}`;
}

/** Quanto o item soma: dano (fração a mais), defesa (fração tirada do dano recebido) e mana. */
export function bonus(T, item) {
  if (!item) return { dano: 0, defesa: 0, mana: 0 };
  const k = raridade(T, item).mult * (1 + T.itens.melhorar * (item.m || 0));
  if (item.t === 'arma') return { dano: (T.itens.armaDano[0] + T.itens.armaDano[1] * item.n) * k, defesa: 0, mana: 0 };
  const a = T.itens.armaduras[item.b];
  return {
    dano: 0,
    defesa: Math.min(T.itens.defesaMax, (a.defesa[0] + a.defesa[1] * item.n) * k),
    mana: a.mana ? Math.round((a.mana[0] + a.mana[1] * item.n) * k) : 0,
  };
}
/** O equipado somado (a armadura tem teto de defesa). */
export function bonusEquipado(T, ficha) {
  const a = bonus(T, ficha.arma), b = bonus(T, ficha.armadura);
  return { dano: a.dano + b.dano, defesa: Math.min(T.itens.defesaMax, a.defesa + b.defesa), mana: a.mana + b.mana };
}

export const preco = (T, item) => Math.round((T.itens.preco[0] + T.itens.preco[1] * item.n) * raridade(T, item).mult ** 2 * (1 + 0.5 * (item.m || 0)));
export const precoVenda = (T, item) => Math.floor(preco(T, item) / 2);
/** Ferreiro: o próximo + custa metade do preço do item vezes o + que ele vai ter. null: já está no máximo. */
export const custoMelhorar = (T, item) => ((item.m || 0) >= T.itens.melhorarMax ? null : Math.round(preco(T, { ...item, m: 0 }) / 2 * ((item.m || 0) + 1)));

/** Pode usar? A arma é só da classe dela; todo item pede um mínimo no atributo. */
export function podeUsar(T, item, classe, atributos) {
  if (item.t === 'arma' && item.b !== classe) return { ok: false, motivo: `Só para ${T.classes[item.b]?.nome || item.b}` };
  const at = item.t === 'arma' ? T.classes[item.b].principal : T.itens.armaduras[item.b].pede;
  const pede = T.itens.pede[0] + T.itens.pede[1] * item.n;
  if ((atributos[at] ?? 0) < pede) return { ok: false, motivo: `Pede ${NOME_ATRIBUTO[at]} ${pede} (você: ${atributos[at] ?? 0})` };
  return { ok: true, motivo: '' };
}

/** Raridade por sorteio (r de 0 a 1). melhor sobe a raridade que saiu em até tantos degraus. */
export function sortearRaridade(T, r, melhor = 0) {
  const lista = Object.entries(T.itens.raridades);
  let soma = 0, i = 0;
  const total = lista.reduce((t, [, v]) => t + v.chance, 0);
  for (; i < lista.length - 1; i++) { soma += lista[i][1].chance; if (r * total < soma) break; }
  return lista[Math.min(lista.length - 1, i + melhor)][0];
}

/** Item que cai (monstro ou baú): 60% arma da classe de quem pegou, senão uma armadura. rs: três sorteios de 0 a 1. */
export function itemQueCai(T, classe, nivel, [r1, r2, r3], melhor = 0, id = novoId()) {
  const tipos = Object.keys(T.itens.armaduras);
  const arma = r1 < 0.6;
  return { id, t: arma ? 'arma' : 'armadura', b: arma ? classe : tipos[Math.floor(r2 * tipos.length) % tipos.length], r: sortearRaridade(T, r3, melhor), n: Math.max(1, nivel), m: 0 };
}

/** O nível mais alto que a loja vende: 4 e mais 3 por Guardião vencido, sem passar do teto de nível. */
export const nivelLoja = (T, guardioes) => Math.min(T.heroi.nivelAgora, T.vila.nivelLoja[0] + T.vila.nivelLoja[1] * guardioes);

/** O que o mercador vende: a arma da classe e as armaduras em três níveis, e uma arma Incomum no nível mais alto. */
export function estoque(T, classe, guardioes) {
  const max = nivelLoja(T, guardioes), niveis = [...new Set([1, Math.ceil(max / 2), max])];
  const itens = [];
  for (const n of niveis) {
    itens.push({ id: `loja-a${n}`, t: 'arma', b: classe, r: 'comum', n, m: 0 });
    for (const b of Object.keys(T.itens.armaduras)) itens.push({ id: `loja-${b}${n}`, t: 'armadura', b, r: 'comum', n, m: 0 });
  }
  itens.push({ id: `loja-v${max}`, t: 'arma', b: classe, r: 'verde', n: max, m: 0 });
  return itens;
}

/** Confere um item vindo de fora (ficha salva): mesmas regras do servidor (Campanhas::conferirItem). */
export function itemValido(T, i) {
  return !!i && typeof i.id === 'string' && i.id.length <= 12 && (i.t === 'arma' ? !!T.itens.armas[i.b] : i.t === 'armadura' && !!T.itens.armaduras[i.b])
    && !!T.itens.raridades[i.r] && Number.isInteger(i.n) && i.n >= 1 && i.n <= T.heroi.nivelMaximo
    && Number.isInteger(i.m) && i.m >= 0 && i.m <= T.itens.melhorarMax
    && (i.e == null || (i.t === 'arma' && !!T.itens.encantos[i.e]));
}

// ---------- encantos da Ferreira (marco 15) e pets da Tratadora (marco 14) ----------
/** Quanto custa pôr o encanto e na arma: base + por nível do item. */
export const custoEncanto = (T, item, e) => T.itens.encantos[e].preco[0] + T.itens.encantos[e].preco[1] * item.n;
const depoisDe = (n) => `Depois de vencer ${n} Guardi${n > 1 ? 'ões' : 'ão'}`;
/** Pode encantar? Só arma, com o grupo tendo vencido Guardiões bastantes, e não o mesmo encanto que já tem. */
export function podeEncantar(T, item, e, guardioes) {
  const d = T.itens.encantos[e];
  if (!item || item.t !== 'arma') return { ok: false, motivo: 'Só armas levam encanto.' };
  if (guardioes < d.guardioes) return { ok: false, motivo: depoisDe(d.guardioes) };
  if (item.e === e) return { ok: false, motivo: 'Já tem este encanto.' };
  return { ok: true, motivo: '' };
}
/** O que a Tratadora mostra: todos os pets, se já é seu e, se ainda não dá para comprar, por quê. */
export const lojaPets = (T, tem, guardioes) => Object.entries(T.pets).map(([id, p]) => ({
  id, ...p, tem: tem.includes(id), falta: guardioes < p.guardioes ? depoisDe(p.guardioes) : '',
}));

// ---------- pedidos do mural ----------
/** Os três pedidos de um herói: completa a lista com os que ele não tem, na ordem da tabela, a partir de n. */
export function completarPedidos(T, pedidos, n = 0) {
  const lista = [...pedidos];
  const todos = T.pedidos;
  for (let i = 0; lista.length < 3 && i < todos.length; i++) {
    const p = todos[(n + i) % todos.length];
    if (!lista.some((x) => x.id === p.id)) lista.push({ id: p.id, feito: 0 });
  }
  return lista;
}
export const pedidoDef = (T, p) => T.pedidos.find((x) => x.id === p.id);
/** Conta um monstro derrotado (alvo = tipo) ou uma coisa quebrada (alvo = 'quebrar'). Devolve os que acabaram de ficar prontos. */
export function contarPedido(T, pedidos, alvo) {
  const prontos = [];
  for (const p of pedidos) {
    const d = pedidoDef(T, p);
    if (!d || d.alvo !== alvo || p.feito >= d.quantos) continue;
    p.feito++;
    if (p.feito === d.quantos) prontos.push(d);
  }
  return prontos;
}
export const pedidoPronto = (T, p) => p.feito >= (pedidoDef(T, p)?.quantos ?? Infinity);
