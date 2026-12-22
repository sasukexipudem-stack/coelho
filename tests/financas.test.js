import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resumoMes, mesesParaQuitar, ordenarDividas, planoQuitacao, sugestaoRetirada, planoDoMes, estimativaIR, mediaDiaADia, historicoDaDivida, paraOndeFoi } from '../js/financas.js';
import { escala, curto } from '../js/graficos.js';

import { FISCAL } from '../config-fiscal.js';

const IR = FISCAL[2026].ir;

test('resumo do mês separa PJ e PF; retirada sai da PJ e entra na PF', () => {
  const r = resumoMes({
    mes: '2026-12',
    recebimentos: [{ situacao: 'recebido', data: '2026-12-05', valor: 3000_00 }, { situacao: 'a-receber', data: '2026-12-06', valor: 999_00 }, { situacao: 'recebido', data: '2026-11-30', valor: 1_00 }],
    movimentos: [
      { tipo: 'saida', conta: 'pj', categoria: 'das', valor: 86_05, data: '2026-12-18' },
      { tipo: 'retirada', valor: 2000_00, data: '2026-12-06' },
      { tipo: 'saida', conta: 'pf', categoria: 'mercado', valor: 600_00, data: '2026-12-07' },
      { tipo: 'entrada', conta: 'pf', categoria: 'bico', valor: 150_00, data: '2026-12-10' }
    ]
  });
  assert.deepEqual(r.pj, { entrou: 3000_00, saiu: 86_05, retirado: 2000_00, guardado: 0, sobra: 913_95 });
  assert.deepEqual(r.pf, { entrou: 2150_00, saiu: 600_00, guardado: 0, sobra: 1550_00 });
  assert.equal(r.porCategoria.mercado, 600_00);
});

test('meses para quitar com juros; pagamento menor que os juros nunca acaba', () => {
  assert.deepEqual(mesesParaQuitar(1000_00, 0, 250_00), { meses: 4, juros: 0 });
  const r = mesesParaQuitar(1000_00, 10, 200_00);
  assert.ok(r.meses > 5 && r.meses < 10);
  assert.ok(r.juros > 0);
  assert.equal(mesesParaQuitar(1000_00, 10, 100_00).meses, Infinity);
});

test('ordem das dívidas: avalanche por juros, bola de neve pela menor', () => {
  const d = [
    { id: 'a', saldo: 5000_00, jurosMes: 2 },
    { id: 'b', saldo: 800_00, jurosMes: 6 },
    { id: 'c', saldo: 3000_00, jurosMes: 14 },
    { id: 'z', saldo: 0, jurosMes: 20 }
  ];
  assert.deepEqual(ordenarDividas(d, 'avalanche').map(x => x.id), ['c', 'b', 'a']);
  assert.deepEqual(ordenarDividas(d, 'bola-de-neve').map(x => x.id), ['b', 'c', 'a']);
});

test('plano de quitação: extra acelera e a parcela da que acabou vai para a próxima', () => {
  const d = [
    { id: 'cartao', saldo: 2000_00, jurosMes: 10, parcela: 300_00 },
    { id: 'loja', saldo: 1000_00, jurosMes: 3, parcela: 150_00 }
  ];
  const sem = planoQuitacao(d, 0);
  const com = planoQuitacao(d, 200_00);
  assert.ok(com.meses < sem.meses);
  assert.ok(com.jurosTotal < sem.jurosTotal);
  assert.equal(com.quitadas[0].id, 'cartao');
  // avalanche paga menos juros que bola de neve
  assert.ok(planoQuitacao(d, 200_00, 'avalanche').jurosTotal <= planoQuitacao(d, 200_00, 'bola-de-neve').jurosTotal);
  // sem dinheiro para os juros: não acaba
  assert.equal(planoQuitacao([{ id: 'x', saldo: 1000_00, jurosMes: 15, parcela: 100_00 }], 0).semFim, true);
});

test('gráfico da dívida: saldo mês a mês e o que já foi anotado', () => {
  const p = planoQuitacao([{ id: 'a', saldo: 1000_00, jurosMes: 0, parcela: 400_00 }], 100_00);
  assert.deepEqual(p.saldos, [1000_00, 500_00, 0]);
  assert.deepEqual([p.meses, p.saldos.length], [2, 3]);
  const juros = planoQuitacao([{ id: 'a', saldo: 1000_00, jurosMes: 10, parcela: 300_00 }]);
  assert.equal(juros.saldos[1], 800_00);
  assert.equal(juros.saldos.at(-1), 0);
  // mês sem anotação repete o anterior; o último é o de hoje
  assert.deepEqual(historicoDaDivida({ id: 'historicoDividas', '2026-09': 900_00, '2026-11': 700_00, '2026-12': 650_00 }, '2026-12', 600_00), { inicio: '2026-09', valores: [900_00, 900_00, 700_00, 600_00] });
  assert.deepEqual(historicoDaDivida({}, '2026-12', 600_00), { inicio: '2026-12', valores: [600_00] });
  assert.deepEqual(historicoDaDivida({ '2026-09': 0, '2026-10': 700_00, '2026-11': 0 }, '2026-12', 600_00), { inicio: '2026-10', valores: [700_00, 0, 600_00] });
  assert.deepEqual(historicoDaDivida({ '2026-01': 900_00 }, '2026-12', 600_00, 3), { inicio: '2026-09', valores: [900_00, 900_00, 900_00, 600_00] });
});

test('para onde foi o dinheiro: partes e comparação com o mesmo dia do mês passado', () => {
  const m = (categoria, valor, data, campos = {}) => ({ tipo: 'saida', conta: 'pf', categoria, valor, data, ...campos });
  const mov = [m('mercado', 300_00, '2026-12-05'), m('moradia', 100_00, '2026-12-10', { conta: 'pj' }), m('mercado', 200_00, '2026-11-05'), m('moradia', 100_00, '2026-11-28'), { tipo: 'retirada', valor: 999_00, data: '2026-12-05' }, { tipo: 'reserva', valor: 5_00, data: '2026-12-05' }];
  const r = paraOndeFoi(mov, '2026-12', 22);
  assert.deepEqual([r.total, r.antes, r.subiu], [400_00, 200_00, { id: 'mercado', valor: 100_00 }]);
  assert.deepEqual(r.categorias, [{ id: 'mercado', valor: 300_00, parte: 0.75 }, { id: 'moradia', valor: 100_00, parte: 0.25 }]);
  assert.equal(paraOndeFoi(mov, '2026-12').antes, 300_00);
  assert.equal(paraOndeFoi(mov, '2026-11').subiu, null);      // não tem mês anterior para comparar
  assert.deepEqual(paraOndeFoi([], '2026-12').categorias, []);
});

test('eixo do gráfico com números redondos', () => {
  for (const max of [1, 87_00, 950_00, 4769_80, 5850_00, 12345_67, 81000_00, 999999_99]) {
    const { topo, passo } = escala(max);
    assert.ok(topo >= max && topo / passo <= 4 && Number.isInteger(Math.round(topo / passo * 1e6) / 1e6), `${max}: ${topo} ${passo}`);
  }
  assert.deepEqual(escala(5850_00), { topo: 6000_00, passo: 2000_00 });
  assert.deepEqual(escala(0), { topo: 100_00, passo: 50_00 });
  assert.deepEqual([curto(0), curto(800_00), curto(2500_00), curto(20000_00)], ['0', '800', '2,5 mil', '20 mil']);
});

test('sugestão de salário PJ → PF', () => {
  const s = sugestaoRetirada({ recebidoPorMes: [5000_00, 0, 4000_00, 6000_00], gastosPJMes: 300_00, das: 86_05 });
  assert.equal(s.media, 5000_00);
  assert.equal(s.poucosDados, false);
  assert.ok(s.valor > 3500_00 && s.valor < 4614_00);
  assert.equal(s.valor % 1000, 0);
  assert.equal(sugestaoRetirada({ recebidoPorMes: [] }).poucosDados, true);
});

test('plano do mês da casa', () => {
  const p = planoDoMes({
    rendaPF: 3000_00,
    contas: [{ valor: 900_00, conta: 'pf' }, { valor: 100_00, essencial: false }, { valor: 50_00, conta: 'pj' }, { valor: 70_00, ativa: false }],
    dividas: [{ saldo: 500_00, parcela: 300_00 }, { saldo: 100_00, parcela: 300_00 }, { saldo: 0, parcela: 99_00 }]
  });
  assert.deepEqual(p, { rendaPF: 3000_00, essenciais: 900_00, outrasContas: 100_00, parcelas: 400_00, diaADia: 0, sobra: 1600_00 });
  assert.equal(planoDoMes({ rendaPF: 1000_00, diaADia: 300_00 }).sobra, 700_00);
  const mov = [
    { tipo: 'saida', conta: 'pf', categoria: 'mercado', valor: 600_00, data: '2026-10-03' },
    { tipo: 'saida', conta: 'pf', categoria: 'mercado', valor: 400_00, data: '2026-11-03' },
    { tipo: 'saida', conta: 'pf', categoria: 'moradia', valor: 900_00, data: '2026-11-10', contaId: 'x' },
    { tipo: 'saida', conta: 'pf', categoria: 'dividas', valor: 300_00, data: '2026-11-12' },
    { tipo: 'saida', conta: 'pj', categoria: 'combustivel', valor: 100_00, data: '2026-11-12' }
  ];
  assert.equal(mediaDiaADia(mov, ['2026-11', '2026-10', '2026-09']), 500_00);
});

test('IR do MEI: 32% isento; até R$ 60 mil tributável não paga', () => {
  const a = estimativaIR({ faturamento: 80000_00, despesas: 10000_00, ano: 2026, ir: IR });
  assert.equal(a.lucro, 70000_00);
  assert.equal(a.isento, 25600_00);
  assert.equal(a.tributavel, 44400_00);
  assert.equal(a.obrigaDeclarar, true);
  assert.equal(a.situacao, 'isento');
  // gastos altos: lucro menor que a parte isenta → tudo isento
  const b = estimativaIR({ faturamento: 50000_00, despesas: 40000_00, ir: IR });
  assert.deepEqual([b.isento, b.tributavel, b.obrigaDeclarar], [10000_00, 0, false]);
  assert.equal(estimativaIR({ faturamento: 81000_00, despesas: 0, outrosRendimentos: 30000_00, ano: 2026, ir: IR }).situacao, 'reducao');
});

test('IR: tabela, redução da Lei 15.270, simplificado × completo com convênio', () => {
  // tributável R$ 81.600: simplificado (desconto de 20%) ainda ganha do convênio de R$ 10.440 + 1 dependente
  const c = estimativaIR({ faturamento: 120000_00, ano: 2026, deducoes: { saude: 10440_00, dependentes: 1 }, ir: IR });
  assert.equal(c.tributavel, 81600_00);
  assert.equal(c.reducao, 630_81);
  assert.equal(c.simplificado, 6416_43);
  assert.equal(c.completo, 7407_78);
  assert.deepEqual([c.melhor, c.imposto, c.situacao], ['simplificado', 6416_43, 'reducao']);
  // antes de 2026 não tem redução; com gasto de saúde alto, o completo compensa
  const d = estimativaIR({ faturamento: 100000_00, ano: 2025, deducoes: { saude: 20000_00, dependentes: 1 }, ir: IR });
  assert.equal(d.reducao, 0);
  assert.equal(d.melhor, 'completo');
  assert.equal(d.imposto, d.completo);
  assert.ok(d.completo < d.simplificado);
});

// ---------- sem MEI (autônomo) ----------
import { inssAutonomoMes, carneLeaoMes, issAutonomoMes, estimativaAutonomo } from '../js/financas.js';
const R26 = { ...FISCAL[2026], ano: 2026 };

test('autônomo: INSS, carnê-leão e ISS do mês', () => {
  assert.equal(inssAutonomoMes(4500_00, 'simplificado', R26), 178_31);
  assert.equal(inssAutonomoMes(0, 'simplificado', R26), 0);
  assert.equal(inssAutonomoMes(6000_00, 'normal', R26), 1200_00);
  assert.equal(inssAutonomoMes(1000_00, 'normal', R26), 324_20);           // mínimo
  assert.equal(inssAutonomoMes(20000_00, 'normal', R26), 1695_11);         // teto
  const cl = R26.autonomo.carneLeao;
  assert.equal(carneLeaoMes({ receita: 4500_00, inss: 178_31, ano: 2026, cl }), 0);   // até R$ 5 mil: redução zera
  assert.equal(carneLeaoMes({ receita: 4500_00, inss: 178_31, ano: 2025, cl }), 200_39);   // exemplo da Receita (desconto simplificado)
  assert.equal(carneLeaoMes({ receita: 5000_00, ano: 2026, cl }), 0);
  assert.equal(carneLeaoMes({ receita: 4770_00, inss: 178_31, dependentes: 1, ano: 2026, cl }), 0);
  assert.equal(carneLeaoMes({ receita: 6000_00, inss: 1200_00, ano: 2026, cl }), 231_52);
  assert.equal(issAutonomoMes(4500_00, { modo: 'porcento', porcento: 0.03 }), 135_00);
  assert.equal(issAutonomoMes(4500_00, { modo: 'fixo', fixoAno: 600_00 }), 50_00);
  assert.equal(issAutonomoMes(4500_00, { modo: 'nao' }), 0);
});

test('autônomo: ano inteiro e gasto que passa para o mês seguinte', () => {
  const e = estimativaAutonomo({ receitas: Array(12).fill(4500_00), meses: 12, iss: { modo: 'porcento', porcento: 0.03 }, ano: 2026, r: R26 });
  assert.equal(e.faturamento, 54000_00);
  assert.equal(e.inss, 12 * 178_31);
  assert.equal(e.carneLeao, 0);
  assert.equal(e.iss, 1620_00);
  assert.equal(e.ir.imposto, 0);
  assert.equal(e.total, 12 * 178_31 + 1620_00);
  assert.equal(e.acerto, 0);
  const g = estimativaAutonomo({ receitas: [1000_00, 4000_00], despesas: [3000_00, 0], meses: 2, iss: { modo: 'nao' }, ano: 2026, r: R26 });
  assert.deepEqual(g.meses.map(m => m.livroCaixa), [1000_00, 2000_00]);
  assert.equal(g.livroCaixa, 3000_00);
});

// ---------- virar ME ----------
import { aliquotaEfetiva, custoME, custoExcesso } from '../js/financas.js';
import { situacaoExcesso } from '../js/calculos.js';

test('ME: alíquota efetiva do Anexo IV e custo do ano', () => {
  const t = R26.me.anexoIV;
  assert.equal(aliquotaEfetiva(120000_00, t), 0.045);
  assert.equal(aliquotaEfetiva(240000_00, t), (240000_00 * 0.09 - 8100_00) / 240000_00);   // 5,625%
  const c = custoME({ faturamento: 120000_00, r: R26 });
  assert.equal(c.das, 5400_00);
  assert.equal(c.cpp, 324_20 * 12);
  assert.equal(c.inssSocio, 178_31 * 12);
  assert.equal(c.irProLabore, 0);
  assert.equal(c.contador, 4800_00);
  assert.equal(c.total, 5400_00 + 324_20 * 12 + 178_31 * 12 + 4800_00);
});

test('passou do limite do MEI: até 20% e acima de 20%', () => {
  const mes = (v) => Array(12).fill(v);
  const dentro = situacaoExcesso(mes(6000_00), 81000_00);
  assert.equal(dentro.caso, 'dentro');
  assert.equal(dentro.falta, 9000_00);
  const a = situacaoExcesso(mes(7500_00), 81000_00);        // 90 mil
  assert.equal(a.caso, 'ate20');
  assert.equal(a.excesso, 9000_00);
  assert.equal(a.mesPassou, 11);                            // 82,5 mil em novembro
  assert.equal(custoExcesso({ situacao: a, r: R26 }), 405_00);
  const g = situacaoExcesso(mes(10000_00), 81000_00);       // 120 mil
  assert.equal(g.caso, 'acima20');
  assert.equal(g.mesPassou, 10);                            // passou de 97,2 mil em outubro
  assert.equal(custoExcesso({ situacao: g, dasMEIPagos: 12 * 86_05, r: R26 }), 5400_00 - 12 * 86_05);
});
