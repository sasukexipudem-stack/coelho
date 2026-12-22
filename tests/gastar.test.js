import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ateQuando, saldoAgora, gastoDoDia, oQueVence, podeGastar } from '../js/gastar.js';

const HOJE = '2026-12-22';
const saldo = { valor: 1000_00, dia: HOJE, quando: '2026-12-22T10:00:00.000Z' };
const depois = '2026-12-22T11:00:00.000Z', antes = '2026-12-22T09:00:00.000Z';

test('até quando o dinheiro precisa durar', () => {
  assert.equal(ateQuando({ hoje: HOJE, diaSalario: 5 }), '2027-01-04');
  assert.equal(ateQuando({ hoje: '2026-12-03', diaSalario: 5 }), '2026-12-04');
  assert.equal(ateQuando({ hoje: '2026-12-05', diaSalario: 5 }), '2027-01-04');   // no dia do salário já conta até o próximo
  assert.equal(ateQuando({ hoje: '2026-12-04', diaSalario: 5 }), '2026-12-04');   // véspera: só hoje
  assert.equal(ateQuando({ hoje: '2026-12-10' }), '2026-12-31');
  assert.equal(ateQuando({ hoje: '2026-12-27' }), '2027-01-31');                  // fim do mês perto demais
});

test('saldo de hoje: só o que foi lançado na conta pessoal depois de informar', () => {
  const m = (campos) => ({ tipo: 'saida', conta: 'pf', valor: 50_00, data: HOJE, criadoEm: depois, ...campos });
  assert.equal(saldoAgora({ saldo, hoje: HOJE, movimentos: [m()] }), 950_00);
  assert.equal(saldoAgora({ saldo, hoje: HOJE, movimentos: [m({ criadoEm: antes })] }), 1000_00);            // já estava fora do saldo
  assert.equal(saldoAgora({ saldo, hoje: HOJE, movimentos: [m({ data: '2026-12-20' })] }), 1000_00);         // gasto antigo, lançado agora
  assert.equal(saldoAgora({ saldo, hoje: HOJE, movimentos: [m({ data: '2026-12-25' })] }), 1000_00);         // ainda não chegou o dia
  assert.equal(saldoAgora({ saldo, hoje: '2026-12-25', movimentos: [m({ data: '2026-12-25', criadoEm: antes })] }), 950_00);
  assert.equal(saldoAgora({ saldo, hoje: HOJE, movimentos: [m({ conta: 'pj' }), m({ tipo: 'entrada' }), m({ tipo: 'retirada', valor: 300_00 })] }), 1350_00);
  // guardar da conta pessoal sai; usar a reserva entra; guardar da empresa não mexe
  assert.equal(saldoAgora({ saldo, hoje: HOJE, movimentos: [m({ tipo: 'reserva', sentido: 'guardar' })] }), 950_00);
  assert.equal(saldoAgora({ saldo, hoje: HOJE, movimentos: [m({ tipo: 'reserva', sentido: 'tirar' })] }), 1050_00);
  assert.equal(saldoAgora({ saldo, hoje: HOJE, movimentos: [m({ tipo: 'reserva', sentido: 'guardar', conta: 'pj' })] }), 1000_00);
});

test('gasto do dia a dia não conta aluguel, parcela, DAS nem empresa', () => {
  const m = (campos) => ({ tipo: 'saida', conta: 'pf', categoria: 'mercado', valor: 10_00, data: HOJE, ...campos });
  assert.equal(gastoDoDia([m(), m({ contaId: 'x' }), m({ categoria: 'dividas' }), m({ categoria: 'das' }), m({ conta: 'pj' }), m({ tipo: 'entrada' }), m({ data: '2026-12-21' })], HOJE), 10_00);
});

test('o que vence: atrasadas do mês, as do começo do mês que vem e o DAS menos o separado', () => {
  const contas = [
    { id: 'aluguel', nome: 'Aluguel', valor: 950_00, dia: 10 },
    { id: 'net', nome: 'Internet', valor: 120_00, dia: 25 },
    { id: 'van', nome: 'Van', valor: 220_00, dia: 2 },
    { id: 'luz', nome: 'Luz', valor: 160_00, dia: 15 },
    { id: 'parada', nome: 'x', valor: 1_00, dia: 25, ativa: false },
    { id: 'pj', nome: 'x', valor: 1_00, dia: 25, conta: 'pj' },
    { id: 'das', nome: 'DAS', valor: 81_00, dia: 20, categoria: 'das' }
  ];
  const movimentos = [{ contaId: 'luz', data: '2026-12-15' }, { contaId: 'van', data: '2026-12-02' }];
  const obrigacoes = [
    { tipo: 'das', ref: '2026-10', prazo: '2026-11-20', valor: 80_90, situacao: 'feito' },
    { tipo: 'das', ref: '2026-11', prazo: '2026-12-20', valor: 80_90, situacao: 'atrasado' },
    { tipo: 'relatorio', ref: '2026-11', prazo: '2026-12-20', situacao: 'aberto' },
    { tipo: 'das', ref: '2026-12', prazo: '2027-01-20', valor: 80_90, situacao: 'futuro' }
  ];
  const l = oQueVence({ hoje: HOJE, ate: '2027-01-04', contas, movimentos, obrigacoes, separado: { '2026-11': 50_00 } });
  assert.deepEqual(l.map(x => [x.id, x.valor, x.vence]), [
    ['aluguel', 950_00, '2026-12-10'], ['2026-11', 30_90, '2026-12-20'], ['net', 120_00, '2026-12-25'], ['van', 220_00, '2027-01-02']]);
  // sem MEI, a conta fixa "DAS" vale como qualquer outra
  assert.ok(oQueVence({ hoje: HOJE, ate: '2027-01-04', contas, movimentos }).some(x => x.id === 'das'));
});

test('o que vence: parcelas, no máximo o saldo da dívida', () => {
  const dividas = [
    { id: 'cartao', credor: 'Cartão', saldo: 500_00, parcela: 400_00, dia: 28, criadaEm: '2026-10-01' },
    { id: 'nova', credor: 'Loja', saldo: 900_00, parcela: 100_00, dia: 8, criadaEm: '2026-12-20' },      // venceu antes de cadastrar
    { id: 'atrasada', credor: 'Banco', saldo: 900_00, parcela: 70_00, dia: 8, criadaEm: '2026-12-20', atrasada: true },
    { id: 'paga', credor: 'x', saldo: 900_00, parcela: 90_00, dia: 27, criadaEm: '2026-10-01' },
    { id: 'semParcela', credor: 'Cunhado', saldo: 1500_00, parcela: 0, dia: 30 }
  ];
  const l = oQueVence({ hoje: HOJE, ate: '2027-01-31', dividas, movimentos: [{ dividaId: 'paga', data: '2026-12-21' }] });
  assert.deepEqual(l.map(x => [x.id, x.valor, x.vence]), [
    ['atrasada', 70_00, '2026-12-08'], ['cartao', 400_00, '2026-12-28'], ['nova', 100_00, '2027-01-08'], ['atrasada', 70_00, '2027-01-08'],
    ['paga', 90_00, '2027-01-27'], ['cartao', 100_00, '2027-01-28']]);
});

test('posso gastar hoje: divide pelos dias e desconta o que já gastou', () => {
  const contas = [{ id: 'net', nome: 'Internet', valor: 300_00, dia: 25 }];
  const a = podeGastar({ hoje: HOJE, saldo, diaSalario: 5, contas });
  assert.deepEqual([a.ate, a.dias, a.tem, a.preso, a.livre, a.porDia, a.valor, a.falta], ['2027-01-04', 14, 1000_00, 300_00, 700_00, 50_00, 50_00, 0]);
  const gasto = (v) => [{ tipo: 'saida', conta: 'pf', categoria: 'mercado', valor: v, data: HOJE, criadoEm: depois }];
  const b = podeGastar({ hoje: HOJE, saldo, diaSalario: 5, contas, movimentos: gasto(20_00) });
  assert.deepEqual([b.porDia, b.valor], [50_00, 30_00]);
  const c = podeGastar({ hoje: HOJE, saldo, diaSalario: 5, contas, movimentos: gasto(180_00) });
  assert.deepEqual([c.porDia, c.valor, c.falta], [50_00, 0, 0]);
  // no dia seguinte a parte diminui
  assert.equal(podeGastar({ hoje: '2026-12-23', saldo, diaSalario: 5, contas, movimentos: gasto(180_00) }).porDia, 40_00);
  // não dá nem para as contas
  const d = podeGastar({ hoje: HOJE, saldo: { ...saldo, valor: 200_00 }, diaSalario: 5, contas });
  assert.deepEqual([d.valor, d.falta], [0, 100_00]);
  // a pessoa escolheu o dia; dia escolhido que já passou não vale mais
  assert.equal(podeGastar({ hoje: HOJE, saldo: { ...saldo, ate: '2026-12-31' }, diaSalario: 5 }).dias, 10);
  assert.equal(podeGastar({ hoje: HOJE, saldo: { ...saldo, ate: '2026-12-20' }, diaSalario: 5 }).ate, '2027-01-04');
});
