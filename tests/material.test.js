import test from 'node:test';
import assert from 'node:assert/strict';
import { consumo, listaDeCompras, novoServicoMaterial, tipoDoServico, servicosDoOrcamento, juntarNaLista, repetidosNaLista, colantePorM2, rejuntePorM2, BLOCOS, PECAS, SERVICOS_MATERIAL } from '../js/material.js';

const s = (tipo, area, extra) => ({ ...novoServicoMaterial(tipo, area), ...extra });
const perto = (a, b, folga = 0.005) => assert.ok(Math.abs(a - b) <= Math.abs(b) * folga, `${a} ≠ ${b}`);
const compras = (...l) => Object.fromEntries(listaDeCompras(l).map(x => [x.chave, x.quantidade]));

test('bate com as composições do SINAPI para 1 m²', () => {
  perto(consumo(s('contrapiso', 1, { espessura: 3 })).cimento, 0.0431 * 461.093862 + 0.5);
  perto(consumo(s('contrapiso', 1, { espessura: 4 })).cimento, 0.053 * 461.093862 + 0.5);
  perto(consumo(s('contrapiso', 1, { espessura: 4 })).areiaMedia, 0.053 * 1.366204);
  perto(consumo(s('chapisco', 1)).cimento, 0.0037 * 427.737163);
  perto(consumo(s('chapisco', 1)).areiaGrossa, 0.0037 * 0.950527);
  perto(consumo(s('reboco', 1, { espessura: 1.75 })).cal, 0.0304 * 174.1);
  const p = consumo(s('alvenaria', 1));
  perto(p.pecas[0].valor, 27.0638);
  perto(p.cimento, 0.013953 * 195.86);
});

test('quantidade de blocos confere com a medida da peça (junta de 1 cm e até 9% de quebra)', () => {
  const face = { 'cer-9x19x19': [19, 19], 'cer-9x14x19': [14, 19], 'cer-11x19x19': [19, 19], 'con-9x19x39': [19, 39], 'con-14x19x39': [19, 39], 'mac-5x10x20': [5, 20] };
  for (const [id, b] of Object.entries(BLOCOS)) {
    const [alt, comp] = face[id];
    const semPerda = 1 / ((alt + 1) / 100 * (comp + 1) / 100);
    assert.ok(b.porM2 >= semPerda && b.porM2 <= semPerda * 1.09, `${id}: ${b.porM2} para ${semPerda}`);
  }
});

test('lista de uma obra comum, já no que a loja vende', () => {
  assert.deepEqual(compras(s('alvenaria', 70)), {
    'bloco:cer-9x19x19': '1.900 unidades', cimento: '4 sacos de 50 kg', cal: '9 sacos de 20 kg', areiaMedia: '1,5 m³'
  });
  assert.deepEqual(compras(s('piso', 45)), {
    'piso:60×60': '50 m²', 'colante:AC-I': '20 sacos de 20 kg', rejunte: '8 kg'
  });
});

test('soma os serviços antes de arredondar', () => {
  // sozinhos: 1 saco cada; juntos continuam 1 saco
  const a = s('chapisco', 10), b = s('alvenaria', 5);
  assert.equal(compras(a).cimento, '1 saco de 50 kg');
  assert.equal(compras(b).cimento, '1 saco de 50 kg');
  assert.equal(compras(a, b).cimento, '1 saco de 50 kg');
});

test('mais área ou mais espessura nunca pede menos material', () => {
  for (const [tipo, x] of Object.entries(SERVICOS_MATERIAL)) {
    let antes = 0;
    for (const area of [1, 7, 30, 31, 200]) { const v = consumo(s(tipo, area)); const t = (v.cimento || 0) + v.pecas.reduce((q, p) => q + p.valor, 0); assert.ok(t > antes, tipo); antes = t; }
    antes = 0;
    for (const e of x.espessuras || []) { const v = consumo(s(tipo, 10, { espessura: e })).cimento; assert.ok(v > antes, tipo); antes = v; }
  }
});

test('peça: colante e rejunte pelo tamanho, diagonal leva mais piso', () => {
  assert.deepEqual([15 * 15, 20 * 20, 30 * 30, 60 * 60, 80 * 80, 100 * 100].map(colantePorM2), [5, 6, 8, 8, 8, 10]);
  perto(rejuntePorM2(60, 60, 9, 3), 0.162);
  assert.equal(compras(s('piso', 100))['piso:60×60'], '110 m²');
  assert.equal(compras(s('piso', 100, { diagonal: true }))['piso:60×60'], '115 m²');
  assert.equal(compras(s('piso', 10, { colante: 'porcelanato' }))['colante:AC-III'], '5 sacos de 20 kg');
  assert.ok(Object.keys(PECAS).includes('outra'));
});

test('outro tamanho de peça só calcula com as duas medidas', () => {
  assert.deepEqual(listaDeCompras([s('piso', 10, { peca: 'outra' })]), []);
  assert.deepEqual(listaDeCompras([s('piso', 10, { peca: 'outra', pecaA: 57 })]), []);
  assert.equal(compras(s('piso', 10, { peca: 'outra', pecaA: 57, pecaB: 57 }))['piso:57×57'], '11 m²');
});

test('sem área não entra nada na lista', () => {
  for (const tipo of Object.keys(SERVICOS_MATERIAL)) for (const area of [0, null, undefined, -3, NaN]) assert.deepEqual(listaDeCompras([s(tipo, area)]), [], tipo);
});

test('reconhece o serviço pelo nome que está no orçamento', () => {
  const casos = {
    'Assentamento de piso': 'piso', Reboco: 'reboco', Contrapiso: 'contrapiso', 'Contra-piso': 'contrapiso', 'Alvenaria de bloco': 'alvenaria', 'Bloco de concreto': 'alvenaria',
    Chapisco: 'chapisco', 'Azulejo (revestimento de parede)': 'azulejo', 'Porcelanato 60x60': 'piso', 'Calçada': 'concreto', 'Piso de concreto': 'concreto', 'Muro de divisa': 'alvenaria', 'Emboço': 'reboco',
    'Demolição de parede': null, 'Retirar piso': null, Pintura: null, '': null
  };
  for (const [nome, tipo] of Object.entries(casos)) assert.equal(tipoDoServico(nome), tipo, nome);
});

test('puxa as áreas do orçamento e soma o mesmo serviço de etapas diferentes', () => {
  const it = (descricao, quantidade, extra = {}) => ({ tipo: 'm2', descricao, quantidade, unidade: 'm²', ...extra });
  const orc = { etapas: [
    { itens: [it('Reboco', 30.55), it('Chapisco', 30), it('Rodapé', 12, { unidade: 'm' })] },
    { itens: [it('Reboco', 12.45), { tipo: 'diaria', descricao: 'Alvenaria', quantidade: 3 }, it('Pintura', 9)] }] };
  assert.deepEqual(servicosDoOrcamento(orc).map(x => [x.tipo, x.area]), [['chapisco', 30], ['reboco', 43]]);
  assert.deepEqual(servicosDoOrcamento({ etapas: [] }), []);
});

test('refazer a conta troca só o que a calculadora pôs', () => {
  const c1 = listaDeCompras([s('alvenaria', 70)]);
  const lista = juntarNaLista([{ nome: 'Cimento', quantidade: '' }, { nome: 'Prego', quantidade: '1 kg' }, { nome: 'Areia', quantidade: '2 m³' }], c1);
  assert.deepEqual(lista.map(m => m.nome), ['Bloco cerâmico 9×19×19 (8 furos)', 'Cimento CP II', 'Cal hidratada', 'Areia média', 'Prego', 'Areia']);
  const mao = [{ nome: 'Areia', quantidade: '2 m³' }, { nome: 'Cal', quantidade: '3 sacos' }, { nome: 'Calha', quantidade: '2' }];
  assert.deepEqual(repetidosNaLista(mao, c1).map(m => m.nome), ['Areia', 'Cal']);
  assert.deepEqual(juntarNaLista(mao, c1, true).filter(m => !m.calc).map(m => m.nome), ['Calha']);
  const de2 = juntarNaLista(lista, listaDeCompras([s('chapisco', 100)]));
  assert.deepEqual(de2.map(m => m.nome), ['Cimento CP II', 'Areia grossa (chapisco)', 'Prego', 'Areia']);
});
