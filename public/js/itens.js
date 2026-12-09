// Itens, loja, ferreiro e pedidos do mural (marco 7). Só contas, sem tela: o combate e a vila usam, e
// tests/js/itens.test.mjs confere. Números em tabelas.php (itens, vila, pedidos, reliquias).
// Um item é { id, t, b, r: raridade, n: nível, m: melhorias, e?: encanto }. t é o espaço da ficha: 'arma' (b: a classe),
// 'armadura' (b: tipo em itens.armaduras) ou uma peça do marco 17, 'botas' | 'calca' | 'luvas' | 'anel' (b: tipo em itens.pecas[t].tipos).

const NOME_ATRIBUTO = { for: 'Força', vig: 'Vigor', int: 'Inteligência', agi: 'Agilidade' };
/** Os espaços da ficha, na ordem da tela. */
export const ESPACOS = ['arma', 'armadura', 'botas', 'calca', 'luvas', 'anel'];
const VAZIO = { dano: 0, defesa: 0, mana: 0, vida: 0, velocidade: 0, rapidez: 0, pocao: 0 };

/** Id curto e único o bastante para a mochila de um herói. */
export const novoId = (r = Math.random) => Math.floor(r() * 36 ** 6).toString(36).padStart(6, '0');

export const raridade = (T, item) => T.itens.raridades[item.r] || T.itens.raridades.comum;
/** A definição do tipo do item (nome, bônus por nível e atributo pedido); a arma não tem. */
const tipoDe = (T, item) => (item.t === 'armadura' ? T.itens.armaduras[item.b] : T.itens.pecas[item.t]?.tipos[item.b]);

export function nomeItem(T, item) {
  const base = item.t === 'arma' ? T.itens.armas[item.b] : tipoDe(T, item)?.nome;
  return `${base || 'Item'}${item.e ? ` ${T.itens.encantos[item.e]?.de || ''}` : ''} nv ${item.n}${item.m ? ` +${item.m}` : ''}`;
}

/** Quanto o item soma: dano, defesa, velocidade e rapidez em fração; vida e mana em pontos. */
export function bonus(T, item) {
  if (!item) return { ...VAZIO };
  const k = raridade(T, item).mult * (1 + T.itens.melhorar * (item.m || 0));
  if (item.t === 'arma') return { ...VAZIO, dano: (T.itens.armaDano[0] + T.itens.armaDano[1] * item.n) * k };
  const d = tipoDe(T, item), b = { ...VAZIO };
  for (const c of Object.keys(VAZIO)) if (d?.[c]) b[c] = (d[c][0] + d[c][1] * item.n) * k;
  b.vida = Math.round(b.vida); b.mana = Math.round(b.mana); b.defesa = Math.min(T.itens.defesaMax, b.defesa);
  return b;
}
/** O equipado somado, com a relíquia (marco 17); defesa, velocidade e rapidez têm teto. */
export function bonusEquipado(T, ficha) {
  const t = { ...VAZIO }, rel = ficha.reliquia && T.reliquias[ficha.reliquia];
  for (const b of [...ESPACOS.map((e) => bonus(T, ficha[e])), { ...VAZIO, ...rel }]) for (const c of Object.keys(VAZIO)) t[c] += b[c] || 0;
  t.defesa = Math.min(T.itens.defesaMax, t.defesa); t.velocidade = Math.min(T.itens.velocidadeMax, t.velocidade); t.rapidez = Math.min(T.itens.rapidezMax, t.rapidez);
  return t;
}
/** O bônus em palavras, para a loja, a mochila e as relíquias. */
export function textoBonus(b) {
  const p = (v) => Math.round(v * 100);
  return [b.dano && `+${p(b.dano)}% de dano`, b.defesa && `-${p(b.defesa)}% de dano recebido`, b.vida && `+${b.vida} de vida`, b.mana && `+${b.mana} de mana`,
    b.velocidade && `+${p(b.velocidade)}% de velocidade`, b.rapidez && `ataque ${p(b.rapidez)}% mais rápido`, b.pocao && `poções curam ${p(b.pocao)}% mais`].filter(Boolean).join(', ');
}

export const preco = (T, item) => Math.round((T.itens.preco[0] + T.itens.preco[1] * item.n) * raridade(T, item).mult ** 2 * (1 + 0.5 * (item.m || 0)));
export const precoVenda = (T, item) => Math.floor(preco(T, item) / 2);
/** Ferreiro: o próximo + custa metade do preço do item vezes o + que ele vai ter. null: já está no máximo. */
export const custoMelhorar = (T, item) => ((item.m || 0) >= T.itens.melhorarMax ? null : Math.round(preco(T, { ...item, m: 0 }) / 2 * ((item.m || 0) + 1)));

/** Pode usar? A arma é só da classe dela; todo item pede um mínimo no atributo. */
export function podeUsar(T, item, classe, atributos) {
  if (item.t === 'arma' && item.b !== classe) return { ok: false, motivo: `Só para ${T.classes[item.b]?.nome || item.b}` };
  const at = item.t === 'arma' ? T.classes[item.b].principal : tipoDe(T, item).pede;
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

/** Todos os [t, b] que não são arma: as armaduras e as peças. */
const vestiveis = (T) => [...Object.keys(T.itens.armaduras).map((b) => ['armadura', b]),
  ...Object.entries(T.itens.pecas).flatMap(([t, p]) => Object.keys(p.tipos).map((b) => [t, b]))];

/** Item que cai (monstro ou baú): metade das vezes a arma da classe de quem pegou, senão uma armadura ou peça. rs: três sorteios de 0 a 1. */
export function itemQueCai(T, classe, nivel, [r1, r2, r3], melhor = 0, id = novoId()) {
  const v = vestiveis(T), [t, b] = r1 < 0.5 ? ['arma', classe] : v[Math.floor(r2 * v.length) % v.length];
  return { id, t, b, r: sortearRaridade(T, r3, melhor), n: Math.max(1, nivel), m: 0 };
}

/** O nível mais alto que a loja vende: 4 e mais 3 por Guardião vencido, sem passar do teto de nível. */
export const nivelLoja = (T, guardioes) => Math.min(T.heroi.nivelAgora, T.vila.nivelLoja[0] + T.vila.nivelLoja[1] * guardioes);

/** O que o mercador vende: a arma da classe e as armaduras em três níveis, uma arma Incomum e as peças no nível 1 e no mais alto. */
export function estoque(T, classe, guardioes) {
  const max = nivelLoja(T, guardioes), niveis = [...new Set([1, Math.ceil(max / 2), max])];
  const itens = [];
  for (const n of niveis) {
    itens.push({ id: `loja-a${n}`, t: 'arma', b: classe, r: 'comum', n, m: 0 });
    for (const b of Object.keys(T.itens.armaduras)) itens.push({ id: `loja-${b}${n}`, t: 'armadura', b, r: 'comum', n, m: 0 });
  }
  itens.push({ id: `loja-v${max}`, t: 'arma', b: classe, r: 'verde', n: max, m: 0 });
  for (const n of new Set([1, max])) vestiveis(T).filter(([t]) => t !== 'armadura').forEach(([t, b], i) => itens.push({ id: `loja-p${i}n${n}`, t, b, r: 'comum', n, m: 0 }));
  return itens;
}

/** Confere um item vindo de fora (ficha salva): mesmas regras do servidor (Campanhas::conferirItem). */
export function itemValido(T, i) {
  return !!i && typeof i.id === 'string' && i.id.length <= 12 && (i.t === 'arma' ? !!T.itens.armas[i.b] : !!tipoDe(T, i))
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
export const lojaPets = (T, tem, nivel, vitorias = {}) => Object.entries(T.pets).map(([id, p]) => ({
  id, ...p, tem: tem.includes(id), falta: p.premio ? (tem.includes(id) ? '' : 'Prêmio do fim do Ato 2') : nivel < p.nivel ? `Pede nível ${p.nivel}` : '', // o pet vai com heróis do nível dele para cima
  vitorias: vitorias[id] || 0, adulto: (vitorias[id] || 0) >= T.petAdulto.vitorias, // marco 18: o pet cresce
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
