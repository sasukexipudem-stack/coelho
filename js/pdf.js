// pdf.js — gerador de PDF mínimo, sem biblioteca: A4, Helvetica (normal e negrito), linhas,
// retângulos (retos ou de canto redondo), cores e foto JPEG (a logo). Acentos do português funcionam (codificação WinAnsi).
// Uso: const d = new DocPDF(); d.texto(...); ... ; const blob = d.gerar();
// Coordenadas em pontos (1 pt = 1/72 pol), contadas do TOPO da página.

export const LARGURA = 595.28;
export const ALTURA = 841.89;
export const MARGEM = 42;

// Larguras dos caracteres (em milésimos do tamanho da fonte), ASCII 32..126 — tabelas AFM da Helvetica.
const L_NORMAL = [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278,
  556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015,
  667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611,
  278, 278, 278, 469, 556, 333,
  556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500,
  334, 260, 334, 584];
const L_NEGRITO = [278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278,
  556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611, 975,
  722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611,
  333, 278, 333, 584, 556, 333,
  556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500,
  389, 280, 389, 584];

// Caracteres fora do Latin-1 que existem na WinAnsi.
const WINANSI_EXTRA = { '€': 0x80, '…': 0x85, '‘': 0x91, '’': 0x92, '“': 0x93, '”': 0x94, '•': 0x95, '–': 0x96, '—': 0x97, '−': 0x2d, '×': 0xd7 };
const LARGURA_ESPECIAL = { 0xa0: 278, 0xb2: 333, 0xb0: 400, 0xba: 365, 0xaa: 370, 0xb7: 278, 0x95: 350, 0x96: 556, 0x97: 1000, 0x85: 1000, 0x80: 556 };

/** Texto JS → bytes WinAnsi (como string de 1 byte por caractere). Tira emoji; o que não existe vira '?'. */
export function paraWinAnsi(s) {
  let r = '';
  for (const ch of String(s).replace(/\p{Extended_Pictographic}|\uFE0F|\u200D/gu, '')) {
    const c = ch.codePointAt(0);
    if (c === 0x09) r += ' ';
    else if ((c >= 32 && c < 127) || (c >= 160 && c <= 255)) r += ch;
    else if (WINANSI_EXTRA[ch]) r += String.fromCharCode(WINANSI_EXTRA[ch]);
    else if (c === 0x202f || c === 0x2009) r += ' ';
    else r += '?';
  }
  return r;
}

function larguraByte(c, negrito) {
  const tabela = negrito ? L_NEGRITO : L_NORMAL;
  if (c >= 32 && c <= 126) return tabela[c - 32];
  if (LARGURA_ESPECIAL[c]) return LARGURA_ESPECIAL[c];
  if (c >= 0xc0) {
    // letra acentuada: mesma largura da letra sem acento
    const base = String.fromCharCode(c).normalize('NFD')[0].charCodeAt(0);
    if (base >= 32 && base <= 126) return tabela[base - 32];
  }
  return 556;
}

/** Largura do texto em pontos. */
export function larguraTexto(s, tam, negrito = false) {
  const b = paraWinAnsi(s);
  let w = 0;
  for (let i = 0; i < b.length; i++) w += larguraByte(b.charCodeAt(i), negrito);
  return w * tam / 1000;
}

/** Quebra o texto em linhas que cabem na largura (respeita \n). */
export function quebrar(s, largura, tam, negrito = false) {
  const linhas = [];
  for (const par of String(s).split('\n')) {
    let atual = '';
    for (const palavra of par.split(/ +/)) {
      const teste = atual ? atual + ' ' + palavra : palavra;
      if (larguraTexto(teste, tam, negrito) <= largura || !atual) atual = teste;
      else { linhas.push(atual); atual = palavra; }
      // palavra sozinha maior que a linha: corta
      while (larguraTexto(atual, tam, negrito) > largura && atual.length > 1) {
        let n = atual.length - 1;
        while (n > 1 && larguraTexto(atual.slice(0, n), tam, negrito) > largura) n--;
        linhas.push(atual.slice(0, n));
        atual = atual.slice(n);
      }
    }
    linhas.push(atual);
  }
  return linhas;
}

function escapar(b) { return b.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)'); }
function n(v) { return Number(v.toFixed(2)); }
/** Cor → operador do PDF: número = cinza (0 a 1) ou '#rrggbb'. letra 'g' = preenche, 'G' = contorno. */
function op(cor, letra) {
  if (typeof cor === 'number') return `${n(cor)} ${letra}`;
  const c = [1, 3, 5].map(i => Number((parseInt(cor.slice(i, i + 2), 16) / 255).toFixed(3))).join(' ');
  return `${c} ${letra === 'g' ? 'rg' : 'RG'}`;
}

/** Lê largura e altura de um JPEG (marcador SOF). */
function tamanhoJPEG(bin) {
  let i = 2;
  while (i < bin.length) {
    if (bin.charCodeAt(i) !== 0xff) return null;
    const m = bin.charCodeAt(i + 1);
    const tam = (bin.charCodeAt(i + 2) << 8) | bin.charCodeAt(i + 3);
    if ((m >= 0xc0 && m <= 0xc3) || (m >= 0xc5 && m <= 0xc7) || (m >= 0xc9 && m <= 0xcb) || (m >= 0xcd && m <= 0xcf)) {
      return {
        altura: (bin.charCodeAt(i + 5) << 8) | bin.charCodeAt(i + 6),
        largura: (bin.charCodeAt(i + 7) << 8) | bin.charCodeAt(i + 8),
        comps: bin.charCodeAt(i + 9)
      };
    }
    i += 2 + tam;
  }
  return null;
}

export class DocPDF {
  constructor() {
    this.paginas = [];
    this.imagens = [];
    this.novaPagina();
  }

  novaPagina() {
    this.ops = [];
    this.paginas.push(this.ops);
    this.y = MARGEM;
  }

  /** Garante espaço vertical; se não cabe, começa outra página. */
  espaco(h) {
    if (this.y + h > ALTURA - MARGEM) this.novaPagina();
  }

  cor(cinza) { this.ops.push(`${n(cinza)} g ${n(cinza)} G`); }

  /** Escreve uma linha de texto com a base em y. alinhar: 'esq' | 'dir' | 'centro' (x é a borda/centro). */
  texto(x, y, s, { tam = 11, negrito = false, alinhar = 'esq', cinza = 0, cor = cinza } = {}) {
    const w = larguraTexto(s, tam, negrito);
    const xx = alinhar === 'dir' ? x - w : alinhar === 'centro' ? x - w / 2 : x;
    this.ops.push(`${op(cor, 'g')} BT /F${negrito ? 2 : 1} ${tam} Tf ${n(xx)} ${n(ALTURA - y)} Td (${escapar(paraWinAnsi(s))}) Tj ET 0 g`);
  }

  /** Parágrafo que desce o cursor (this.y) e quebra página sozinho. */
  paragrafo(s, { x = MARGEM, largura = LARGURA - 2 * MARGEM, tam = 11, negrito = false, entre = 1.35, cinza = 0, cor = cinza } = {}) {
    for (const l of quebrar(s, largura, tam, negrito)) {
      this.espaco(tam * entre);
      this.y += tam * entre;
      this.texto(x, this.y - tam * 0.3, l, { tam, negrito, cor });
    }
  }

  linha(x1, y1, x2, y2, { esp = 0.8, cinza = 0, cor = cinza } = {}) {
    this.ops.push(`${op(cor, 'G')} ${esp} w ${n(x1)} ${n(ALTURA - y1)} m ${n(x2)} ${n(ALTURA - y2)} l S 0 G`);
  }

  /** raio > 0 = cantos redondos · contorno: true = só a linha em volta. */
  retangulo(x, y, w, h, { cinza = 0.92, cor = cinza, raio = 0, contorno = false } = {}) {
    const b = ALTURA - y - h, t = b + h, d = x + w, r = Math.min(raio, w / 2, h / 2), k = r * 0.448;
    const p = (...v) => v.map(n).join(' ');
    const forma = !r ? `${p(x, b, w, h)} re` : [
      `${p(x + r, b)} m ${p(d - r, b)} l`, `${p(d - k, b, d, b + k, d, b + r)} c ${p(d, t - r)} l`,
      `${p(d, t - k, d - k, t, d - r, t)} c ${p(x + r, t)} l`, `${p(x + k, t, x, t - k, x, t - r)} c ${p(x, b + r)} l`,
      `${p(x, b + k, x + k, b, x + r, b)} c h`].join(' ');
    this.ops.push(contorno ? `${op(cor, 'G')} 0.8 w ${forma} S 0 G` : `${op(cor, 'g')} ${forma} f 0 g`);
  }

  /** QR Code: faixas = faixasQR(matriz), n = quadradinhos por lado, lado = tamanho em pontos (sem a margem branca). */
  qr(faixas, n0, x, y, lado) {
    const s = lado / n0;
    // 0.06 a mais na altura: sem risquinho branco entre as linhas
    this.ops.push('0 g ' + faixas.map(f => `${(x + f.x * s).toFixed(3)} ${(ALTURA - y - (f.y + 1) * s).toFixed(3)} ${(f.w * s).toFixed(3)} ${(s + 0.06).toFixed(3)} re`).join(' ') + ' f');
  }

  /** Desenha algo em todas as páginas no fim (ex.: rodapé). desenhar(numero, total). */
  emTodas(desenhar) {
    const guardar = this.ops;
    this.paginas.forEach((ops, i) => { this.ops = ops; desenhar(i + 1, this.paginas.length); });
    this.ops = guardar;
  }

  /** Foto JPEG (dataURL) cabendo em maxL × maxA, canto de cima à esquerda em (x, y). Devolve {largura, altura} usadas. */
  imagemJPEG(dataURL, x, y, maxL, maxA) {
    if (!dataURL || !dataURL.startsWith('data:image/jpeg')) return null;
    const bin = atob(dataURL.split(',')[1]);
    const t = tamanhoJPEG(bin);
    if (!t) return null;
    const escala = Math.min(maxL / t.largura, maxA / t.altura);
    const w = t.largura * escala, h = t.altura * escala;
    const nome = `Im${this.imagens.length + 1}`;
    this.imagens.push({ nome, bin, ...t });
    this.ops.push(`q ${n(w)} 0 0 ${n(h)} ${n(x)} ${n(ALTURA - y - h)} cm /${nome} Do Q`);
    return { largura: w, altura: h };
  }

  /** Monta o arquivo PDF e devolve um Blob. */
  gerar() {
    const objs = [];   // conteúdo de cada objeto (string binária), índice = número - 1
    const add = (s) => { objs.push(s); return objs.length; };

    const catalogo = add(null);
    const paginasObj = add(null);
    const f1 = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
    const f2 = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
    const imgs = this.imagens.map(im => {
      const esp = im.comps === 1 ? '/DeviceGray' : im.comps === 4 ? '/DeviceCMYK' : '/DeviceRGB';
      return `/${im.nome} ` + add(`<< /Type /XObject /Subtype /Image /Width ${im.largura} /Height ${im.altura} /ColorSpace ${esp} /BitsPerComponent 8 /Filter /DCTDecode /Length ${im.bin.length} >>\nstream\n${im.bin}\nendstream`) + ' 0 R';
    });
    const recursos = `<< /Font << /F1 ${f1} 0 R /F2 ${f2} 0 R >>${imgs.length ? ` /XObject << ${imgs.join(' ')} >>` : ''} >>`;

    const kids = this.paginas.map(ops => {
      const conteudo = ops.join('\n');
      const c = add(`<< /Length ${conteudo.length} >>\nstream\n${conteudo}\nendstream`);
      return add(`<< /Type /Page /Parent ${paginasObj} 0 R /MediaBox [0 0 ${LARGURA} ${ALTURA}] /Resources ${recursos} /Contents ${c} 0 R >>`);
    });
    objs[catalogo - 1] = `<< /Type /Catalog /Pages ${paginasObj} 0 R >>`;
    objs[paginasObj - 1] = `<< /Type /Pages /Kids [${kids.map(k => `${k} 0 R`).join(' ')}] /Count ${kids.length} >>`;

    let saida = '%PDF-1.4\n%\xe2\xe3\xcf\xd3\n';
    const pos = [];
    objs.forEach((o, i) => { pos.push(saida.length); saida += `${i + 1} 0 obj\n${o}\nendobj\n`; });
    const xref = saida.length;
    saida += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
    for (const p of pos) saida += String(p).padStart(10, '0') + ' 00000 n \n';
    saida += `trailer\n<< /Size ${objs.length + 1} /Root ${catalogo} 0 R >>\nstartxref\n${xref}\n%%EOF`;

    const bytes = new Uint8Array(saida.length);
    for (let i = 0; i < saida.length; i++) bytes[i] = saida.charCodeAt(i) & 0xff;
    return new Blob([bytes], { type: 'application/pdf' });
  }
}
