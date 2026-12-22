import { test } from 'node:test';
import assert from 'node:assert/strict';
import { guardado, dasEmAberto, repartirDAS, quantoSeparar, diasDeReserva, RESERVA_PADRAO } from '../js/reserva.js';
import { resumoMes, sugestaoRetirada } from '../js/financas.js';

const mov = (campos) => ({ tipo: 'reserva', para: 'reserva', sentido: 'guardar', conta: 'pj', valor: 100_00, data: '2026-12-10', ...campos });
const das = (ref, prazo, situacao) => ({ tipo: 'das', ref, prazo, situacao, valor: 80_90 });

test('quanto tem guardado: reserva e DAS de cada mês', () => {
  const g = guardado({ inicial: 50_00, movimentos: [
    mov(), mov({ sentido: 'tirar', valor: 30_00 }), { tipo: 'saida', valor: 999_00 },
    mov({ para: 'das', ref: '2026-11', valor: 80_90 }), mov({ para: 'das', ref: '2026-11', sentido: 'tirar', valor: 80_90 }), mov({ para: 'das', ref: '2026-12', valor: 40_00 })
  ] });
  assert.equal(g.reserva, 120_00);
  assert.deepEqual(g.das, { '2026-11': 0, '2026-12': 40_00 });
  assert.equal(g.totalDAS, 40_00);
});

test('DAS em aberto e repartir do mais antigo para o mais novo', () => {
  const ab = dasEmAberto([das('2026-12', '2027-01-20', 'futuro'), das('2026-11', '2026-12-20', 'atrasado'), das('2026-10', '2026-11-20', 'feito'), { tipo: 'relatorio', ref: '2026-11', prazo: '2026-12-20' }], { '2026-11': 50_00 });
  assert.deepEqual(ab.map(d => [d.ref, d.tem, d.falta]), [['2026-11', 50_00, 30_90], ['2026-12', 0, 80_90]]);
  assert.deepEqual(repartirDAS(50_00, ab), [{ ref: '2026-11', valor: 30_90 }, { ref: '2026-12', valor: 19_10 }]);
  assert.deepEqual(repartirDAS(500_00, ab).reduce((s, d) => s + d.valor, 0), 111_80);
});

test('quanto separar de um recebimento', () => {
  const ab = dasEmAberto([das('2026-12', '2027-01-20', 'futuro')]);
  assert.deepEqual(quantoSeparar({ valor: 1200_00, abertos: ab }), { das: [{ ref: '2026-12', valor: 80_90 }], valorDAS: 80_90, reserva: 120_00, total: 200_90 });
  // recebimento pequeno: no máximo 30% para o DAS
  assert.equal(quantoSeparar({ valor: 100_00, abertos: ab }).valorDAS, 30_00);
  // reserva em reais cheios e só até a meta
  assert.equal(quantoSeparar({ valor: 1234_56 }).reserva, 123_00);
  assert.equal(quantoSeparar({ valor: 1000_00, reservaAtual: 460_00, config: { ...RESERVA_PADRAO, meta: 500_00 } }).reserva, 40_00);
  assert.equal(quantoSeparar({ valor: 1000_00, reservaAtual: 600_00, config: { ...RESERVA_PADRAO, meta: 500_00 } }).total, 0);
  assert.equal(quantoSeparar({ valor: 1000_00, abertos: ab, config: { ...RESERVA_PADRAO, das: false, pct: 20 } }).total, 200_00);
});

test('quantos dias a reserva paga', () => {
  assert.equal(diasDeReserva(500_00, 1500_00), 10);
  assert.equal(diasDeReserva(500_00, 0), null);
});

test('resumo do mês: o que foi guardado não é gasto, mas não fica na conta', () => {
  const r = resumoMes({ mes: '2026-12', recebimentos: [{ situacao: 'recebido', data: '2026-12-05', valor: 1000_00 }], movimentos: [
    mov(), mov({ para: 'das', ref: '2026-12', valor: 80_00 }), mov({ conta: 'pf', sentido: 'tirar', valor: 40_00 }), mov({ data: '2026-11-10' })] });
  assert.deepEqual(r.pj, { entrou: 1000_00, saiu: 0, retirado: 0, guardado: 180_00, sobra: 820_00 });
  assert.deepEqual(r.pf, { entrou: 0, saiu: 0, guardado: -40_00, sobra: 40_00 });
  assert.deepEqual(r.porCategoria, {});
});

test('salário sugerido usa a parte da reserva escolhida', () => {
  const base = { recebidoPorMes: [5000_00], gastosPJMes: 300_00, das: 80_00 };
  assert.equal(sugestaoRetirada({ ...base, pctRecebido: 10 }).reservaMes, 500_00);
  assert.equal(sugestaoRetirada({ ...base, pctRecebido: 10 }).valor, 4120_00);
  assert.equal(sugestaoRetirada(base).reservaMes, 693_00);
});
