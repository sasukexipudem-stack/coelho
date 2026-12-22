import { test } from 'node:test';
import assert from 'node:assert/strict';
import { entradaPorEtapa, totalOrcamento, valorEtapa, diasDaEquipe } from '../js/calculos.js';
import { aprovarExtra, desfazerExtra, extrasDaObra, extrasDaEtapa, diasSemExtra, podeTerExtra } from '../js/extra.js';
import { contaDaObra } from '../js/lucro.js';
import { duracaoObra } from '../js/agenda.js';

const item = (valor, dias = 3) => ({ id: 'i' + valor, tipo: 'empreitada', descricao: 'Serviço', quantidade: 1, precoUnit: valor, dias });
const etapa = (id, valor, extra = {}) => ({ id, nome: 'Etapa ' + id, itens: [item(valor)], diasEstimados: 3, deslocamento: 50_00, equipe: 'eu', parceiroId: null, diasParceiro: [], situacao: 'aberta', ...extra });
const obra = (etapas, extra = {}) => ({ id: 'o', numero: 1, situacao: 'andamento', deslocamentoModo: 'embutido', entrada: { valor: 1000_00 }, etapas, extras: [{ id: 'x', descricao: 'Trocar o portão', valor: 600_00, dias: 2, situacao: 'enviado' }], ...extra });
const aprovar = (orc, etapaId) => aprovarExtra(orc, 'x', { etapaId, nova: { id: 'nova', nome: 'Trocar o portão', situacao: 'aberta', equipe: 'eu', diasParceiro: [] }, idItem: 'ix', agora: 'agora' });
const soma = (l) => l.reduce((s, v) => s + v, 0);

test('entrada dividida pelo valor das etapas, com a sobra dos centavos na última', () => {
  const o = obra([etapa('a', 950_00), etapa('b', 1950_00), etapa('c', 950_00)], { entrada: { valor: 100_01 } });
  const p = entradaPorEtapa(o);
  assert.deepEqual(p, [25_00, 50_01, 25_00]);
  assert.equal(soma(p), 100_01);
  assert.deepEqual(entradaPorEtapa({ ...o, entrada: null }), [0, 0, 0]);
  assert.deepEqual(entradaPorEtapa({ ...o, etapas: [] }), []);
});

test('o extra não muda a divisão da entrada, mesmo com etapa já cobrada', () => {
  const o = obra([etapa('a', 2950_00, { situacao: 'cobrada' }), etapa('b', 950_00)]);
  const antes = entradaPorEtapa(o);
  aprovar(o, 'b');
  assert.deepEqual(entradaPorEtapa(o), antes);
  const p = obra([etapa('a', 2950_00, { situacao: 'cobrada' }), etapa('b', 950_00)], { entrada: { valor: 1000_01 } });
  aprovar(p, 'nova');
  assert.equal(p.etapas.length, 3);
  assert.deepEqual(entradaPorEtapa(p), [750_01, 250_00, 0]);   // nada na etapa do extra, nem os centavos
  assert.equal(soma(entradaPorEtapa(p)), 1000_01);
});

test('junto com a etapa: o total sobe exatamente o valor combinado e os dias aumentam', () => {
  const o = obra([etapa('a', 950_00), etapa('b', 950_00)]);
  const antes = totalOrcamento(o);
  const e = aprovar(o, 'b');
  assert.equal(e.id, 'b');
  assert.equal(totalOrcamento(o) - antes, 600_00);
  assert.equal(e.diasEstimados, 5);
  assert.equal(diasDaEquipe(e).diasEu, 5);
  assert.equal(diasSemExtra(e), 3);   // o transporte continua o de antes
  assert.deepEqual(extrasDaEtapa(e), [{ descricao: 'Trocar o portão', valor: 600_00 }]);
  assert.equal(o.extras[0].situacao, 'aprovado');
  assert.equal(extrasDaObra(o)[0].etapaNome, 'Etapa b');
  assert.ok(desfazerExtra(o, 'x'));
  assert.equal(totalOrcamento(o), antes);
  assert.equal(o.etapas[1].diasEstimados, 3);
  assert.equal(o.extras[0].situacao, 'enviado');
});

test('aprovar de novo (toque duplo ou volta pela seta do celular) não soma outra vez', () => {
  const o = obra([etapa('a', 950_00), etapa('b', 950_00)]);
  aprovar(o, 'b');
  const total = totalOrcamento(o);
  assert.equal(aprovar(o, 'a').id, 'b');
  assert.equal(aprovar(o, 'nova').id, 'b');
  assert.deepEqual([totalOrcamento(o), o.etapas.length, o.etapas[1].diasEstimados], [total, 2, 5]);
});

test('dias a mais valem para quem está na etapa', () => {
  const dias = (e) => { const d = diasDaEquipe(e); return [e.diasEstimados, d.diasEu, d.diasParceiro, d.diasAjudante]; };
  const com = (extra) => { const o = obra([etapa('a', 950_00, extra)]); aprovar(o, 'a'); return o; };
  assert.deepEqual(dias(com({}).etapas[0]), [5, 5, 0, 0]);
  assert.deepEqual(dias(com({ equipe: 'juntos', parceiroId: 'p' }).etapas[0]), [5, 5, 5, 0]);
  assert.deepEqual(dias(com({ equipe: 'parceiro', parceiroId: 'p' }).etapas[0]), [5, 0, 5, 5]);
  assert.deepEqual(dias(com({ equipe: 'juntos', parceiroId: 'p', diasAjustados: true, diasEu: 1, diasParceiroEstimados: 3 }).etapas[0]), [5, 3, 5, 0]);
  const velha = com({ equipe: undefined, parceiroId: 'p', diasParceiroEstimados: 2 });   // etapa de versão antiga
  assert.deepEqual(dias(velha.etapas[0]), [5, 5, 4, 0]);
  desfazerExtra(velha, 'x');
  assert.deepEqual(dias(velha.etapas[0]), [3, 3, 2, 0]);
});

test('obra terminada: abre uma etapa nova, volta a andar e desfaz direito', () => {
  const o = obra([etapa('a', 950_00, { situacao: 'cobrada', divisao: { valorEtapa: 1000_00, parteParceiro: 0 } })], { situacao: 'concluido', diasTrabalhados: 4 });
  const e = aprovar(o, null);
  assert.deepEqual([e.id, e.extra, e.deslocamento, o.situacao, o.diasTrabalhados], ['nova', true, 0, 'andamento', 6]);
  assert.equal(valorEtapa(e, 'embutido'), 600_00);
  assert.equal(duracaoObra(o), 5);
  const c = contaDaObra({ orc: o, config: { diaria: 200_00, transporte: {} } });
  assert.deepEqual([c.maoDeObra, c.dias], [1600_00, 5]);
  assert.ok(desfazerExtra(o, 'x'));
  assert.deepEqual([o.etapas.length, o.situacao, o.diasTrabalhados], [1, 'concluido', 4]);
});

test('etapa cobrada não recebe extra nem deixa tirar', () => {
  const o = obra([etapa('a', 950_00, { situacao: 'cobrada' }), etapa('b', 950_00)]);
  assert.equal(aprovar(o, 'a').id, 'nova');   // pediu numa etapa já cobrada: vai para uma nova
  o.etapas.at(-1).situacao = 'cobrada';
  assert.equal(desfazerExtra(o, 'x'), false);
  assert.equal(extrasDaObra(o)[0].cobrada, true);
  assert.equal(desfazerExtra(o, 'não existe'), false);
});

test('serviço mudado ou tirado direto na etapa vale mais que o pedido', () => {
  const o = obra([etapa('a', 950_00)], { situacao: 'aprovado' });
  aprovar(o, 'a');
  o.etapas[0].itens.at(-1).precoUnit = 700_00;
  assert.equal(extrasDaObra(o)[0].valor, 700_00);
  o.etapas[0].itens.pop();
  assert.deepEqual(extrasDaObra(o), []);
  assert.deepEqual(extrasDaObra({ etapas: [] }), []);
  assert.deepEqual(['rascunho', 'enviado', 'aprovado', 'andamento', 'concluido', 'recusado'].filter(situacao => podeTerExtra({ situacao })), ['aprovado', 'andamento', 'concluido']);
});
