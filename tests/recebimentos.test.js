// Relatório mensal, total por mês e pagamento em parcelas.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { relatorioMensal, recebidoPorMes, separarParcela } from '../js/calculos.js';

const lista = [
  { valor: 1000_00, situacao: 'recebido', data: '2027-03-10', notaEmitida: true },
  { valor: 500_00, situacao: 'recebido', data: '2027-03-02', notaEmitida: false },
  { valor: 300_00, situacao: 'a-receber', data: null, notaEmitida: false },      // não conta
  { valor: 200_00, situacao: 'recebido', data: '2027-04-01', notaEmitida: false },
  { valor: 999_00, situacao: 'recebido', data: '2026-03-15', notaEmitida: false } // outro ano
];

test('relatório mensal separa com nota e sem nota', () => {
  const r = relatorioMensal(lista, '2027-03');
  assert.equal(r.comNota, 1000_00);
  assert.equal(r.semNota, 500_00);
  assert.equal(r.total, 1500_00);
  assert.deepEqual(r.itens.map(i => i.data), ['2027-03-02', '2027-03-10']); // em ordem de data
  assert.equal(relatorioMensal(lista, '2027-05').total, 0);
});

test('total recebido por mês do ano', () => {
  const m = recebidoPorMes(lista, 2027);
  assert.equal(m.length, 12);
  assert.equal(m[2], 1500_00);
  assert.equal(m[3], 200_00);
  assert.equal(m.reduce((a, b) => a + b, 0), 1700_00);
});

test('pagamento em parcelas', () => {
  assert.deepEqual(separarParcela(1000_00, 400_00), { recebido: 400_00, resta: 600_00 });
  assert.equal(separarParcela(1000_00, 1000_00), null); // tudo: não é parcela
  assert.equal(separarParcela(1000_00, 0), null);
  assert.equal(separarParcela(1000_00, 1200_00), null);
});
