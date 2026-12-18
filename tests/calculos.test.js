// Rode com: npm test   (ou: node --test tests/)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FISCAL } from '../config-fiscal.js';
import {
  regrasDoAno, dasMensal, custoFixoMensal, custoPorDia,
  tetoDoAno, tetoComTolerancia, faixaTeto, projecaoAnual
} from '../js/calculos.js';

const r27 = regrasDoAno(2027, FISCAL);
const r26 = regrasDoAno(2026, FISCAL);

test('regrasDoAno usa o ano certo ou o mais próximo', () => {
  assert.equal(r27.ano, 2027);
  assert.equal(r27.aproximado, false);
  const r30 = regrasDoAno(2030, FISCAL);
  assert.equal(r30.ano, 2027);
  assert.equal(r30.aproximado, true);
  const r20 = regrasDoAno(2020, FISCAL);
  assert.equal(r20.ano, 2026);
  assert.equal(r20.aproximado, true);
});

test('DAS do mês', () => {
  assert.equal(dasMensal(r27), 87_05 + 5_00 + 1_00); // R$ 93,05
  assert.equal(dasMensal(r26), 81_05 + 5_00);        // R$ 86,05
});

test('rateio: custo fixo mensal e custo por dia', () => {
  const custos = { transporte: 300_00, ferramentas: 100_00, outros: 0 };
  assert.equal(custoFixoMensal(custos, r27), 93_05 + 400_00);
  assert.equal(custoPorDia(custos, r27, 22), Math.ceil(49305 / 22)); // 2242
  assert.equal(custoPorDia(custos, r27, 0), 0);
  assert.equal(custoFixoMensal(undefined, r27), 93_05);
});

test('teto proporcional', () => {
  assert.equal(tetoDoAno(r27, 2027, ''), 110000_00);
  assert.equal(tetoDoAno(r27, 2027, '2020-05-01'), 110000_00);
  assert.equal(tetoDoAno(r27, 2027, '2028-01-01'), 0);
  assert.equal(tetoDoAno(r27, 2027, '2027-01-15'), 110000_00);       // 12 meses
  assert.equal(tetoDoAno(r27, 2027, '2027-03-10'), 9166667);         // 10 meses: 91.666,67
  assert.equal(tetoDoAno(r27, 2027, '2027-12-31'), 916667);          // 1 mês: 9.166,67
  assert.equal(tetoDoAno(r26, 2026, '2026-12-01'), 6750_00);         // 81.000 / 12
  assert.equal(tetoComTolerancia(r27, 100000_00), 120000_00);
});

test('faixas da barra do teto', () => {
  assert.equal(faixaTeto(0, 0).faixa, 'sem-teto');
  assert.equal(faixaTeto(69_00, 100_00).faixa, 'verde');
  assert.equal(faixaTeto(70_00, 100_00).faixa, 'amarelo');
  assert.equal(faixaTeto(89_99, 100_00).faixa, 'amarelo');
  assert.equal(faixaTeto(90_00, 100_00).faixa, 'vermelho');
  assert.equal(faixaTeto(100_00, 100_00).faixa, 'vermelho');
  assert.equal(faixaTeto(110_00, 100_00).faixa, 'passou');
  assert.equal(faixaTeto(121_00, 100_00).faixa, 'grave');
});

test('projeção até o fim do ano', () => {
  // 2/7/2027 é o 183º dia do ano (365 dias)
  const p = projecaoAnual(10000_00, '2027-07-02', '2020-01-01');
  assert.equal(p.valor, Math.round(1000000 / 183 * 365));
  assert.equal(p.poucosDados, false);
  // aberto em 1/7: 2 dias de 184
  const q = projecaoAnual(500_00, '2027-07-02', '2027-07-01');
  assert.equal(q.valor, Math.round(50000 / 2 * 184));
  assert.equal(q.poucosDados, true);
  // fim do ano: projeção = recebido
  assert.equal(projecaoAnual(123_45, '2027-12-31', '').valor, 123_45);
});
