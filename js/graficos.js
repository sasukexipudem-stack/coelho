// graficos.js — gráficos em SVG, desenhados na largura da tela e com as cores de css/app.css (claro e escuro).
// Regras: uma cor por assunto, traço fino e poucos números. O valor de cada ponto aparece em cima ao tocar (ou nas setas do teclado).
// Quem usa: recebimentos.js (colunas) e dividas.js (linhas). As contas chegam prontas; aqui só desenha.
import { h } from './ui.js';

const ALTURA = 156, BASE = 22, ESQUERDA = 38, TOPO = 8;

/** Largura útil dentro de um cartão (margens da tela e do cartão descontadas). */
const largura = () => Math.min(innerWidth, 760) - 58;

function s(tag, atributos = {}, ...filhos) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(atributos)) if (v !== null && v !== undefined) el.setAttribute(k, v);
  el.append(...filhos.filter(x => x !== null && x !== undefined));
  return el;
}

/** Eixo com números redondos: { topo, passo } para caber `maximo` em 2 a 4 linhas. */
export function escala(maximo) {
  if (!(maximo > 0)) return { topo: 100_00, passo: 50_00 };
  const bruto = maximo / 3, dez = 10 ** Math.floor(Math.log10(bruto));
  const passo = [1, 2, 2.5, 5, 10].map(n => n * dez).find(p => p >= bruto);
  return { topo: Math.ceil(maximo / passo) * passo, passo };
}

/** Número curto para o eixo: 250000 centavos → "2,5 mil"; 80000 → "800". */
export function curto(centavos) {
  const r = centavos / 100;
  return Math.abs(r) >= 1000 ? `${String(Math.round(r / 100) / 10).replace('.', ',')} mil` : String(Math.round(r));
}

/** Linhas de fundo com os valores. */
function grade({ topo, passo }, y, L) {
  const g = s('g', { class: 'g-grade' });
  for (let v = 0; v <= topo + 1; v += passo) {
    g.append(s('line', { x1: ESQUERDA, x2: L, y1: y(v), y2: y(v) }), s('text', { x: ESQUERDA - 6, y: y(v) + 4, 'text-anchor': 'end' }, curto(v)));
  }
  return g;
}

/** Linha em cima do gráfico com o valor do ponto escolhido. */
const leitura = () => h('p', { class: 'g-leitura', 'aria-live': 'polite' });

/**
 * Colunas (uma por mês). ler(i) devolve o que aparece em cima ao tocar na coluna i.
 * rotulos: a letra embaixo · nomes: o que o leitor de tela fala · inicial: coluna já escolhida.
 */
export function colunas({ valores, rotulos, nomes, inicial, ler }) {
  const L = largura(), n = valores.length, eixo = escala(Math.max(...valores));
  const y = (v) => ALTURA - BASE - v / eixo.topo * (ALTURA - BASE - TOPO);
  const banda = (L - ESQUERDA) / n, w = Math.min(24, Math.round(banda * 0.6)), y0 = y(0);
  const cima = leitura();
  const grupos = valores.map((v, i) => {
    const x = ESQUERDA + i * banda, bx = x + (banda - w) / 2, by = Math.min(y(v), y0 - (v ? 2 : 0)), r = Math.min(4, y0 - by);
    return s('g', { class: 'g-col', role: 'button', tabindex: 0, 'aria-label': nomes[i] },
      s('rect', { class: 'g-toque', x, y: 0, width: banda, height: ALTURA, rx: 6 }),
      v ? s('path', { class: 'g-barra', d: `M${bx} ${y0}V${by + r}Q${bx} ${by} ${bx + r} ${by}H${bx + w - r}Q${bx + w} ${by} ${bx + w} ${by + r}V${y0}Z` }) : null,
      s('text', { x: x + banda / 2, y: ALTURA - 7, 'text-anchor': 'middle' }, rotulos[i]));
  });
  const escolher = (i) => {
    grupos.forEach((g, k) => { g.classList.toggle('escolhida', k === i); g.setAttribute('aria-pressed', String(k === i)); });
    cima.replaceChildren(...[ler(i)].flat().filter(Boolean));
  };
  grupos.forEach((g, i) => {
    g.addEventListener('click', () => escolher(i));
    g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); escolher(i); } });
  });
  escolher(inicial);
  return h('div', { class: 'grafico' }, cima, s('svg', { viewBox: `0 0 ${L} ${ALTURA}`, class: 'g-colunas' }, grade(eixo, y, L), ...grupos));
}

/**
 * Linhas ao longo dos meses. series: [{ classe, valores }], todas com o mesmo começo; null = sem valor naquele mês.
 * marcas: meses com data no eixo, do mais importante para o menos (o que encostar em outro não aparece) · rotuloX(i): o texto da data · ler(i): o que aparece em cima · inicial: mês já escolhido · resumo: descrição para o leitor de tela.
 * maximo: até onde o eixo vai (linha que passa disso é cortada).
 */
export function linhas({ series, marcas, rotuloX, ler, inicial = 0, maximo, resumo }) {
  const L = largura(), n = Math.max(...series.map(x => x.valores.length)), eixo = escala(maximo ?? Math.max(...series.flatMap(x => x.valores)));
  const x = (i) => ESQUERDA + 4 + (n > 1 ? i / (n - 1) : 0) * (L - ESQUERDA - 12);
  const y = (v) => ALTURA - BASE - v / eixo.topo * (ALTURA - BASE - TOPO);
  const cima = leitura();
  if (series.length > 2) cima.classList.add('g-duas');   // já reserva a segunda linha, para o gráfico não pular ao passar o dedo
  const svg = s('svg', { viewBox: `0 0 ${L} ${ALTURA}`, class: 'g-linhas', role: 'slider', tabindex: 0, 'aria-label': resumo, 'aria-valuemin': 0, 'aria-valuemax': n - 1 });
  const corte = 'corte-' + Math.random().toString(36).slice(2);
  svg.append(s('defs', {}, s('clipPath', { id: corte }, s('rect', { x: 0, y: 0, width: L, height: ALTURA - BASE + 6 }))), grade(eixo, y, L));
  const postas = [];
  for (const i of marcas) {
    const texto = rotuloX(i), w = texto.length * 6, de = x(i) - (i === 0 ? 0 : i === n - 1 ? w : w / 2);
    if (postas.some(p => de < p[1] + 8 && de + w > p[0] - 8)) continue;
    postas.push([de, de + w]);
    svg.append(s('text', { x: x(i), y: ALTURA - 6, 'text-anchor': i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle' }, texto));
  }
  const mira = s('line', { class: 'g-mira', y1: TOPO, y2: ALTURA - BASE });
  svg.append(mira);
  const pontos = series.map(({ classe, valores }) => {
    const usados = valores.map((v, i) => [v, i]).filter(([v]) => v !== null);
    const g = s('g', { class: 'g-serie ' + classe, 'clip-path': `url(#${corte})` });
    if (usados.length > 1) g.append(s('path', { class: 'g-linha', d: usados.map(([v, i], k) => `${k ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join('') }));
    const ponto = s('circle', { class: 'g-ponto', r: 5 });
    g.append(ponto);
    svg.append(g);
    return { ponto, valores };
  });
  let atual = inicial;
  const escolher = (i) => {
    atual = Math.max(0, Math.min(n - 1, i));
    mira.setAttribute('x1', x(atual)); mira.setAttribute('x2', x(atual));
    for (const { ponto, valores } of pontos) {
      const v = valores[atual];
      ponto.style.display = v === null || v === undefined ? 'none' : '';
      if (v !== null && v !== undefined) { ponto.setAttribute('cx', x(atual)); ponto.setAttribute('cy', y(v)); }
    }
    cima.replaceChildren(...[ler(atual)].flat().filter(Boolean));
    svg.setAttribute('aria-valuenow', atual);
    svg.setAttribute('aria-valuetext', cima.textContent);
  };
  const noDedo = (e) => { const r = svg.getBoundingClientRect(); escolher(Math.round(((e.clientX - r.left) / r.width * L - ESQUERDA - 4) / (L - ESQUERDA - 12) * (n - 1))); };
  svg.addEventListener('pointerdown', noDedo);
  svg.addEventListener('pointermove', noDedo);
  svg.addEventListener('keydown', (e) => {
    const passo = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 6, PageDown: -6 }[e.key];
    if (passo) { e.preventDefault(); escolher(atual + passo); }
  });
  escolher(inicial);
  return h('div', { class: 'grafico' }, cima, svg);
}

/** Traço colorido da legenda, igual ao da linha. */
export const chaveLinha = (classe) => h('i', { class: 'g-chave ' + classe, 'aria-hidden': 'true' });
