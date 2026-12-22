// exemplo-fotos.js — desenha as fotos de mentira do exemplo (muro subindo e parede antes e depois do azulejo).
import { paraJPEG, fotoReduzida } from './imagem.js';

/** Sorteio que dá sempre o mesmo desenho. */
function sorteio(semente) { let s = semente; return () => (s = s * 16807 % 2147483647) / 2147483647; }

function folha(w, h, desenho) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  desenho(c.getContext('2d'), w, h);
  return paraJPEG(c, 0.85);
}
function fundo(x, w, de, ate, cima, baixo) {
  const g = x.createLinearGradient(0, de, 0, ate);
  g.addColorStop(0, cima); g.addColorStop(1, baixo);
  x.fillStyle = g; x.fillRect(0, de, w, ate - de);
}

/** Muro de blocos no terreno. fiadas = quantas já subiram. */
const muro = (fiadas) => folha(1200, 900, (x, w, h) => {
  const r = sorteio(77), chao = h * 0.8, alt = 62, larg = 128;
  fundo(x, w, 0, chao, '#a9c6d8', '#e6eef0');
  fundo(x, w, chao, h, '#a98a6b', '#7d6149');
  for (let f = 0; f < fiadas; f++) {
    for (let c = -1; c < 10; c++) {
      const px = c * larg + (f % 2 ? larg / 2 : 0) + 20, py = chao - (f + 1) * alt;
      if (px > w - 90 - (f === fiadas - 1 ? 420 : 0)) continue;
      const t = 150 + Math.round(r() * 26);
      x.fillStyle = '#d8d3c8'; x.fillRect(px, py, larg, alt);
      x.fillStyle = `rgb(${t}, ${t - 4}, ${t - 12})`; x.fillRect(px + 3, py + 3, larg - 6, alt - 6);
    }
  }
  for (let i = 0; i < 46; i++) { x.fillStyle = `rgba(60, 44, 30, ${0.12 + r() * 0.2})`; x.beginPath(); x.ellipse(r() * w, chao + 14 + r() * (h - chao - 20), 6 + r() * 22, 3 + r() * 7, 0, 0, 7); x.fill(); }
  if (!fiadas) { x.strokeStyle = '#f4f1e8'; x.lineWidth = 4; x.beginPath(); x.moveTo(70, chao - 46); x.lineTo(w - 70, chao - 46); x.stroke(); x.fillStyle = '#7a5433'; for (const e of [60, w - 80]) x.fillRect(e, chao - 80, 18, 96); }
});

/** Parede do banheiro. novo = com o azulejo colocado. */
const parede = (novo) => folha(900, 1200, (x, w, h) => {
  const r = sorteio(31), chao = h * 0.82;
  fundo(x, w, 0, chao, novo ? '#eef1f1' : '#c9bba6', novo ? '#dfe5e5' : '#a8977f');
  if (novo) {
    const lado = 150;
    for (let py = chao - lado; py > -lado; py -= lado) for (let px = 0; px < w; px += lado) {
      const t = 236 + Math.round(r() * 12), faixa = Math.round((chao - py) / lado) === 5;
      x.fillStyle = faixa ? '#5f8f99' : `rgb(${t - 4}, ${t}, ${t})`; x.fillRect(px + 3, py + 3, lado - 6, lado - 6);
      x.fillStyle = 'rgba(255, 255, 255, 0.35)'; x.fillRect(px + 12, py + 12, lado - 70, 8);
    }
    fundo(x, w, chao, h, '#b9b3aa', '#8f897f');
    x.strokeStyle = 'rgba(80, 74, 66, 0.5)'; x.lineWidth = 3;
    for (const px of [w * 0.25, w * 0.5, w * 0.75]) { x.beginPath(); x.moveTo(px, chao); x.lineTo(px + (px - w / 2) * 0.35, h); x.stroke(); }
  } else {
    for (let f = 0; f * 44 < chao; f++) for (let c = -1; c * 104 < w; c++) {
      const px = c * 104 + (f % 2 ? 52 : 0), py = chao - (f + 1) * 44;
      if (Math.hypot(px - w * 0.42, (py - h * 0.36) * 0.8) > 250 + r() * 90) continue;   // só onde o reboco caiu
      const t = Math.round(r() * 26);
      x.fillStyle = '#b7a68f'; x.fillRect(px, py, 104, 44);
      x.fillStyle = `rgb(${168 + t}, ${92 + t}, ${62 + t})`; x.fillRect(px + 3, py + 3, 98, 38);
    }
    for (let i = 0; i < 26; i++) { x.fillStyle = `rgba(74, 62, 46, ${0.05 + r() * 0.1})`; x.beginPath(); x.ellipse(r() * w, r() * chao, 30 + r() * 80, 20 + r() * 60, 0, 0, 7); x.fill(); }
    fundo(x, w, chao, h, '#8d7f6d', '#6b5f50');
    for (let i = 0; i < 40; i++) { x.fillStyle = r() > 0.5 ? '#b06f4e' : '#a89a86'; x.beginPath(); x.ellipse(r() * w, chao + 10 + r() * (h - chao - 24), 8 + r() * 26, 5 + r() * 12, 0, 0, 7); x.fill(); }
  }
});

/** [{ obra: 'emObra' | 'terminada', quando, dias (a partir de hoje), ...foto pronta para gravar }] */
export async function fotosDeExemplo() {
  const l = [];
  for (const [obra, quando, dias, desenho] of [
    ['emObra', 'antes', -27, muro(0)], ['emObra', 'durante', -18, muro(4)], ['emObra', 'durante', -10, muro(8)],
    ['terminada', 'antes', -74, parede(false)], ['terminada', 'depois', -48, parede(true)]
  ]) l.push({ obra, dias, ...await fotoReduzida(await desenho), quando });
  return l;
}
