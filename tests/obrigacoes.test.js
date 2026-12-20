// Prazos do MEI: DAS e relatório (dia 20), DASN (31/05), notas pendentes e agenda dos lembretes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  diasAte, somarMeses, situacaoPrazo, listarObrigacoes, obrigacoesUrgentes, notasPendentes,
  agendaLembretes, descricaoNota, valorParaSite
} from '../js/obrigacoes.js';
import { regrasDoAno } from '../js/calculos.js';
import { FISCAL } from '../config-fiscal.js';

const regrasDe = (ano) => regrasDoAno(ano, FISCAL);

test('contas de data', () => {
  assert.equal(diasAte('2026-12-19', '2026-12-20'), 1);
  assert.equal(diasAte('2026-12-21', '2026-12-20'), -1);
  assert.equal(somarMeses('2026-12', 1), '2027-01');
  assert.equal(somarMeses('2027-01', -1), '2026-12');
});

test('situação do prazo', () => {
  assert.equal(situacaoPrazo('2026-12-20', '2026-12-19', false), 'urgente');
  assert.equal(situacaoPrazo('2026-12-20', '2026-12-21', false), 'atrasado');
  assert.equal(situacaoPrazo('2026-12-20', '2026-12-02', false), 'aberto');
  assert.equal(situacaoPrazo('2027-01-20', '2026-12-19', false), 'futuro');
  assert.equal(situacaoPrazo('2026-12-20', '2026-12-25', true), 'feito');
});

test('DAS e relatório do mês: vencem dia 20 e são do mês anterior', () => {
  const lista = listarObrigacoes({ hoje: '2026-12-19', abertura: '2024-05-02', desde: '2026-12', regrasDe });
  const das = lista.find(o => o.id === 'das-2026-11');
  assert.equal(das.prazo, '2026-12-20');
  assert.equal(das.situacao, 'urgente');
  assert.equal(das.valor, 86_05);
  assert.equal(das.titulo, 'Pagar o DAS de novembro');
  assert.ok(lista.find(o => o.id === 'relatorio-2026-11'));
  // o próximo (competência dezembro, vence 20/01/2027) aparece como futuro, com o DAS de 2026
  const prox = lista.find(o => o.id === 'das-2026-12');
  assert.equal(prox.situacao, 'futuro');
  assert.equal(prox.prazo, '2027-01-20');
  // antes de "desde" não aparece nada
  assert.equal(lista.some(o => o.ref === '2026-10'), false);
});

test('atrasado, feito e abertura do MEI', () => {
  const feitos = new Set(['das-2026-10', 'relatorio-2026-10']);
  const lista = listarObrigacoes({ hoje: '2026-12-22', abertura: '2024-05-02', desde: '2026-11', feitos, regrasDe });
  assert.equal(lista.find(o => o.id === 'das-2026-10').situacao, 'feito');
  assert.equal(lista.find(o => o.id === 'das-2026-11').situacao, 'atrasado');
  assert.deepEqual(obrigacoesUrgentes(lista).map(o => o.id), ['das-2026-11', 'relatorio-2026-11']);
  // MEI aberto em dezembro: nada de novembro
  const novo = listarObrigacoes({ hoje: '2026-12-22', abertura: '2026-12-03', desde: '2026-11', regrasDe });
  assert.equal(novo.some(o => o.ref === '2026-11'), false);
  assert.ok(novo.find(o => o.id === 'das-2026-12'));
  assert.deepEqual(listarObrigacoes({ hoje: '2026-12-22', abertura: '', desde: '2026-11', regrasDe }), []);
});

test('DASN do ano anterior até 31/05, com o total já somado', () => {
  const lista = listarObrigacoes({ hoje: '2027-05-20', abertura: '2024-05-02', desde: '2027-01', regrasDe, recebidosNoAno: (a) => (a === 2026 ? 60000_00 : 0) });
  const dasn = lista.find(o => o.tipo === 'dasn');
  assert.equal(dasn.id, 'dasn-2026');
  assert.equal(dasn.prazo, '2027-05-31');
  assert.equal(dasn.situacao, 'urgente'); // faltam 11 dias (avisa com 15)
  assert.equal(dasn.valor, 60000_00);
  // começou a usar depois do prazo: não cobra a DASN que já passou
  const tarde = listarObrigacoes({ hoje: '2027-08-01', abertura: '2024-05-02', desde: '2027-07', regrasDe });
  assert.equal(tarde.some(o => o.id === 'dasn-2026'), false);
  assert.equal(tarde.find(o => o.id === 'dasn-2027').situacao, 'futuro'); // a do ano atual aparece como próxima
  // MEI aberto em 2027: não tem DASN de 2026
  const novo = listarObrigacoes({ hoje: '2027-03-01', abertura: '2027-02-10', desde: '2027-02', regrasDe });
  assert.equal(novo.some(o => o.id === 'dasn-2026'), false);
});

test('notas pendentes', () => {
  const lista = [
    { id: 1, situacao: 'recebido', data: '2026-11-10', notaEmitida: false },
    { id: 2, situacao: 'recebido', data: '2026-11-11', notaEmitida: true },
    { id: 3, situacao: 'a-receber', data: null, notaEmitida: false },
    { id: 4, situacao: 'recebido', data: '2026-11-12', notaEmitida: false, pedeNota: true },  // cliente pediu
    { id: 5, situacao: 'recebido', data: '2027-02-01', notaEmitida: false },                  // PF sem pedir: não precisa
    { id: 6, situacao: 'recebido', data: '2026-11-13', notaEmitida: false, pedeNota: true, notaDispensada: true } // desistiu
  ];
  assert.deepEqual(notasPendentes(lista, regrasDe).map(r => r.id), [4]);
  const obrigatoria = () => ({ notaObrigatoriaPF: true });
  assert.deepEqual(notasPendentes(lista, obrigatoria).map(r => r.id), [1, 4, 6, 5]);
});

test('agenda do lembrete e textos da nota', () => {
  const lista = listarObrigacoes({ hoje: '2026-12-19', abertura: '2024-05-02', desde: '2026-12', regrasDe });
  const ag = agendaLembretes(lista, '2026-12-19');
  assert.equal(ag.find(a => a.id === 'das-2026-11').avisarDe, '2026-12-17');
  assert.ok(ag.find(a => a.id === 'das-2026-12'));
  assert.equal(valorParaSite(264507), '2645,07');
  assert.equal(valorParaSite(5_00), '5,00');
  assert.equal(descricaoNota({ descricao: 'Orçamento Nº 905 — etapa Alvenaria' }, { endereco: 'Rua das Flores, 10' }),
    'Serviços de pedreiro (mão de obra): Orçamento Nº 905 — etapa Alvenaria. Local: Rua das Flores, 10.');
});
