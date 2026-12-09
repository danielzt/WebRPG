// Testes de public/js/itens.js: node --test tests/js
// As tabelas vêm do servidor local (docker compose up), as mesmas que o jogo baixa.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as I from '../../public/js/itens.js';

const URL = process.env.TABELAS_URL || 'http://localhost:8090/webrpg/api/tabelas';
const T = await (await fetch(URL)).json();
const arma = (n, r = 'comum', m = 0, b = 'guerreiro') => ({ id: 'x', t: 'arma', b, r, n, m });
const armadura = (b, n, r = 'comum', m = 0) => ({ id: 'y', t: 'armadura', b, r, n, m });

test('nome mostra tipo, nível e melhoria', () => {
  assert.equal(I.nomeItem(T, arma(2)), 'Espada nv 2');
  assert.equal(I.nomeItem(T, arma(3, 'azul', 2, 'arqueiro')), 'Arco nv 3 +2');
  assert.equal(I.nomeItem(T, armadura('malha', 1)), 'Cota de Malha nv 1');
});

test('raridade e ferreiro aumentam o bônus', () => {
  const comum = I.bonus(T, arma(3)).dano, verde = I.bonus(T, arma(3, 'verde')).dano, mais2 = I.bonus(T, arma(3, 'comum', 2)).dano;
  assert.ok(comum > 0);
  assert.ok(Math.abs(verde - comum * 1.3) < 1e-9);
  assert.ok(Math.abs(mais2 - comum * 1.4) < 1e-9);
  assert.ok(I.bonus(T, arma(5)).dano > I.bonus(T, arma(1)).dano, 'nível maior dá mais');
});

test('armadura dá defesa com teto, e o manto dá mana', () => {
  assert.ok(I.bonus(T, armadura('couro', 1)).defesa > 0);
  assert.equal(I.bonus(T, armadura('malha', 20, 'dourado', 3)).defesa, T.itens.defesaMax);
  assert.ok(I.bonus(T, armadura('manto', 2)).mana > 0);
  assert.equal(I.bonus(T, armadura('couro', 2)).mana, 0);
  assert.deepEqual(I.bonus(T, null), { dano: 0, defesa: 0, mana: 0, vida: 0, velocidade: 0, rapidez: 0, pocao: 0 });
  const total = I.bonusEquipado(T, { arma: arma(2), armadura: armadura('malha', 2) });
  assert.ok(total.dano > 0 && total.defesa > 0);
});

test('preço, venda pela metade e custo do ferreiro', () => {
  const p = I.preco(T, arma(1));
  assert.equal(p, T.itens.preco[0] + T.itens.preco[1]);
  assert.equal(I.precoVenda(T, arma(1)), Math.floor(p / 2));
  assert.ok(I.preco(T, arma(1, 'dourado')) > I.preco(T, arma(1, 'azul')));
  assert.ok(I.custoMelhorar(T, arma(1, 'comum', 1)) > I.custoMelhorar(T, arma(1)));
  assert.equal(I.custoMelhorar(T, arma(1, 'comum', T.itens.melhorarMax)), null);
});

test('item pede atributo e a arma é só da classe', () => {
  const at = { for: 5, vig: 3, int: 3, agi: 3 };
  assert.deepEqual(I.podeUsar(T, arma(2), 'guerreiro', at), { ok: true, motivo: '' });
  assert.equal(I.podeUsar(T, arma(3), 'guerreiro', at).motivo, 'Pede Força 6 (você: 5)');
  assert.equal(I.podeUsar(T, arma(1, 'comum', 0, 'mago'), 'guerreiro', at).ok, false);
  assert.equal(I.podeUsar(T, armadura('manto', 1), 'guerreiro', at).ok, false);
  assert.equal(I.podeUsar(T, armadura('manto', 1), 'guerreiro', { ...at, int: 4 }).ok, true);
});

test('sorteio de raridade segue as chances e "melhor" sobe degraus', () => {
  assert.equal(I.sortearRaridade(T, 0), 'comum');
  assert.equal(I.sortearRaridade(T, 0.69), 'comum');
  assert.equal(I.sortearRaridade(T, 0.75), 'verde');
  assert.equal(I.sortearRaridade(T, 0.95), 'azul');
  assert.equal(I.sortearRaridade(T, 0.999), 'dourado');
  assert.equal(I.sortearRaridade(T, 0, 2), 'azul');
  assert.equal(I.sortearRaridade(T, 0.999, 2), 'dourado', 'não passa do último');
});

test('item que cai é válido e respeita a classe', () => {
  const a = I.itemQueCai(T, 'mago', 3, [0.1, 0.5, 0.2]);
  assert.equal(a.t, 'arma'); assert.equal(a.b, 'mago'); assert.equal(a.n, 3);
  const b = I.itemQueCai(T, 'mago', 0, [0.9, 0.01, 0.2]);
  assert.equal(b.t, 'armadura'); assert.equal(b.n, 1);
  const c = I.itemQueCai(T, 'mago', 2, [0.9, 0.99, 0.2]); // o fim da lista: as peças do marco 17
  assert.equal(c.t, 'anel');
  assert.ok(I.itemValido(T, a) && I.itemValido(T, b) && I.itemValido(T, c));
});

test('loja: níveis crescem com os Guardiões e param no teto', () => {
  assert.equal(I.nivelLoja(T, 0), 4);
  assert.equal(I.nivelLoja(T, 1), 7);
  assert.equal(I.nivelLoja(T, 9), T.heroi.nivelAgora);
  const e = I.estoque(T, 'arqueiro', 0);
  assert.ok(e.every((i) => I.itemValido(T, i)));
  assert.ok(e.filter((i) => i.t === 'arma').every((i) => i.b === 'arqueiro'));
  assert.equal(new Set(e.map((i) => i.id)).size, e.length, 'ids únicos');
  assert.equal(Math.max(...e.map((i) => i.n)), 4);
});

test('item inválido é recusado', () => {
  assert.equal(I.itemValido(T, { ...arma(1), r: 'roxo' }), false);
  assert.equal(I.itemValido(T, { ...arma(1), m: 9 }), false);
  assert.equal(I.itemValido(T, { ...arma(1), b: 'pirata' }), false);
  assert.equal(I.itemValido(T, { ...armadura('couro', 0) }), false);
  assert.equal(I.itemValido(T, null), false);
});

test('pedidos: três de cada vez, contam e ficam prontos', () => {
  const p = I.completarPedidos(T, []);
  assert.equal(p.length, 3);
  assert.equal(new Set(p.map((x) => x.id)).size, 3);
  const d = I.pedidoDef(T, p[0]);
  let prontos = [];
  for (let i = 0; i < d.quantos; i++) prontos = I.contarPedido(T, p, d.alvo);
  assert.deepEqual(prontos.map((x) => x.id), [d.id], 'fica pronto no último');
  assert.ok(I.pedidoPronto(T, p[0]));
  assert.deepEqual(I.contarPedido(T, p, d.alvo), [], 'pronto não conta mais');
  const resto = I.completarPedidos(T, p.slice(1), 3);
  assert.equal(resto.length, 3);
  assert.ok(!resto.slice(0, 2).some((x) => x.id === p[0].id) || resto[2].id !== p[1].id);
});

test('encantos: nome, custo, só na arma e com Guardiões vencidos', () => {
  assert.equal(I.nomeItem(T, { ...arma(3, 'comum', 1), e: 'fogo' }), 'Espada de Fogo nv 3 +1');
  assert.ok(I.itemValido(T, { ...arma(3), e: 'gelo' }));
  assert.ok(!I.itemValido(T, { ...arma(3), e: 'raio' }), 'encanto inventado');
  assert.ok(!I.itemValido(T, { ...armadura('couro', 1), e: 'fogo' }), 'armadura não leva encanto');
  assert.ok(I.custoEncanto(T, arma(5), 'fogo') > I.custoEncanto(T, arma(1), 'fogo'), 'nível maior custa mais');
  assert.ok(I.podeEncantar(T, arma(1), 'fogo', 0).ok);
  assert.ok(!I.podeEncantar(T, arma(1), 'veneno', 0).ok, 'veneno pede Guardiões');
  assert.ok(!I.podeEncantar(T, { ...arma(1), e: 'fogo' }, 'fogo', 5).ok, 'o mesmo de novo não');
  assert.ok(!I.podeEncantar(T, armadura('couro', 1), 'fogo', 5).ok);
  assert.ok(!I.podeEncantar(T, null, 'fogo', 5).ok);
});

test('pets: a loja diz o que já é seu e o que ainda falta', () => {
  const l = I.lojaPets(T, ['vagalume'], 5);
  assert.equal(l.length, Object.keys(T.pets).length);
  assert.ok(l.find((p) => p.id === 'vagalume').tem);
  assert.equal(l.find((p) => p.id === 'raposa').falta, '', 'nível 5 leva a raposa');
  assert.ok(l.find((p) => p.id === 'dragao').falta.includes(String(T.pets.dragao.nivel)), 'o dragão pede um nível maior');
  // nos níveis 1 e 2 só há pets de enfeite (pedido do usuário); os outros ajudam em alguma coisa
  for (const p of Object.values(T.pets)) {
    if (p.nivel <= 2) assert.ok(p.enfeite, `${p.nome}: até o nível 2, só enfeite`);
    else assert.ok(p.cada > 0 && (p.dano || p.cura || p.mana || p.ouro || p.defesa), `${p.nome} ajuda em alguma coisa`);
  }
});

test('peças do marco 17: bônus de cada espaço, teto e relíquia somada', () => {
  const peca = (t, b, n = 1, r = 'comum') => ({ id: 'p', t, b, r, n, m: 0 });
  assert.ok(I.bonus(T, peca('botas', 'leves')).velocidade > 0);
  assert.ok(I.bonus(T, peca('luvas', 'couro')).rapidez > 0);
  assert.ok(I.bonus(T, peca('luvas', 'manoplas')).dano > 0);
  assert.ok(I.bonus(T, peca('anel', 'rubi', 3)).vida > I.bonus(T, peca('anel', 'rubi', 1)).vida, 'nível maior dá mais');
  assert.equal(I.nomeItem(T, peca('calca', 'acolchoada', 2)), 'Calça Acolchoada nv 2');
  assert.ok(I.itemValido(T, peca('anel', 'safira')));
  assert.ok(!I.itemValido(T, peca('anel', 'diamante')), 'tipo inventado');
  assert.ok(!I.itemValido(T, peca('chapeu', 'couro')), 'espaço inventado');
  assert.ok(!I.podeUsar(T, peca('botas', 'ferro', 5), 'mago', { for: 3, vig: 3, int: 9, agi: 3 }).ok, 'pede Força');
  const sem = I.bonusEquipado(T, {}), com = I.bonusEquipado(T, { reliquia: 'rei-gosmas' });
  assert.equal(com.vida - sem.vida, T.reliquias['rei-gosmas'].vida);
  assert.ok(com.pocao > 0);
  const muito = I.bonusEquipado(T, { botas: peca('botas', 'leves', 20, 'dourado'), reliquia: 'cavaleiro-onix' });
  assert.ok(muito.velocidade <= T.itens.velocidadeMax, 'velocidade com teto');
  assert.match(I.textoBonus(T.reliquias.malvar), /dano.*dano recebido.*vida/);
});
