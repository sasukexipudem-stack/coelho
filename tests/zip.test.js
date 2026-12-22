import { test } from 'node:test';
import assert from 'node:assert/strict';
import { crc32, montarZip, lerZip, tirarDoZip } from '../js/zip.js';

const b = (s) => new Blob([s]);

test('CRC-32 com o valor conhecido', () => {
  assert.equal(crc32(new TextEncoder().encode('123456789')), 0xcbf43926);
  assert.equal(crc32(new Uint8Array(0)), 0);
});

test('monta e lê de volta, com nome acentuado e arquivo vazio', async () => {
  const z = await montarZip([{ nome: 'São João/foto 1.jpg', blob: b('abc'), data: '2026-12-01' }, { nome: 'vazio.txt', blob: b('') }, { nome: 'fotos.json', blob: b('{"a":1}') }], 'text/plain');
  assert.equal(z.type, 'text/plain');
  const l = await lerZip(z);
  assert.deepEqual(l.map(x => [x.nome, x.tam]), [['São João/foto 1.jpg', 3], ['vazio.txt', 0], ['fotos.json', 7]]);
  assert.equal(await (await tirarDoZip(z, l[0])).text(), 'abc');
  assert.equal((await tirarDoZip(z, l[1])).size, 0);
  const j = await tirarDoZip(z, l[2], 'application/json');
  assert.equal(await j.text(), '{"a":1}');
  assert.equal(j.type, 'application/json');
});

test('arquivo cortado ou mexido não passa', async () => {
  const z = await montarZip([{ nome: 'a.jpg', blob: b('conteudo da foto') }]);
  assert.equal(await lerZip(z.slice(0, z.size - 10)), null);
  assert.equal(await lerZip(b('{"tipo":"coelho-backup"}')), null);
  assert.equal(await lerZip(b('')), null);
  const dados = new Uint8Array(await z.arrayBuffer());
  dados[40] ^= 1;   // um bit trocado dentro da foto
  const ruim = new Blob([dados]);
  assert.equal(await tirarDoZip(ruim, (await lerZip(ruim))[0]), null);
});
