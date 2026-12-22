// qr.js — desenha um QR Code sem biblioteca (texto simples, correção de erro nível M, versões 1 a 20).
// Puro, testado em tests/pix.test.js. Uso: const m = gerarQR(texto); m[linha][coluna] === true → quadradinho escuro.

// por versão (índice 0 não existe), nível M
const EC_POR_BLOCO = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26];
const BLOCOS = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16];

/** Quantos bits de dados + correção cabem na versão (tira os desenhos fixos). */
function modulosDeDados(v) {
  let r = (16 * v + 128) * v + 64;
  if (v >= 2) {
    const n = Math.floor(v / 7) + 2;
    r -= (25 * n - 10) * n - 55;
    if (v >= 7) r -= 36;
  }
  return r;
}
const totalBytes = (v) => Math.floor(modulosDeDados(v) / 8);
const bytesDeDados = (v) => totalBytes(v) - EC_POR_BLOCO[v] * BLOCOS[v];

/** Centros dos quadradinhos de alinhamento. */
function alinhamentos(v) {
  if (v === 1) return [];
  const n = Math.floor(v / 7) + 2;
  const passo = Math.ceil((v * 4 + 4) / (n * 2 - 2)) * 2;
  const r = [6];
  for (let p = v * 4 + 10; r.length < n; p -= passo) r.splice(1, 0, p);
  return r;
}

// ---------- correção de erro (Reed-Solomon em GF(256), polinômio 0x11D) ----------

function mult(x, y) {
  let z = 0;
  for (let i = 7; i >= 0; i--) {
    z = (z << 1) ^ ((z >>> 7) * 0x11d);
    z ^= ((y >>> i) & 1) * x;
  }
  return z;
}
function gerador(grau) {
  const r = new Array(grau).fill(0);
  r[grau - 1] = 1;
  let raiz = 1;
  for (let i = 0; i < grau; i++) {
    for (let j = 0; j < grau; j++) {
      r[j] = mult(r[j], raiz);
      if (j + 1 < grau) r[j] ^= r[j + 1];
    }
    raiz = mult(raiz, 2);
  }
  return r;
}
function resto(dados, ger) {
  const r = ger.map(() => 0);
  for (const b of dados) {
    const f = b ^ r.shift();
    r.push(0);
    ger.forEach((c, i) => { r[i] ^= mult(c, f); });
  }
  return r;
}

/** Texto → bytes de dados + correção, já embaralhados na ordem do desenho. */
function montarBytes(texto, v) {
  const bytes = [...new TextEncoder().encode(texto)];
  const bits = [];
  const por = (valor, n) => { for (let i = n - 1; i >= 0; i--) bits.push((valor >>> i) & 1); };
  por(4, 4);
  por(bytes.length, v < 10 ? 8 : 16);
  bytes.forEach(b => por(b, 8));
  const cabe = bytesDeDados(v) * 8;
  por(0, Math.min(4, cabe - bits.length));
  por(0, (8 - bits.length % 8) % 8);
  const dados = [];
  for (let i = 0; i < bits.length; i += 8) dados.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  for (let enche = 0xec; dados.length < bytesDeDados(v); enche ^= 0xec ^ 0x11) dados.push(enche);

  const nBlocos = BLOCOS[v], ec = EC_POR_BLOCO[v], total = totalBytes(v);
  const curtos = nBlocos - total % nBlocos;
  const tamCurto = Math.floor(total / nBlocos) - ec;
  const ger = gerador(ec);
  const blocos = [];
  for (let i = 0, k = 0; i < nBlocos; i++) {
    const d = dados.slice(k, k += tamCurto + (i < curtos ? 0 : 1));
    blocos.push({ d, e: resto(d, ger) });
  }
  const saida = [];
  for (let i = 0; i <= tamCurto; i++) for (const b of blocos) if (i < b.d.length) saida.push(b.d[i]);
  for (let i = 0; i < ec; i++) for (const b of blocos) saida.push(b.e[i]);
  return saida;
}

const MASCARAS = [
  (x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, (x) => x % 3 === 0, (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, (x, y) => (x * y) % 2 + (x * y) % 3 === 0,
  (x, y) => ((x * y) % 2 + (x * y) % 3) % 2 === 0, (x, y) => ((x + y) % 2 + (x * y) % 3) % 2 === 0
];

/** Nota do desenho: quanto menor, mais fácil para a câmera ler (4 regras da norma). */
function penalidade(m) {
  const n = m.length;
  let p = 0, escuros = 0;
  const linhas = [...m, ...m.map((_, x) => m.map(l => l[x]))];
  for (const l of linhas) {
    let corrida = 1;
    for (let i = 1; i <= n; i++) {
      if (i < n && l[i] === l[i - 1]) corrida++;
      else { if (corrida >= 5) p += corrida - 2; corrida = 1; }
    }
    const s = l.map(c => (c ? 1 : 0)).join('');
    for (let i = 0; i + 11 <= n; i++) {
      const t = s.slice(i, i + 11);
      if (t === '10111010000' || t === '00001011101') p += 40;
    }
  }
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (m[y][x]) escuros++;
      if (x && y && m[y][x] === m[y - 1][x] && m[y][x] === m[y][x - 1] && m[y][x] === m[y - 1][x - 1]) p += 3;
    }
  }
  return p + Math.floor(Math.abs(escuros * 20 - n * n * 10) / (n * n)) * 10;
}

/** Matriz do QR Code (sem a margem branca: quem desenha deixa 4 quadradinhos em volta). */
export function gerarQR(texto) {
  const tam = new TextEncoder().encode(texto).length;
  let v = 1;
  while (v <= 20 && 4 + (v < 10 ? 8 : 16) + tam * 8 > bytesDeDados(v) * 8) v++;
  if (v > 20) throw new Error('Texto grande demais para o QR Code');
  const n = v * 4 + 17;
  const m = Array.from({ length: n }, () => new Array(n).fill(false));
  const fixo = Array.from({ length: n }, () => new Array(n).fill(false));
  const por = (x, y, escuro) => { m[y][x] = !!escuro; fixo[y][x] = true; };

  for (let i = 0; i < n; i++) { por(6, i, i % 2 === 0); por(i, 6, i % 2 === 0); }
  for (const [cx, cy] of [[3, 3], [n - 4, 3], [3, n - 4]]) {
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        const x = cx + dx, y = cy + dy, d = Math.max(Math.abs(dx), Math.abs(dy));
        if (x >= 0 && x < n && y >= 0 && y < n) por(x, y, d !== 2 && d !== 4);
      }
    }
  }
  const al = alinhamentos(v), u = al.length - 1;
  al.forEach((cx, i) => al.forEach((cy, j) => {
    if ((i === 0 && j === 0) || (i === 0 && j === u) || (i === u && j === 0)) return;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) por(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
  }));

  const formato = (mascara) => {
    let r = mascara; // nível M = 00
    for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
    const bits = ((mascara << 10) | r) ^ 0x5412;
    const b = (i) => (bits >>> i) & 1;
    for (let i = 0; i <= 5; i++) por(8, i, b(i));
    por(8, 7, b(6)); por(8, 8, b(7)); por(7, 8, b(8));
    for (let i = 9; i < 15; i++) por(14 - i, 8, b(i));
    for (let i = 0; i < 8; i++) por(n - 1 - i, 8, b(i));
    for (let i = 8; i < 15; i++) por(8, n - 15 + i, b(i));
    por(8, n - 8, true);
  };
  formato(0); // reserva o lugar
  if (v >= 7) {
    let r = v;
    for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1f25);
    const bits = (v << 12) | r;
    for (let i = 0; i < 18; i++) {
      const a = n - 11 + i % 3, c = Math.floor(i / 3);
      por(a, c, (bits >>> i) & 1); por(c, a, (bits >>> i) & 1);
    }
  }

  // dados em zigue-zague, de baixo para cima, da direita para a esquerda
  const bytes = montarBytes(texto, v);
  let i = 0;
  for (let dir = n - 1; dir >= 1; dir -= 2) {
    if (dir === 6) dir = 5;
    for (let k = 0; k < n; k++) {
      for (let j = 0; j < 2; j++) {
        const x = dir - j;
        const y = ((dir + 1) & 2) === 0 ? n - 1 - k : k;
        if (!fixo[y][x] && i < bytes.length * 8) { m[y][x] = ((bytes[i >>> 3] >>> (7 - (i & 7))) & 1) === 1; i++; }
      }
    }
  }

  // testa as 8 máscaras e fica com a mais fácil de ler
  const mascarar = (k) => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!fixo[y][x] && MASCARAS[k](x, y)) m[y][x] = !m[y][x]; };
  let melhor = 0, menor = Infinity;
  for (let k = 0; k < 8; k++) {
    mascarar(k); formato(k);
    const p = penalidade(m);
    if (p < menor) { menor = p; melhor = k; }
    mascarar(k);
  }
  mascarar(melhor); formato(melhor);
  return m;
}

/** Quadradinhos escuros juntados em faixas: [{ x, y, w }] (menos peças para desenhar). */
export function faixasQR(m) {
  const r = [];
  m.forEach((l, y) => {
    for (let x = 0; x < l.length; x++) {
      if (!l[x]) continue;
      const ini = x;
      while (l[x + 1]) x++;
      r.push({ x: ini, y, w: x - ini + 1 });
    }
  });
  return r;
}
