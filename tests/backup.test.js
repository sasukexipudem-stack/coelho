import { test } from 'node:test';
import assert from 'node:assert/strict';
import { montarBackup, lerBackup, semExemplo, resumoBackup, diasSemBackup, precisaLembrarBackup, nomeBackup } from '../js/backup.js';

const STORES = ['perfil', 'config', 'clientes', 'orcamentos', 'recebimentos', 'checklist', 'meta', 'parceiros'];

const banco = () => ({
  perfil: [{ id: 'principal', nome: 'José' }],
  config: [{ id: 'principal', diaria: 250_00 }],
  clientes: [{ id: 'c1', nome: 'Ana' }, { id: 'c2', nome: 'Exemplo', exemplo: true }],
  orcamentos: [{ id: 'o1', numero: 1 }],
  recebimentos: [{ id: 'r1', valor: 100_00 }, { id: 'r2', valor: 5_00, reciboId: 'exemplo-x' }],
  checklist: [{ id: 'das-2026-11', feito: true }],
  meta: [{ id: 'assistente', concluido: true }, { id: 'contador', orcamento: 1 }, { id: 'persistencia', ok: true }, { id: 'lembretes', ativo: true }],
  parceiros: []
});

test('backup vai e volta igual, sem exemplo e sem coisas do celular', () => {
  const b = montarBackup(banco(), { agora: '2026-12-19T10:00:00.000Z', app: 'v0.5.0' });
  assert.equal(b.stores.clientes.length, 1);
  assert.equal(b.stores.recebimentos.length, 1);
  assert.deepEqual(b.stores.meta.map(m => m.id), ['assistente', 'contador']);
  const r = lerBackup(JSON.stringify(b), STORES);
  assert.equal(r.ok, true);
  assert.equal(r.backup.dia, '2026-12-19');
  assert.equal(lerBackup(JSON.stringify(montarBackup(banco(), { agora: '2026-12-20T01:00:00.000Z', dia: '2026-12-19' })), STORES).backup.dia, '2026-12-19');
  assert.deepEqual(r.backup.stores.orcamentos, [{ id: 'o1', numero: 1 }]);
  assert.deepEqual(resumoBackup(r.backup.stores), { nome: 'José', orcamentos: 1, clientes: 1, recebimentos: 1 });
  assert.equal(nomeBackup('2026-12-19T10:00:00.000Z'), 'Backup_Coelho_2026-12-19.txt');
});

test('com exemplo ligado, o backup leva o perfil e os preços de antes do exemplo', () => {
  const s = banco();
  s.perfil = [{ id: 'principal', nome: 'José da Silva', cnpj: 'exemplo' }];
  s.meta.push({ id: 'exemplo', carregado: true, perfil: { id: 'principal', nome: 'José' }, config: { id: 'principal', diaria: 1 }, assistente: { id: 'assistente', concluido: false }, obrigacoes: { id: 'obrigacoes' }, agenda: { id: 'agenda', sabado: true }, financas: { id: 'financas' } });
  s.meta.push({ id: 'obrigacoes', desde: '2026-01' }, { id: 'agenda', sabado: false, compromissos: [{ id: 'x' }] }, { id: 'financas', salario: 1 });
  const limpo = semExemplo(s);
  assert.equal(limpo.perfil[0].nome, 'José');
  assert.equal(limpo.config[0].diaria, 1);
  assert.equal(limpo.meta.find(m => m.id === 'assistente').concluido, false);
  assert.equal(limpo.meta.some(m => m.id === 'obrigacoes'), false);
  assert.deepEqual(limpo.meta.filter(m => ['agenda', 'financas'].includes(m.id)), [{ id: 'agenda', sabado: true }]);
  assert.equal(montarBackup(s).stores.meta.some(m => m.id === 'exemplo'), false);
});

test('arquivo errado é recusado com o motivo', () => {
  assert.equal(lerBackup('oi', STORES).motivo, 'nao-e-backup');
  assert.equal(lerBackup('{"tipo":"coelho-recibo-etapa"}', STORES).motivo, 'recibo');
  assert.equal(lerBackup('{"tipo":"coelho-backup","versao":99,"stores":{}}', STORES).motivo, 'versao-nova');
  assert.equal(lerBackup('{"tipo":"coelho-backup","versao":1,"stores":{"clientes":[{"nome":"sem id"}]}}', STORES).motivo, 'estragado');
  assert.equal(lerBackup('{"tipo":"coelho-backup","versao":1,"stores":{"clientes":{}}}', STORES).motivo, 'estragado');
  // store que falta vira lista vazia
  assert.deepEqual(lerBackup('{"tipo":"coelho-backup","versao":1,"stores":{}}', STORES).backup.stores.parceiros, []);
});

test('lembrete de backup: só com dados e depois de 7 dias', () => {
  assert.equal(diasSemBackup(null, '2026-12-19'), null);
  assert.equal(diasSemBackup('2026-11-30', '2026-12-19'), 19);
  assert.equal(precisaLembrarBackup({ ultimo: null, hoje: '2026-12-19', temDados: false }), false);
  assert.equal(precisaLembrarBackup({ ultimo: null, hoje: '2026-12-19', temDados: true }), true);
  assert.equal(precisaLembrarBackup({ ultimo: '2026-12-12', hoje: '2026-12-19', temDados: true }), false);
  assert.equal(precisaLembrarBackup({ ultimo: '2026-12-11', hoje: '2026-12-19', temDados: true }), true);
});
