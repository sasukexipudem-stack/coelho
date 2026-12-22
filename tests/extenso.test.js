import { test } from 'node:test';
import assert from 'node:assert/strict';
import { numeroPorExtenso, reaisPorExtenso } from '../js/extenso.js';

test('número por extenso', () => {
  const casos = {
    0: 'zero', 1: 'um', 14: 'quatorze', 20: 'vinte', 21: 'vinte e um', 100: 'cem', 101: 'cento e um', 110: 'cento e dez', 345: 'trezentos e quarenta e cinco',
    1000: 'mil', 1001: 'mil e um', 1100: 'mil e cem', 1200: 'mil e duzentos', 1234: 'mil duzentos e trinta e quatro', 2015: 'dois mil e quinze',
    16850: 'dezesseis mil oitocentos e cinquenta', 81000: 'oitenta e um mil', 100000: 'cem mil', 1000000: 'um milhão', 2300000: 'dois milhões e trezentos mil',
    1234567: 'um milhão duzentos e trinta e quatro mil quinhentos e sessenta e sete'
  };
  for (const [n, texto] of Object.entries(casos)) assert.equal(numeroPorExtenso(Number(n)), texto);
});

test('valor em reais por extenso', () => {
  assert.equal(reaisPorExtenso(100), 'um real');
  assert.equal(reaisPorExtenso(1), 'um centavo');
  assert.equal(reaisPorExtenso(50), 'cinquenta centavos');
  assert.equal(reaisPorExtenso(101), 'um real e um centavo');
  assert.equal(reaisPorExtenso(800_00), 'oitocentos reais');
  assert.equal(reaisPorExtenso(1234_56), 'mil duzentos e trinta e quatro reais e cinquenta e seis centavos');
  assert.equal(reaisPorExtenso(1_000_000_00), 'um milhão de reais');
  assert.equal(reaisPorExtenso(1_000_500_00), 'um milhão e quinhentos reais');
  assert.equal(reaisPorExtenso(0), 'zero reais');
});

test('todo valor inteiro até 9.999 tem texto próprio, sem espaço sobrando', () => {
  const vistos = new Set();
  for (let n = 0; n < 10000; n++) {
    const t = numeroPorExtenso(n);
    assert.ok(!/undefined|  |^ | $|^e | e$/.test(t), `${n}: ${t}`);
    vistos.add(t);
  }
  assert.equal(vistos.size, 10000);
});
