import { test } from 'node:test';
import assert from 'node:assert/strict';
import { faseSugerida, ordenarFotos, nomeFoto, tamanhoTexto, separarPartes, indiceFotos, lerIndiceFotos, dataExif } from '../js/fotos.js';

const orc = (situacao, extra = {}) => ({ situacao, etapas: [{ situacao: 'aberta' }], ...extra });

test('fase sugerida pela situação da obra', () => {
  const hoje = '2026-12-10';
  assert.equal(faseSugerida(orc('enviado'), hoje), 'antes');
  assert.equal(faseSugerida(orc('aprovado', { inicio: '2026-12-15' }), hoje), 'antes');
  assert.equal(faseSugerida(orc('andamento', { inicio: '2026-12-10' }), hoje), 'antes');   // chegou hoje
  assert.equal(faseSugerida(orc('andamento', { inicio: '2026-12-09' }), hoje), 'durante');
  assert.equal(faseSugerida(orc('andamento'), hoje), 'durante');
  assert.equal(faseSugerida(orc('aprovado'), hoje), 'antes');
  assert.equal(faseSugerida({ situacao: 'andamento', inicio: '2026-12-20', etapas: [{ situacao: 'cobrada' }] }, hoje), 'durante');
  assert.equal(faseSugerida(orc('concluido'), hoje), 'depois');
});

test('ordem, nome e tamanho', () => {
  const l = [{ id: 1, data: '2026-12-02', criadoEm: 'b' }, { id: 2, data: '2026-12-02', criadoEm: 'a' }, { id: 3, data: '2026-11-30', criadoEm: 'c' }];
  assert.deepEqual(ordenarFotos(l).map(x => x.id), [3, 2, 1]);
  assert.equal(nomeFoto({ quando: 'antes', data: '2026-12-01' }, 'José Ávila & filhos'), 'Foto_Jose_Avila_filhos_antes_2026-12-01.jpg');
  assert.equal(nomeFoto({ quando: 'depois', data: '2026-12-01' }, ''), 'Foto_obra_depois_2026-12-01.jpg');
  assert.deepEqual([500, 250_000, 1_572_864, 52_428_800].map(tamanhoTexto), ['1 KB', '244 KB', '1,5 MB', '50 MB']);
});

test('divide a cópia em arquivos que cabem no limite', () => {
  const f = (tam) => ({ tam });
  assert.deepEqual(separarPartes([f(4), f(4), f(4), f(20), f(1)], 10).map(p => p.map(x => x.tam)), [[4, 4], [4], [20], [1]]);
  assert.deepEqual(separarPartes([], 10), []);
});

test('índice da cópia: nomes sem repetir, sem os arquivos dentro, e lido de volta', () => {
  const foto = (id, quando) => ({ id, orcamentoId: 'o1', quando, data: '2026-12-01', criadoEm: 'x', largura: 1280, altura: 960, tam: 10, blob: 'B', mini: 'M', exemplo: undefined });
  const fotos = [foto('a', 'antes'), foto('b', 'antes'), foto('c', 'depois')];
  const { indice, nomes } = indiceFotos(fotos, () => 'Maria Souza N905', { dia: '2026-12-10' });
  assert.deepEqual([...nomes.values()], ['Maria_Souza_N905/1_antes_2026-12-01_1.jpg', 'Maria_Souza_N905/1_antes_2026-12-01_2.jpg', 'Maria_Souza_N905/3_depois_2026-12-01_1.jpg']);
  assert.ok(!('blob' in indice.fotos[0]) && !('mini' in indice.fotos[0]));
  const lido = lerIndiceFotos(JSON.stringify(indice));
  assert.ok(lido.ok);
  assert.deepEqual(lido.indice.fotos.map(f => [f.id, f.arquivo]), [['a', nomes.get(fotos[0])], ['b', nomes.get(fotos[1])], ['c', nomes.get(fotos[2])]]);
});

test('índice estranho não passa', () => {
  assert.equal(lerIndiceFotos('não é json').motivo, 'nao-e-copia');
  assert.equal(lerIndiceFotos('{"tipo":"coelho-backup","fotos":[]}').motivo, 'nao-e-copia');
  assert.equal(lerIndiceFotos('{"tipo":"coelho-fotos","versao":2,"fotos":[]}').motivo, 'versao-nova');
  const r = lerIndiceFotos(JSON.stringify({ tipo: 'coelho-fotos', versao: 1, fotos: [null, { id: 'a' }, { id: 'b', orcamentoId: 'o', arquivo: 'x.jpg', quando: 'nunca', data: '2026-01-01' }] }));
  assert.deepEqual(r.indice.fotos, []);
});

/** JPEG de mentira com EXIF. onde: 'exif' (data em que foi tirada) ou 'ifd0' (data em que foi gravada). */
function jpegCom(data, { le = true, onde = 'exif' } = {}) {
  const t = new DataView(new ArrayBuffer(100));
  const u16 = (i, x) => t.setUint16(i, x, le), u32 = (i, x) => t.setUint32(i, x, le);
  t.setUint16(0, le ? 0x4949 : 0x4d4d); u16(2, 42); u32(4, 8);
  u16(8, 1);
  if (onde === 'exif') {
    u16(10, 0x8769); u16(12, 4); u32(14, 1); u32(18, 26);
    u16(26, 1); u16(28, 0x9003); u16(30, 2); u32(32, 20); u32(36, 60);
  } else { u16(10, 0x0132); u16(12, 2); u32(14, 20); u32(18, 60); }
  [...`${data} 10:20:30`].forEach((c, i) => t.setUint8(60 + i, c.charCodeAt(0)));
  const cab = [0xff, 0xd8, 0xff, 0xe0, 0, 4, 1, 1, 0xff, 0xe1, 0, 108, 0x45, 0x78, 0x69, 0x66, 0, 0];
  return new Uint8Array([...cab, ...new Uint8Array(t.buffer), 0xff, 0xda]);
}

test('data em que a foto foi tirada', () => {
  assert.equal(dataExif(jpegCom('2026:11:03')), '2026-11-03');
  assert.equal(dataExif(jpegCom('2026:11:03', { le: false })), '2026-11-03');
  assert.equal(dataExif(jpegCom('2025:01:31', { onde: 'ifd0' })), '2025-01-31');
  assert.equal(dataExif(jpegCom('0000:00:00')), '');
  assert.equal(dataExif(new Uint8Array([0xff, 0xd8, 0xff, 0xda, 0, 0])), '');
  assert.equal(dataExif(new Uint8Array([0x89, 0x50, 0x4e, 0x47])), '');
  assert.equal(dataExif(jpegCom('2026:11:03').slice(0, 40)), '');   // cortado
  assert.equal(dataExif(new Uint8Array(0)), '');
});
