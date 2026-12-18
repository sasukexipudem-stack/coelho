// Rode com: npm test   (ou: node --test tests/)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FISCAL } from '../config-fiscal.js';
import {
  regrasDoAno, dasMensal, custoFixoMensal, custoPorDia, equipamentoMensal, custoDeslocamento,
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

test('ferramentas e EPI por mês', () => {
  const lista = [
    { preco: 120_00, meses: 6, usa: true },   // botina: 20,00/mês
    { preco: 45_00, meses: 12, usa: true },   // colher: 3,75/mês
    { preco: 450_00, meses: 24, usa: false }, // não usa: não conta
    { preco: 10_00, meses: 0, usa: true }     // meses inválido: não conta
  ];
  assert.equal(equipamentoMensal(lista), 23_75);
  assert.equal(equipamentoMensal([]), 0);
  assert.equal(equipamentoMensal(undefined), 0);
  // soma antes de arredondar: 3 × (10,00 / 3) = 10,00
  assert.equal(equipamentoMensal([1, 2, 3].map(() => ({ preco: 10_00, meses: 3, usa: true }))), 10_00);
});

test('rateio: custo fixo mensal e custo por dia', () => {
  const custos = { equipamentos: [{ preco: 120_00, meses: 6, usa: true }], outros: 380_00 };
  assert.equal(custoFixoMensal(custos, r27), 93_05 + 20_00 + 380_00);
  assert.equal(custoPorDia(custos, r27, 22), Math.ceil(49305 / 22)); // 2242
  assert.equal(custoPorDia(custos, r27, 0), 0);
  assert.equal(custoFixoMensal(undefined, r27), 93_05);
});

test('transporte até a obra', () => {
  const carro = { modo: 'carro', precoCombustivel: 6_30, kmPorLitro: 10 };
  // 30 km, ida e volta, 5 dias = 300 km ÷ 10 km/l × 6,30 = 189,00
  assert.equal(custoDeslocamento(carro, 30, 5), 189_00);
  const moto = { modo: 'moto', precoCombustivel: 6_30, kmPorLitro: 35 };
  assert.equal(custoDeslocamento(moto, 30, 5), 54_00);
  assert.equal(custoDeslocamento({ modo: 'onibus', passagemDia: 11_00 }, 30, 5), 55_00);
  assert.equal(custoDeslocamento({ modo: 'nenhum' }, 30, 5), 0);
  assert.equal(custoDeslocamento(carro, 30, 0), 0);
  assert.equal(custoDeslocamento(carro, 0, 5), 0);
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
