// imagem.js — diminui a foto (o app fica leve) e monta a imagem "antes e depois". Usa canvas: só roda na tela.
import { dataExif } from './fotos.js';
import { diaDe, hojeISO } from './formato.js';

const LADO_FOTO = 1280, LADO_MINI = 320, LADO_LOGO = 400;

/** Abre a imagem já na posição certa (o Chrome respeita a marca de rotação da câmera). */
function abrir(arquivo) {
  return new Promise((ok, erro) => {
    const img = new Image(), url = URL.createObjectURL(arquivo);
    img.onload = () => { URL.revokeObjectURL(url); ok(img); };
    img.onerror = () => { URL.revokeObjectURL(url); erro(new Error('Não é uma imagem que o Chrome abre')); };
    img.src = url;
  });
}

function folha(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.round(w); c.height = Math.round(h);
  const x = c.getContext('2d');
  x.fillStyle = '#fff';
  x.fillRect(0, 0, c.width, c.height);
  x.imageSmoothingQuality = 'high';
  return { c, x };
}

function reduzir(img, lado) {
  const e = Math.min(1, lado / Math.max(img.naturalWidth, img.naturalHeight));
  const { c, x } = folha(Math.max(1, img.naturalWidth * e), Math.max(1, img.naturalHeight * e));
  x.drawImage(img, 0, 0, c.width, c.height);
  return c;
}

export function paraJPEG(canvas, qualidade = 0.8) {
  return new Promise((ok, erro) => canvas.toBlob(b => b ? ok(b) : erro(new Error('Não deu para gravar a imagem')), 'image/jpeg', qualidade));
}

/** Logo do orçamento: no máximo 400 px, como texto (vai dentro do perfil). */
export async function logoReduzida(arquivo) { return reduzir(await abrir(arquivo), LADO_LOGO).toDataURL('image/jpeg', 0.85); }

/** Foto da obra: { blob, mini, largura, altura, tam, data }. A data é a do dia em que foi tirada, quando a câmera gravou. */
export async function fotoReduzida(arquivo) {
  const img = await abrir(arquivo);
  const grande = reduzir(img, LADO_FOTO);
  const [blob, mini] = await Promise.all([paraJPEG(grande, 0.8), paraJPEG(reduzir(img, LADO_MINI), 0.75)]);
  const dia = dataExif(new Uint8Array(await arquivo.slice(0, 131072).arrayBuffer()))
    || (arquivo.lastModified ? diaDe(new Date(arquivo.lastModified).toISOString()) : hojeISO());
  return { blob, mini, largura: grande.width, altura: grande.height, tam: blob.size, data: dia > hojeISO() ? hojeISO() : dia };
}

/** Só a miniatura (fotos que voltam da cópia). */
export async function miniatura(blob) {
  const img = await abrir(blob);
  return { mini: await paraJPEG(reduzir(img, LADO_MINI), 0.75), largura: img.naturalWidth, altura: img.naturalHeight };
}

/**
 * Uma imagem só com o antes e o depois, com o nome e o telefone de quem fez.
 * Fotos em pé ficam lado a lado; deitadas, uma embaixo da outra.
 */
export async function antesEDepois(antes, depois, { nome = '', telefone = '' } = {}) {
  const imgs = await Promise.all([abrir(antes), abrir(depois)]);
  const prop = Math.sqrt(imgs.reduce((p, i) => p * i.naturalWidth / i.naturalHeight, 1));
  const lado = prop < 1, W = 1200, vao = 8, rodape = nome ? 92 : 0;
  const w = lado ? (W - vao) / 2 : W;
  const alt = Math.round(w / (lado ? Math.max(0.6, prop) : Math.min(1.8, Math.max(1.2, prop))));
  const { c, x } = folha(W, (lado ? alt : alt * 2 + vao) + rodape);
  const letra = (px, forte = true) => { x.font = `${forte ? 700 : 500} ${px}px system-ui, Roboto, "Segoe UI", sans-serif`; };
  imgs.forEach((img, i) => {
    const px = lado ? i * (w + vao) : 0, py = lado ? 0 : i * (alt + vao);
    // enche o quadro sem deformar: corta o que sobra nas beiradas
    const e = Math.max(w / img.naturalWidth, alt / img.naturalHeight), lw = w / e, lh = alt / e;
    x.drawImage(img, (img.naturalWidth - lw) / 2, (img.naturalHeight - lh) / 2, lw, lh, px, py, w, alt);
    const texto = i ? 'DEPOIS' : 'ANTES';
    letra(34);
    const lt = x.measureText(texto).width + 44;
    x.fillStyle = i ? '#b93c0b' : 'rgba(20, 24, 28, 0.82)';
    x.beginPath();
    if (x.roundRect) x.roundRect(px + 20, py + 20, lt, 58, 12); else x.rect(px + 20, py + 20, lt, 58);
    x.fill();
    x.fillStyle = '#fff'; x.textAlign = 'left'; x.textBaseline = 'middle';
    x.fillText(texto, px + 42, py + 50);
  });
  if (rodape) {
    const y = c.height - rodape;
    x.fillStyle = '#b93c0b'; x.fillRect(0, y, W, rodape);
    x.fillStyle = '#fff'; x.textBaseline = 'middle';
    letra(34, false);
    const wTel = telefone ? x.measureText(telefone).width + 40 : 0;
    x.textAlign = 'right'; x.fillText(telefone, W - 28, y + rodape / 2 + 2);
    let px = 38;
    do letra(px--); while (px > 18 && x.measureText(nome).width > W - 56 - wTel);
    x.textAlign = 'left'; x.fillText(nome, 28, y + rodape / 2 + 2);
  }
  return paraJPEG(c, 0.86);
}
