import { test } from 'node:test';
import assert from 'node:assert/strict';
import { contaDoCliente, chaveNome, linkTelefone, linkMapa } from '../js/clientes.js';

const maria = { id: 'c1', nome: 'Maria Souza' };
const orc = (id, situacao, extra = {}) => ({ id, clienteId: 'c1', situacao, criadoEm: '2026-10-01T12:00:00Z', entrada: { valor: 0, recebimentoId: null }, etapas: [], ...extra });
const rec = (id, situacao, valor, extra = {}) => ({ id, situacao, valor, orcamentoId: null, origem: 'proprio', data: situacao === 'recebido' ? '2026-11-10' : null, ...extra });

test('soma o que pagou e o que deve, só das obras deste cliente', () => {
  const orcs = [orc('o1', 'andamento'), orc('o2', 'concluido'), { ...orc('o3', 'andamento'), clienteId: 'outro' }];
  const recs = [rec('a', 'recebido', 800_00, { orcamentoId: 'o1' }), rec('b', 'a-receber', 1200_00, { orcamentoId: 'o1' }),
    rec('c', 'recebido', 500_00, { orcamentoId: 'o2', data: '2026-12-01' }), rec('d', 'recebido', 999_00, { orcamentoId: 'o3' })];
  const c = contaDoCliente(maria, orcs, recs);
  assert.equal(c.pagou, 1300_00);
  assert.equal(c.deve, 1200_00);
  assert.equal(c.obras.length, 2);
  assert.equal(c.emObra, 1);
  assert.deepEqual(c.pagamentos.map(r => r.id), ['c', 'a']);
  assert.equal(c.ultimo, '2026-12-01');
});

test('entrada combinada e não recebida conta como devida; recebida ou de obra não aprovada, não', () => {
  const entrada = (recebimentoId) => ({ entrada: { valor: 1000_00, recebimentoId } });
  assert.equal(contaDoCliente(maria, [orc('o1', 'aprovado', entrada(null))], []).deve, 1000_00);
  assert.equal(contaDoCliente(maria, [orc('o1', 'enviado', entrada(null))], []).deve, 0);
  const paga = contaDoCliente(maria, [orc('o1', 'andamento', entrada('r1'))], [rec('r1', 'recebido', 1000_00, { orcamentoId: 'o1' })]);
  assert.deepEqual([paga.pagou, paga.deve], [1000_00, 0]);
  // desfez o recebimento da entrada: ela está em "a receber", não pode contar duas vezes
  assert.equal(contaDoCliente(maria, [orc('o1', 'andamento', entrada('r1'))], [rec('r1', 'a-receber', 1000_00, { orcamentoId: 'o1' })]).deve, 1000_00);
  // apagou o recebimento: volta a dever a entrada
  assert.equal(contaDoCliente(maria, [orc('o1', 'andamento', entrada('sumiu'))], []).deve, 1000_00);
});

test('serviço sem orçamento entra pelo cliente escolhido ou pelo nome; recibo do parceiro, não', () => {
  const recs = [
    rec('a', 'recebido', 100_00, { tomador: { nome: ' maria  SOUZA ' } }),
    rec('b', 'recebido', 200_00, { clienteId: 'c1', tomador: { nome: 'Dona Maria' } }),
    rec('c', 'recebido', 400_00, { clienteId: 'c9', tomador: { nome: 'Maria Souza' } }),
    rec('d', 'recebido', 800_00, { tomador: { nome: 'Maria Souza' }, origem: 'recibo-parceiro' })];
  assert.equal(contaDoCliente(maria, [], recs).pagou, 300_00);
  assert.equal(contaDoCliente({ id: 'x', nome: '' }, [], [rec('a', 'recebido', 5_00, { tomador: { nome: '' } })]).pagou, 0);
});

test('nome sem acento e sem maiúscula', () => assert.equal(chaveNome('  José  ÁVILA '), 'jose avila'));

test('links de telefone e mapa', () => {
  assert.equal(linkTelefone('(19) 99555-6677'), 'tel:+5519995556677');
  assert.equal(linkTelefone('9955'), '');
  assert.equal(linkTelefone(undefined), '');
  assert.equal(linkMapa('', 'Campinas - SP'), '');
  assert.equal(decodeURIComponent(linkMapa('Rua das Flores, 10', 'Campinas - SP').split('query=')[1]), 'Rua das Flores, 10, Campinas - SP');
  assert.equal(decodeURIComponent(linkMapa('Rua A, 1, campinas', 'Campinas - SP').split('query=')[1]), 'Rua A, 1, campinas');
  assert.equal(decodeURIComponent(linkMapa('Rua A, 1', '').split('query=')[1]), 'Rua A, 1');
});
