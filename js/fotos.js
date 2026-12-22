// fotos.js — regras das fotos da obra (funções puras, testadas em tests/fotos.test.js).
// Foto: { id, orcamentoId, quando, data, criadoEm, largura, altura, tam, blob (JPEG), mini (JPEG pequeno), exemplo? }.
// Ficam no store 'fotos', fora do backup normal (pesam): têm uma cópia separada, um zip com nome .txt
// (o Chrome só manda alguns tipos de arquivo pelo WhatsApp, e .zip não é um deles).

export const FASES = { antes: 'Antes', durante: 'Durante', depois: 'Depois' };

/** Em que fase a foto de agora deve entrar: antes de começar, com a obra andando ou depois de pronta. */
export function faseSugerida(orc, hoje) {
  if (orc.situacao === 'concluido') return 'depois';
  if (!['aprovado', 'andamento'].includes(orc.situacao)) return 'antes';
  const comecou = orc.etapas.some(e => e.situacao === 'cobrada') || (orc.inicio ? orc.inicio < hoje : orc.situacao === 'andamento');
  return comecou ? 'durante' : 'antes';
}

/** Ordem das fotos: pelo dia em que foi tirada e, no mesmo dia, pela ordem em que entrou. */
export function ordenarFotos(fotos) {
  return [...fotos].sort((a, b) => (a.data || '').localeCompare(b.data || '') || (a.criadoEm || '').localeCompare(b.criadoEm || ''));
}

const limpo = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '');

/** "Foto_Maria_Souza_antes_2026-12-01.jpg" */
export function nomeFoto(foto, cliente) { return `Foto_${limpo(cliente) || 'obra'}_${foto.quando}_${foto.data}.jpg`; }

/** 23450000 → "22,4 MB" */
export function tamanhoTexto(b) {
  const mb = b / 1048576;
  return mb >= 1 ? `${mb.toFixed(mb < 10 ? 1 : 0).replace('.', ',')} MB` : `${Math.max(1, Math.round(b / 1024))} KB`;
}

// ---------- cópia das fotos ----------

export const TIPO_FOTOS = 'coelho-fotos';
export const INDICE_FOTOS = 'fotos.json';
/** Tamanho de cada arquivo da cópia: o Chrome não manda mais de 50 MB de uma vez. */
export const LIMITE_PARTE = 40 * 1048576;

/** Divide as fotos em arquivos que cabem no limite (uma foto maior que o limite vai sozinha). */
export function separarPartes(fotos, limite = LIMITE_PARTE) {
  const partes = [];
  let soma = Infinity;
  for (const f of fotos) {
    if (soma + (f.tam || 0) > limite) { partes.push([]); soma = 0; }
    partes.at(-1).push(f);
    soma += f.tam || 0;
  }
  return partes;
}

/**
 * Nomes dentro do zip e o índice que o app lê de volta. nomeObra(orcamentoId) → "Maria Souza N905".
 * Devolve { indice, nomes: Map(foto → caminho) }.
 */
export function indiceFotos(fotos, nomeObra, { dia, parte = 1, partes = 1 }) {
  const nomes = new Map(), usados = {};
  for (const f of fotos) {
    const base = `${limpo(nomeObra(f.orcamentoId)) || 'obra'}/${Object.keys(FASES).indexOf(f.quando) + 1}_${f.quando}_${f.data}`;
    usados[base] = (usados[base] || 0) + 1;
    nomes.set(f, `${base}_${usados[base]}.jpg`);
  }
  return {
    nomes,
    indice: { tipo: TIPO_FOTOS, versao: 1, dia, parte, partes, fotos: fotos.map((foto) => {
      const { blob, mini, exemplo, ...f } = foto;
      return { ...f, arquivo: nomes.get(foto), obra: nomeObra(f.orcamentoId) };
    }) }
  };
}

/** Confere o índice de uma cópia. Devolve { ok: true, indice } ou { ok: false, motivo: 'nao-e-copia' | 'versao-nova' }. */
export function lerIndiceFotos(texto) {
  let i;
  try { i = JSON.parse(texto); } catch { return { ok: false, motivo: 'nao-e-copia' }; }
  if (i?.tipo !== TIPO_FOTOS || !Array.isArray(i.fotos)) return { ok: false, motivo: 'nao-e-copia' };
  if (i.versao > 1) return { ok: false, motivo: 'versao-nova' };
  const fotos = i.fotos.filter(f => f && typeof f.id === 'string' && typeof f.orcamentoId === 'string' && typeof f.arquivo === 'string' && FASES[f.quando] && /^\d{4}-\d{2}-\d{2}$/.test(f.data || ''));
  return { ok: true, indice: { ...i, fotos } };
}

// ---------- data em que a foto foi tirada (EXIF) ----------

/** Lê a data da foto nos primeiros bytes do JPEG. Devolve 'AAAA-MM-DD' ou ''. */
export function dataExif(dados) {
  const v = new DataView(dados.buffer, dados.byteOffset, dados.byteLength);
  try {
    if (v.getUint16(0) !== 0xffd8) return '';
    for (let i = 2; i + 4 < v.byteLength;) {
      const marca = v.getUint16(i), tam = v.getUint16(i + 2);
      if ((marca & 0xff00) !== 0xff00 || marca === 0xffda) return '';
      if (marca === 0xffe1 && v.getUint32(i + 4) === 0x45786966) return dataTiff(v, i + 10);   // "Exif"
      i += 2 + tam;
    }
  } catch { /* cortado no meio */ }
  return '';
}

function dataTiff(v, t) {
  const le = v.getUint16(t) === 0x4949;   // ordem dos bytes
  const u16 = (i) => v.getUint16(i, le), u32 = (i) => v.getUint32(i, le);
  const campo = (ifd, etiqueta) => {
    const n = u16(ifd);
    for (let k = 0; k < n; k++) { const e = ifd + 2 + k * 12; if (u16(e) === etiqueta) return e; }
    return 0;
  };
  const texto = (e) => { let s = ''; for (let k = 0, i = t + u32(e + 8); k < 10; k++) s += String.fromCharCode(v.getUint8(i + k)); return s; };
  const ifd0 = t + u32(t + 4);
  const exif = campo(ifd0, 0x8769);
  const e = (exif && campo(t + u32(exif + 8), 0x9003)) || campo(ifd0, 0x0132);   // quando foi tirada; senão, quando foi gravada
  const s = e ? texto(e) : '';
  return /^(19|20)\d\d:(0[1-9]|1[0-2]):(0[1-9]|[12]\d|3[01])$/.test(s) ? s.replaceAll(':', '-') : '';
}
