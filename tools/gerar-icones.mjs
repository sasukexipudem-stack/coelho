// Gera os ícones PNG do app (casinha branca com tijolos sobre laranja) sem bibliotecas.
// Rode: npm run icones   -> icons/icon-192.png, icons/icon-512.png, icons/icon-maskable-512.png
import { deflateSync } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';

const LARANJA = [194, 65, 12];
const BRANCO = [255, 255, 255];
const TIJOLO = [234, 220, 205];

function dentroTriangulo(px, py, [ax, ay], [bx, by], [cx, cy]) {
  const s = (x1, y1, x2, y2, x3, y3) => (x1 - x3) * (y2 - y3) - (x2 - x3) * (y1 - y3);
  const d1 = s(px, py, ax, ay, bx, by), d2 = s(px, py, bx, by, cx, cy), d3 = s(px, py, cx, cy, ax, ay);
  const neg = d1 < 0 || d2 < 0 || d3 < 0, pos = d1 > 0 || d2 > 0 || d3 > 0;
  return !(neg && pos);
}

// cor de um ponto (x, y em 0..1); escala < 1 encolhe o desenho para a área segura do ícone "maskable"
function cor(x, y, escala) {
  const u = (x - 0.5) / escala + 0.5, v = (y - 0.5) / escala + 0.5;
  // telhado
  if (dentroTriangulo(u, v, [0.16, 0.50], [0.50, 0.18], [0.84, 0.50])) return BRANCO;
  // parede
  if (u >= 0.25 && u <= 0.75 && v >= 0.48 && v <= 0.82) {
    // porta
    if (u >= 0.44 && u <= 0.56 && v >= 0.62) return LARANJA;
    // juntas dos tijolos
    const fila = Math.floor((v - 0.48) / 0.068);
    const yJunta = (v - 0.48) % 0.068;
    const desloc = fila % 2 ? 0.06 : 0;
    const xJunta = (u - 0.25 + desloc) % 0.12;
    if (yJunta < 0.012 || xJunta < 0.012) return TIJOLO;
    return BRANCO;
  }
  return LARANJA;
}

function crc32(buf) {
  let c, crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function bloco(tipo, dados) {
  const tam = Buffer.alloc(4); tam.writeUInt32BE(dados.length);
  const td = Buffer.concat([Buffer.from(tipo), dados]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([tam, td, crc]);
}

function png(lado, escala) {
  const AA = 4; // 4x4 amostras por pixel (bordas suaves)
  const linhas = Buffer.alloc((lado * 3 + 1) * lado);
  for (let y = 0; y < lado; y++) {
    linhas[y * (lado * 3 + 1)] = 0;
    for (let x = 0; x < lado; x++) {
      let r = 0, g = 0, b = 0;
      for (let sy = 0; sy < AA; sy++) for (let sx = 0; sx < AA; sx++) {
        const c = cor((x + (sx + 0.5) / AA) / lado, (y + (sy + 0.5) / AA) / lado, escala);
        r += c[0]; g += c[1]; b += c[2];
      }
      const i = y * (lado * 3 + 1) + 1 + x * 3;
      linhas[i] = r / (AA * AA); linhas[i + 1] = g / (AA * AA); linhas[i + 2] = b / (AA * AA);
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(lado, 0); ihdr.writeUInt32BE(lado, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    bloco('IHDR', ihdr), bloco('IDAT', deflateSync(linhas)), bloco('IEND', Buffer.alloc(0))
  ]);
}

const pasta = new URL('../icons/', import.meta.url);
mkdirSync(pasta, { recursive: true });
writeFileSync(new URL('icon-192.png', pasta), png(192, 1));
writeFileSync(new URL('icon-512.png', pasta), png(512, 1));
writeFileSync(new URL('icon-maskable-512.png', pasta), png(512, 0.78));
console.log('Ícones gerados em icons/');
