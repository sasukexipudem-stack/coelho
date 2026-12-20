// ui.js — peças de tela reaproveitadas: montar tela, campos, janela de ajuda/confirmar, recado, voz.
import { brl, digitosParaCentavos } from './formato.js';
import { textoAjuda } from './ajuda.js';

/** Cria elemento. props: class, text, on<Evento>, value, checked, hidden, disabled, demais viram atributo. */
export function h(tag, props = {}, ...filhos) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'value' || k === 'checked' || k === 'hidden' || k === 'disabled') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const f of filhos.flat()) {
    if (f === null || f === undefined || f === false) continue;
    el.append(f instanceof Node ? f : document.createTextNode(String(f)));
  }
  return el;
}

/** Botão com ícone + texto (regra: todo botão tem os dois). */
export function botao(ico, texto, acao, classe = '') {
  return h('button', { type: 'button', class: `btn ${classe}`, onClick: acao },
    h('span', { class: 'ico', 'aria-hidden': 'true' }, ico), h('span', {}, texto));
}

/** Link com cara de botão (abre site do governo em outra aba). */
export function botaoLink(ico, texto, url) {
  return h('a', { class: 'btn', href: url, target: '_blank', rel: 'noopener' },
    h('span', { class: 'ico', 'aria-hidden': 'true' }, ico), h('span', {}, texto));
}

export function ir(rota) { location.hash = '#/' + rota; }

// ---------- montar a tela ----------

let ajudaAtual = 'geral';

/**
 * Desenha uma tela.
 * titulo: texto do topo · ajuda: chave em ajuda.js · corpo: elementos
 * voltar: { texto?, acao } · proximo: { texto, ico?, acao, classe? } (botões sempre no mesmo lugar)
 */
export function montarTela({ titulo, ajuda = 'geral', corpo = [], voltar, proximo }) {
  pararFala();
  document.getElementById('recado').classList.remove('visivel');
  document.getElementById('titulo').textContent = titulo;
  document.title = titulo + ' — Orçamentos';
  ajudaAtual = ajuda;
  const app = document.getElementById('app');
  app.replaceChildren(...corpo.flat().filter(Boolean));
  const rodape = document.getElementById('rodape');
  rodape.replaceChildren();
  if (voltar) rodape.append(botao(voltar.ico || '◀', voltar.texto || 'Voltar', voltar.acao, 'btn-voltar'));
  if (proximo) rodape.append(botao(proximo.ico || '▶', proximo.texto || 'Próximo', proximo.acao, proximo.classe || 'btn-principal'));
  window.scrollTo(0, 0);
}

// ---------- campos ----------

/** Campo de texto comum. Devolve o <label>; o <input> fica em label.input. */
export function campoTexto({ rotulo, dica, valor = '', tipo = 'text', teclado, placeholder, aoMudar, maiusculas }) {
  const input = h('input', {
    type: tipo, value: valor, inputmode: teclado, placeholder,
    autocomplete: 'off', autocapitalize: maiusculas ? 'characters' : 'sentences'
  });
  if (aoMudar) input.addEventListener('input', () => aoMudar(input.value, input));
  const label = h('label', { class: 'campo' }, rotulo, dica && h('span', { class: 'dica' }, dica), input);
  label.input = input;
  return label;
}

/**
 * Dinheiro estilo calculadora: os números entram pela direita (1 → R$ 0,01 → 15 → R$ 0,15).
 * aoMudar(centavos). label.valor() devolve os centavos.
 */
export function campoDinheiro({ rotulo, dica, valor = 0, aoMudar }) {
  let centavos = valor || 0;
  const input = h('input', {
    type: 'text', inputmode: 'numeric', autocomplete: 'off', placeholder: 'R$ 0,00',
    value: centavos ? brl(centavos) : ''
  });
  const fim = () => { const n = input.value.length; input.setSelectionRange(n, n); };
  input.addEventListener('input', () => {
    centavos = digitosParaCentavos(input.value);
    input.value = centavos ? brl(centavos) : '';
    fim();
    if (aoMudar) aoMudar(centavos);
  });
  input.addEventListener('focus', () => setTimeout(fim, 0));
  input.addEventListener('click', fim);
  const label = h('label', { class: 'campo' }, rotulo, dica && h('span', { class: 'dica' }, dica), input);
  label.input = input;
  label.valor = () => centavos;
  return label;
}

/** Número inteiro com botões − e + grandes. */
export function campoContador({ rotulo, dica, valor = 0, min = 0, max = 99, aoMudar }) {
  let n = valor;
  const input = h('input', { type: 'text', inputmode: 'numeric', value: String(n), 'aria-label': rotulo });
  const definir = (v) => {
    n = Math.max(min, Math.min(max, v || 0));
    input.value = String(n);
    if (aoMudar) aoMudar(n);
  };
  input.addEventListener('input', () => {
    const v = parseInt(input.value.replace(/\D/g, ''), 10);
    if (!isNaN(v)) { n = Math.min(max, v); if (aoMudar) aoMudar(n); }
  });
  input.addEventListener('blur', () => definir(n));
  const label = h('label', { class: 'campo' }, rotulo, dica && h('span', { class: 'dica' }, dica),
    h('div', { class: 'contador' },
      h('button', { type: 'button', class: 'btn', 'aria-label': 'menos um', onClick: () => definir(n - 1) }, '−'),
      input,
      h('button', { type: 'button', class: 'btn', 'aria-label': 'mais um', onClick: () => definir(n + 1) }, '+')));
  label.valor = () => n;
  return label;
}

/** Lê "3,5" ou "3.5" como número (null se vazio). */
export function lerDecimal(texto) {
  const t = String(texto || '').replace(/\s/g, '').replace(',', '.').replace(/[^0-9.]/g, '');
  if (!t) return null;
  const v = parseFloat(t);
  return isNaN(v) ? null : v;
}

/** Número com vírgula (metros, área). aoMudar(numero|null). */
export function campoDecimal({ rotulo, dica, valor, aoMudar, placeholder = '0', sufixo }) {
  const input = h('input', {
    type: 'text', inputmode: 'decimal', autocomplete: 'off', placeholder,
    value: valor || valor === 0 ? String(valor).replace('.', ',') : ''
  });
  input.addEventListener('input', () => {
    input.value = input.value.replace(/[^0-9,.]/g, '').replace('.', ',');
    if (aoMudar) aoMudar(lerDecimal(input.value));
  });
  const caixa = sufixo ? h('div', { class: 'com-sufixo' }, input, h('span', {}, sufixo)) : input;
  const label = h('label', { class: 'campo' }, rotulo, dica && h('span', { class: 'dica' }, dica), caixa);
  label.input = input;
  return label;
}

/** Selo pequeno (ex.: situação do orçamento). */
export function selo(texto, classe = '') { return h('span', { class: `selo ${classe}` }, texto); }

// ---------- janela (ajuda e confirmação) ----------

function abrirJanela(conteudo, botoes) {
  const dlg = document.getElementById('janela');
  document.getElementById('janela-corpo').replaceChildren(...conteudo);
  document.getElementById('janela-botoes').replaceChildren(...botoes);
  if (!dlg.open) dlg.showModal();
  return dlg;
}

export function fecharJanela() {
  pararFala();
  const dlg = document.getElementById('janela');
  if (dlg.open) dlg.close();
}

/** Janela com título, conteúdo e botão "Entendi" (o Ouvir lê o texto da janela). */
export function mostrarJanela(titulo, conteudo) {
  const corpo = [h('h2', {}, titulo), ...conteudo];
  abrirJanela(corpo, [
    botao('🔊', 'Ouvir', () => falar(document.getElementById('janela-corpo').textContent)),
    botao('✔', 'Entendi', fecharJanela, 'btn-principal')
  ]);
}

/** Mostra a ajuda "?" da tela atual (ou de uma chave). */
export function mostrarAjuda(chave = ajudaAtual) {
  const { titulo, texto } = textoAjuda(chave);
  const paragrafos = texto.split('\n').filter(Boolean).map(t => h('p', {}, t));
  abrirJanela([h('h2', {}, '❓ ' + titulo), ...paragrafos], [
    botao('🔊', 'Ouvir', () => falar(titulo + '. ' + texto)),
    botao('✔', 'Entendi', fecharJanela, 'btn-principal')
  ]);
}

/** Pergunta antes de fazer algo (ex.: excluir). Devolve true se a pessoa confirmou. */
export function confirmar(pergunta, { sim = 'Sim', nao = 'Não', icoSim = '✔', perigo = false } = {}) {
  return new Promise((resolver) => {
    const dlg = abrirJanela([h('p', { class: 'instrucao' }, pergunta)], [
      botao(icoSim, sim, () => { fecharJanela(); resolver(true); }, perigo ? 'btn-perigo' : 'btn-principal'),
      botao('✖', nao, () => { fecharJanela(); resolver(false); })
    ]);
    dlg.addEventListener('cancel', () => resolver(false), { once: true });
  });
}

/**
 * Pergunta com várias opções em botões grandes. opcoes: [{ ico, texto, valor }].
 * Devolve o valor escolhido, ou null se fechou.
 */
export function perguntarOpcoes(pergunta, opcoes, extra = []) {
  return new Promise((resolver) => {
    const dlg = abrirJanela([h('p', { class: 'instrucao' }, pergunta), ...extra], [
      ...opcoes.map(o => botao(o.ico, o.texto, () => { fecharJanela(); resolver(o.valor); }, o.classe || '')),
      botao('✖', 'Cancelar', () => { fecharJanela(); resolver(null); })
    ]);
    dlg.addEventListener('cancel', () => resolver(null), { once: true });
  });
}

/** Mensagem rápida que some sozinha ("Salvo!"). */
let timerRecado;
export function recado(texto, ms = 2200) {
  const el = document.getElementById('recado');
  el.textContent = texto;
  el.classList.add('visivel');
  clearTimeout(timerRecado);
  timerRecado = setTimeout(() => el.classList.remove('visivel'), ms);
}

// ---------- leitura em voz alta ----------

export function falar(texto) {
  const btn = document.getElementById('btn-ouvir');
  if (!('speechSynthesis' in window)) { recado('Este celular não tem leitura em voz alta.'); return; }
  speechSynthesis.cancel();
  const limpo = texto.replace(/\p{Extended_Pictographic}|\uFE0F/gu, '').replace(/\s+/g, ' ').trim();
  const fala = new SpeechSynthesisUtterance(limpo);
  fala.lang = 'pt-BR';
  fala.rate = 0.95;
  const voz = speechSynthesis.getVoices().find(v => v.lang.replace('_', '-').toLowerCase() === 'pt-br');
  if (voz) fala.voice = voz;
  fala.onend = fala.onerror = () => btn.classList.remove('ativo');
  btn.classList.add('ativo');
  speechSynthesis.speak(fala);
}

export function pararFala() {
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  document.getElementById('btn-ouvir')?.classList.remove('ativo');
}

/** Botão "Ouvir" do topo: lê o título e as instruções da tela (ou para, se já estiver falando). */
export function ouvirTela() {
  const btn = document.getElementById('btn-ouvir');
  if (btn.classList.contains('ativo')) { pararFala(); return; }
  const partes = [document.getElementById('titulo').textContent];
  document.querySelectorAll('#app h2, #app .instrucao, #app [data-falar]').forEach(el => partes.push(el.textContent));
  if (partes.length === 1) partes.push(textoAjuda(ajudaAtual).texto);
  falar(partes.join('. '));
}

// ---------- copiar (guias da nota, DAS e DASN) ----------

/** Copia um texto. Usa a área de transferência; se não der, o jeito antigo (selecionar e copiar). */
export async function copiarTexto(texto) {
  try { await navigator.clipboard.writeText(texto); return true; } catch { /* tenta o jeito antigo */ }
  const t = h('textarea', { readonly: true, style: 'position:fixed;top:-100px;opacity:0' });
  t.value = texto;
  document.body.append(t);
  t.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch { ok = false; }
  t.remove();
  return ok;
}

/** Linha com rótulo, o valor bem visível e botão "Copiar" ao lado. */
export function campoCopiar(rotulo, valor, { mostrar } = {}) {
  const btn = h('button', { type: 'button', class: 'btn btn-copiar', 'aria-label': `Copiar ${rotulo}` },
    h('span', { class: 'ico', 'aria-hidden': 'true' }, '📋'), h('span', {}, 'Copiar'));
  btn.addEventListener('click', async () => {
    const ok = await copiarTexto(String(valor ?? ''));
    btn.classList.toggle('copiado', ok);
    btn.lastChild.textContent = ok ? 'Copiado' : 'Não deu';
    recado(ok ? `✔ ${rotulo} copiado. Agora cole no site.` : 'Não consegui copiar. Escreva olhando aqui.', 2500);
    setTimeout(() => { btn.classList.remove('copiado'); btn.lastChild.textContent = 'Copiar'; }, 3000);
  });
  return h('div', { class: 'copiar' },
    h('div', { class: 'copiar-texto' }, h('span', { class: 'dica' }, rotulo), h('strong', {}, mostrar ?? (valor || '—'))),
    valor ? btn : null);
}
