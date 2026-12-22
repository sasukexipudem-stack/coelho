import test from 'node:test';
import assert from 'node:assert/strict';
import { pascoa, feriado, situacaoDoDia, diasDeTrabalho, diasEntre, duracaoEtapa, duracaoObra, agendaObra, montarAgenda, proximaVaga } from '../js/agenda.js';

const etapa = (nome, dias, x = {}) => ({ id: nome, nome, diasEstimados: dias, situacao: 'aberta', equipe: 'eu', diasParceiro: [], ...x });
const obra = (id, inicio, etapas, x = {}) => ({ id, inicio, situacao: 'andamento', etapas, ...x });
const datas = (e) => [e.inicio, e.fim];
// janeiro de 2027: dia 1 é sexta (feriado); 4, 11, 18 e 25 são segundas

test('Páscoa e feriados nacionais', () => {
  assert.deepEqual([2024, 2025, 2026, 2027, 2038].map(pascoa), ['2024-03-31', '2025-04-20', '2026-04-05', '2027-03-28', '2038-04-25']);
  assert.equal(feriado('2026-04-03'), 'Sexta-feira Santa');
  assert.equal(feriado('2026-12-25'), 'Natal');
  assert.equal(feriado('2026-11-20'), 'Consciência Negra');
  assert.equal(feriado('2026-12-24'), '');
});

test('dia de trabalho: domingo, sábado, feriado, folga e dia extra', () => {
  const t = (d, r) => situacaoDoDia(d, r).trabalha;
  assert.equal(t('2027-01-04'), true);
  assert.equal(t('2027-01-01'), false);
  assert.equal(t('2027-01-02'), false);
  assert.equal(t('2027-01-02', { sabado: true }), true);
  assert.equal(t('2027-01-03', { sabado: true }), false);
  assert.equal(t('2027-01-03', { extras: ['2027-01-03'] }), true);
  assert.deepEqual(situacaoDoDia('2027-01-04', { folgas: [{ dia: '2027-01-04', motivo: 'Chuva' }] }), { trabalha: false, motivo: 'Chuva', folga: true });
  assert.deepEqual(diasDeTrabalho('2026-12-31', 3, {}), ['2026-12-31', '2027-01-04', '2027-01-05']);
  assert.deepEqual(diasDeTrabalho('2026-12-31', 3, { sabado: true }), ['2026-12-31', '2027-01-02', '2027-01-04']);
  assert.deepEqual(diasEntre('2027-01-08', '2027-01-12', {}), ['2027-01-08', '2027-01-11', '2027-01-12']);
  assert.deepEqual(diasEntre('2027-01-12', '2027-01-08', {}), []);
});

test('duração: arredonda para cima, no mínimo 1, e olha quem fica mais dias', () => {
  assert.equal(duracaoEtapa(etapa('a', 0)), 1);
  assert.equal(duracaoEtapa(etapa('a', 2.5)), 3);
  assert.equal(duracaoEtapa(etapa('a', 4, { equipe: 'juntos', parceiroId: 'p', diasAjustados: true, diasEu: 2, diasParceiroEstimados: 6 })), 6);
  assert.equal(duracaoObra({ etapas: [etapa('a', 2.5), etapa('b', 0)] }), 4);
});

test('etapas uma depois da outra, pulando fim de semana', () => {
  const a = agendaObra(obra('x', '2027-01-06', [etapa('a', 3), etapa('b', 4)]), { hoje: '2027-01-05' });
  assert.deepEqual(a.etapas.map(datas), [['2027-01-06', '2027-01-08'], ['2027-01-11', '2027-01-14']]);
  assert.deepEqual([a.inicio, a.fim, a.passou], ['2027-01-06', '2027-01-14', 0]);
  assert.equal(agendaObra(obra('x', null, []), { hoje: '2027-01-05' }), null);
});

test('chuva empurra o resto da obra um dia', () => {
  const o = obra('x', '2027-01-06', [etapa('a', 3), etapa('b', 4)]);
  const a = agendaObra(o, { hoje: '2027-01-07', regras: { folgas: [{ dia: '2027-01-07', motivo: 'Chuva' }] } });
  assert.deepEqual(a.etapas.map(datas), [['2027-01-06', '2027-01-11'], ['2027-01-12', '2027-01-15']]);
});

test('etapa aberta que passou do previsto vai até hoje e empurra a próxima', () => {
  const o = obra('x', '2027-01-04', [etapa('a', 2), etapa('b', 2)]);
  const a = agendaObra(o, { hoje: '2027-01-08' });
  assert.deepEqual(a.etapas.map(datas), [['2027-01-04', '2027-01-08'], ['2027-01-11', '2027-01-12']]);
  assert.equal(a.passou, 3);
  // no último dia previsto ainda não passou
  assert.equal(agendaObra(o, { hoje: '2027-01-05' }).passou, 0);
  // hoje é domingo: conta até sexta, a próxima começa segunda
  assert.deepEqual(agendaObra(o, { hoje: '2027-01-10' }).etapas.map(datas), [['2027-01-04', '2027-01-08'], ['2027-01-11', '2027-01-12']]);
});

test('etapa cobrada termina no dia da cobrança, antes ou depois do previsto', () => {
  const cobrada = (dia) => etapa('a', 5, { situacao: 'cobrada', cobradaEm: dia + 'T12:00:00Z' });
  const f = (dia) => agendaObra(obra('x', '2027-01-04', [cobrada(dia), etapa('b', 2)]), { hoje: '2027-01-05' }).etapas.map(datas);
  assert.deepEqual(f('2027-01-05'), [['2027-01-04', '2027-01-05'], ['2027-01-06', '2027-01-07']]);
  assert.deepEqual(f('2027-01-12'), [['2027-01-04', '2027-01-12'], ['2027-01-13', '2027-01-14']]);
  // cobrada antes do início marcado: não ocupa dia nenhum
  assert.deepEqual(f('2026-12-20'), [[null, null], ['2027-01-04', '2027-01-05']]);
});

test('datas que batem: agrupa os dias seguidos e diz de quem é', () => {
  const orcs = [obra('m', '2027-01-04', [etapa('a', 6)]), obra('p', '2027-01-08', [etapa('b', 5)]), obra('sem', null, [etapa('c', 1)], { situacao: 'aprovado' }), obra('env', '2027-01-04', [etapa('d', 9)], { situacao: 'enviado' })];
  const a = montarAgenda(orcs, { hoje: '2027-01-04' });
  assert.deepEqual(a.conflitos.map(c => [c.de, c.ate, c.dias, c.quem, c.orcs.map(o => o.id)]), [['2027-01-08', '2027-01-11', 2, 'eu', ['m', 'p']]]);
  assert.deepEqual(a.semData.map(o => o.id), ['sem']);
  assert.deepEqual(montarAgenda([orcs[2], obra('andando', null, [etapa('z', 1)])], { hoje: '2027-01-04' }).semData.map(o => o.id), ['andando', 'sem']);
  assert.deepEqual(a.obras.map(o => o.orc.id), ['m', 'p']);
  // aberta depois do prazo: ainda ocupa hoje · cobrada: o que já passou não é avisado
  assert.deepEqual(montarAgenda(orcs, { hoje: '2027-01-12' }).conflitos.map(c => [c.de, c.ate]), [['2027-01-12', '2027-01-12']]);
  Object.assign(orcs[0].etapas[0], { situacao: 'cobrada', cobradaEm: '2027-01-11T12:00:00Z' });
  assert.deepEqual(montarAgenda(orcs, { hoje: '2027-01-12' }).conflitos, []);
});

test('obra tocada só pelo parceiro não ocupa você, mas pode bater para ele', () => {
  const dele = (id, dia) => obra(id, dia, [etapa('a', 3, { equipe: 'parceiro', parceiroId: 'carlos' })]);
  const a = montarAgenda([dele('x', '2027-01-04'), obra('minha', '2027-01-04', [etapa('b', 3)])], { hoje: '2027-01-04' });
  assert.deepEqual(a.conflitos, []);
  assert.deepEqual(a.porDia.get('2027-01-04').obras.map(o => o.eu), [false, true]);
  const b = montarAgenda([dele('x', '2027-01-04'), dele('y', '2027-01-06')], { hoje: '2027-01-04' });
  assert.deepEqual(b.conflitos.map(c => [c.quem, c.de]), [['carlos', '2027-01-06']]);
  assert.equal(b.ocupado.size, 0);
});

test('quem não fica a etapa toda ocupa só os primeiros dias', () => {
  const o = obra('x', '2027-01-04', [etapa('a', 5, { equipe: 'juntos', parceiroId: 'c', diasAjustados: true, diasEu: 2, diasParceiroEstimados: 5 })]);
  assert.deepEqual([...montarAgenda([o], { hoje: '2027-01-04' }).ocupado], ['2027-01-04', '2027-01-05']);
});

test('compromisso do dia todo bate com obra; com hora marcada não', () => {
  const o = [obra('x', '2027-01-04', [etapa('a', 3)])];
  const c = (x) => montarAgenda(o, { hoje: '2027-01-04', compromissos: [{ id: 'c', dia: '2027-01-05', texto: 'Médico', ...x }] });
  assert.equal(c({ hora: '08:00' }).conflitos.length, 0);
  assert.deepEqual(c({ diaTodo: true }).conflitos.map(x => [x.de, x.compromissos[0].texto]), [['2027-01-05', 'Médico']]);
  assert.equal(c({ hora: '08:00' }).porDia.get('2027-01-05').compromissos.length, 1);
});

test('próxima vaga: dias seguidos livres, pulando fim de semana', () => {
  const { ocupado } = montarAgenda([obra('x', '2027-01-04', [etapa('a', 3)]), obra('y', '2027-01-12', [etapa('b', 2)])], { hoje: '2027-01-04' });
  const vaga = (n, desde = '2027-01-04') => proximaVaga({ ocupado, desde, n });
  assert.equal(vaga(1), '2027-01-07');
  assert.equal(vaga(3), '2027-01-07');            // 7, 8 e 11
  assert.equal(vaga(4), '2027-01-14');
  assert.equal(proximaVaga({ ocupado: new Set(), desde: '2027-01-02', n: 1 }), '2027-01-04');
});
