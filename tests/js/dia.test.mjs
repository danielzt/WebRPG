// Dia e noite na Vila (marco 21): naHora troca o céu e a luz das salas a céu aberto, só na Vila.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { naHora } from '../../public/js/mundo3d.js';

const dia = { ciclo: 1200, entardecer: 0.5, noite: 0.65 };
const vila = () => ({ numero: 0, info: {}, salas: [{ props: { teto: 'ceu', ceu: 'dia', luz: 'neutra:1' } }, { props: { teto: 'ceu', luz: 'quente:1' } }, { props: { teto: 'vigas:3', luz: 'quente:.8' } }] });
const em = (fracao) => fracao * dia.ciclo * 1000; // um instante do relógio, em ms, nesta fração do ciclo

test('de dia a Vila fica como foi escrita', () => {
  const a = naHora(vila(), dia, em(0.1));
  assert.equal(a.info.hora, 'dia');
  assert.equal(a.salas[0].props.ceu, 'dia');
});

test('ao entardecer e à noite, só as salas a céu aberto mudam', () => {
  assert.equal(naHora(vila(), dia, em(0.55)).info.hora, 'entardecer');
  const a = naHora(vila(), dia, em(0.8));
  assert.equal(a.info.hora, 'noite');
  assert.equal(a.salas[0].props.ceu, 'noite');
  assert.match(a.salas[0].props.luz, /^fria/);
  assert.match(a.salas[1].props.luz, /^quente/, 'a forja continua quente');
  assert.equal(a.salas[2].props.luz, 'quente:.8', 'dentro de casa não muda');
});

test('as outras alas não têm hora', () => {
  const ala = { numero: 1, info: {}, salas: [{ props: { teto: 'ceu', ceu: 'dia' } }] };
  assert.equal(naHora(ala, dia, em(0.8)).info.hora, undefined);
  assert.equal(ala.salas[0].props.ceu, 'dia');
});
