import test from 'node:test';
import assert from 'node:assert/strict';
import { contaDaObra, mediaPorDia, nivelPorDia } from '../js/lucro.js';
import { diaDe } from '../js/formato.js';

const config = { diaria: 250_00, diariaAjudante: 120_00, transporte: { modo: 'carro', precoCombustivel: 6_00, kmPorLitro: 10 } };
const carlos = { id: 'c', nome: 'Carlos', diaria: 200_00 };
const etapa = (valor, dias, x = {}) => ({ id: 'e' + valor, nome: 'x', itens: [{ quantidade: 1, precoUnit: valor }], diasEstimados: dias, deslocamento: 0, equipe: 'eu', parceiroId: null, diasParceiro: [], situacao: 'aberta', ...x });
const obra = (etapas, x = {}) => ({ id: 'o', situacao: 'andamento', deslocamentoModo: 'nao', km: 0, etapas, ...x });
const gasto = (categoria, valor, x = {}) => ({ tipo: 'saida', categoria, valor, orcamentoId: 'o', ...x });
const conta = (orc, x = {}) => contaDaObra({ orc, config, parceiros: [carlos], ...x });

test('só você, sem gasto: sobra dividida pelos dias previstos', () => {
  const c = conta(obra([etapa(3000_00, 10)]));
  assert.deepEqual([c.sobra, c.dias, c.porDia, c.origemDias, c.terminou], [3000_00, 10, 300_00, 'previsto', false]);
});

test('a conta inteira fecha: parceiro, ajudante, transporte, outros e custo fixo', () => {
  const orc = obra([
    etapa(4000_00, 10, { equipe: 'juntos', parceiroId: 'c' }),                                  // Carlos 10 × 200
    etapa(3000_00, 5, { equipe: 'parceiro', parceiroId: 'c', ajudantePagoPor: 'eu' })           // Carlos 5 × 200 + ajudante 5 × 120, você não vai
  ], { km: 25 });
  const c = conta(orc, { custoDia: 15_00, movimentos: [gasto('material', 80_00), gasto('ferramentas', 20_00), gasto('material', 999_00, { orcamentoId: 'outra' }), gasto('material', 999_00, { tipo: 'entrada' })] });
  assert.equal(c.maoDeObra, 7000_00);
  assert.equal(c.parteParceiro, 3000_00);
  assert.deepEqual(c.ajudante, { valor: 600_00, qtd: 0, previsto: true });
  assert.equal(c.dias, 10);
  assert.deepEqual(c.transporte, { valor: 300_00, qtd: 0, previsto: true });                    // 25 km × 2 × 10 dias ÷ 10 km/l × R$ 6
  assert.deepEqual(c.outros, { valor: 100_00, qtd: 2 });
  assert.equal(c.fixo, 150_00);
  assert.equal(c.sobra, 7000_00 - 3000_00 - 600_00 - 300_00 - 100_00 - 150_00);
  assert.equal(c.porDia, 285_00);
});

test('etapa cobrada vale a divisão travada, mesmo se a diária do parceiro mudou ou ele saiu da lista', () => {
  const orc = obra([etapa(4000_00, 10, { equipe: 'juntos', parceiroId: 'c', situacao: 'cobrada', divisao: { valorEtapa: 3500_00, parteParceiro: 1400_00 } })], { situacao: 'concluido' });
  assert.equal(conta(orc).sobra, 2100_00);
  assert.equal(conta(orc, { parceiros: [] }).sobra, 2100_00);
});

test('obra terminada usa o gasto lançado; sem lançamento usa o previsto', () => {
  const orc = obra([etapa(3000_00, 10)], { situacao: 'concluido', km: 25 });
  assert.deepEqual(conta(orc).transporte, { valor: 300_00, qtd: 0, previsto: true });
  assert.deepEqual(conta(orc, { movimentos: [gasto('combustivel', 100_00), gasto('transporte', 20_00)] }).transporte, { valor: 120_00, qtd: 2, previsto: false });
});

test('obra andando usa o maior entre o lançado e o previsto', () => {
  const orc = obra([etapa(3000_00, 10)], { km: 25 });
  assert.deepEqual(conta(orc, { movimentos: [gasto('combustivel', 100_00)] }).transporte, { valor: 300_00, qtd: 1, previsto: true });
  assert.deepEqual(conta(orc, { movimentos: [gasto('combustivel', 350_00)] }).transporte, { valor: 350_00, qtd: 1, previsto: false });
  // ajudante que não estava previsto entra pelo que foi pago
  assert.deepEqual(conta(orc, { movimentos: [gasto('ajudante', 240_00)] }).ajudante, { valor: 240_00, qtd: 1, previsto: false });
});

test('dias: o que você corrigiu vale mais que a agenda, que vale mais que o previsto', () => {
  const orc = (x) => obra([etapa(3000_00, 10)], x);
  assert.deepEqual([conta(orc({}), { diasAgenda: 12 }).dias, conta(orc({}), { diasAgenda: 12 }).porDia], [12, 250_00]);
  const c = conta(orc({ situacao: 'concluido', diasTrabalhados: 8 }), { diasAgenda: 12 });
  assert.deepEqual([c.dias, c.origemDias, c.porDia], [8, 'voce', 375_00]);
  // com a obra andando, a correção antiga não vale
  assert.equal(conta(orc({ diasTrabalhados: 8 }), { diasAgenda: 12 }).dias, 12);
});

test('sem dia seu não tem valor por dia, e obra vazia não quebra', () => {
  const so = conta(obra([etapa(3000_00, 5, { equipe: 'parceiro', parceiroId: 'c', ajudantePagoPor: 'parceiro' })]));
  assert.deepEqual([so.dias, so.porDia, so.sobra], [0, null, 3000_00 - 1000_00 - 600_00]);
  const zero = conta(obra([etapa(3000_00, 5)], { situacao: 'concluido', diasTrabalhados: 0 }));
  assert.deepEqual([zero.dias, zero.porDia], [0, null]);
  assert.equal(conta(obra([])).sobra, 0);
});

test('média pesa pelos dias; nível compara com a diária', () => {
  assert.equal(mediaPorDia([{ sobra: 1000_00, dias: 2 }, { sobra: 2000_00, dias: 8 }, { sobra: 500_00, dias: 0 }]), 300_00);
  assert.equal(mediaPorDia([]), null);
  assert.deepEqual([300_00, 250_00, 200_00, 199_99, -1, null].map(v => nivelPorDia(v, 250_00)), ['bom', 'bom', 'atencao', 'ruim', 'ruim', '']);
  assert.equal(nivelPorDia(100_00, 0), 'bom');
});

test('diaDe: data pura passa direto; instante vira o dia daqui', () => {
  assert.equal(diaDe('2026-12-22'), '2026-12-22');
  assert.equal(diaDe(null), '');
  const tarde = new Date(2026, 11, 22, 22, 30);       // 22h30 no horário do celular
  assert.equal(diaDe(tarde.toISOString()), '2026-12-22');
});
