// zip.js — arquivo .zip simples, sem compressão, para a cópia das fotos (testado em tests/zip.test.js).
// Foto JPEG já é comprimida: apertar de novo não diminui. Por ser um zip de verdade, dá para abrir as fotos em qualquer computador.

const TABELA = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n >>> 0;
});

/** Conta de conferência do zip (CRC-32). */
export function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = TABELA[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** Números em ordem de zip (o byte menor primeiro). campos: [valor, quantos bytes]. */
function bytes(campos) {
  const v = new DataView(new ArrayBuffer(campos.reduce((s, [, n]) => s + n, 0)));
  let i = 0;
  for (const [valor, n] of campos) {
    if (n === 2) v.setUint16(i, valor, true); else v.setUint32(i, valor, true);
    i += n;
  }
  return new Uint8Array(v.buffer);
}

function dataDOS(iso) {
  const [a, m, d] = (/^\d{4}-\d{2}-\d{2}$/.test(iso || '') ? iso : '2020-01-01').split('-').map(Number);
  return (Math.max(0, a - 1980) << 9) | (m << 5) | d;
}

/** Monta o zip. arquivos: [{ nome, blob, data?: 'AAAA-MM-DD' }]. Devolve um Blob do tipo pedido. */
export async function montarZip(arquivos, tipo = 'application/zip') {
  const partes = [], indice = [];
  let onde = 0, tamIndice = 0;
  for (const { nome, blob, data } of arquivos) {
    const n = new TextEncoder().encode(nome);
    // versão 2.0 · nome em UTF-8 · sem compressão · hora · dia · conferência · tamanho (duas vezes) · tamanho do nome · sem campos a mais
    const comum = [[20, 2], [0x0800, 2], [0, 2], [0, 2], [dataDOS(data), 2], [crc32(new Uint8Array(await blob.arrayBuffer())), 4], [blob.size, 4], [blob.size, 4], [n.length, 2], [0, 2]];
    partes.push(bytes([[0x04034b50, 4], ...comum]), n, blob);
    indice.push(bytes([[0x02014b50, 4], [20, 2], ...comum, [0, 2], [0, 2], [0, 2], [0, 4], [onde, 4]]), n);
    onde += 30 + n.length + blob.size;
    tamIndice += 46 + n.length;
  }
  const fim = bytes([[0x06054b50, 4], [0, 2], [0, 2], [arquivos.length, 2], [arquivos.length, 2], [tamIndice, 4], [onde, 4], [0, 2]]);
  return new Blob([...partes, ...indice, fim], { type: tipo });
}

const ver = async (blob, de, ate) => new DataView(await blob.slice(de, ate).arrayBuffer());

/** Lê o índice de um zip. Devolve [{ nome, onde, tam, crc, metodo }] ou null se não é um zip inteiro. */
export async function lerZip(blob) {
  const base = Math.max(0, blob.size - 65557);
  const cauda = await ver(blob, base, blob.size);
  let f = cauda.byteLength - 22;
  while (f >= 0 && cauda.getUint32(f, true) !== 0x06054b50) f--;
  if (f < 0) return null;
  const total = cauda.getUint16(f + 10, true), tam = cauda.getUint32(f + 12, true), onde = cauda.getUint32(f + 16, true);
  if (onde + tam > blob.size) return null;
  const v = await ver(blob, onde, onde + tam);
  const lista = [];
  for (let i = 0, k = 0; k < total; k++) {
    if (i + 46 > v.byteLength || v.getUint32(i, true) !== 0x02014b50) return null;
    const n = v.getUint16(i + 28, true);
    lista.push({
      nome: new TextDecoder().decode(new Uint8Array(v.buffer, i + 46, n)),
      metodo: v.getUint16(i + 10, true), crc: v.getUint32(i + 16, true), tam: v.getUint32(i + 24, true), onde: v.getUint32(i + 42, true)
    });
    i += 46 + n + v.getUint16(i + 30, true) + v.getUint16(i + 32, true);
  }
  return lista;
}

/** Tira um arquivo do zip, conferindo se chegou inteiro. Devolve um Blob ou null se está estragado. */
export async function tirarDoZip(blob, arq, tipo = '') {
  if (arq.metodo !== 0) return null;
  const topo = await ver(blob, arq.onde, arq.onde + 30);
  if (topo.byteLength < 30 || topo.getUint32(0, true) !== 0x04034b50) return null;
  const de = arq.onde + 30 + topo.getUint16(26, true) + topo.getUint16(28, true);
  const dados = new Uint8Array(await blob.slice(de, de + arq.tam).arrayBuffer());
  return dados.length === arq.tam && crc32(dados) === arq.crc ? new Blob([dados], { type: tipo }) : null;
}
