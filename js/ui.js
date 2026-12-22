// ui.js — peças de tela reaproveitadas: montar tela (topo, menu de baixo), campos, janela de ajuda/confirmar, recado.
import { brl, digitosParaCentavos } from './formato.js';
import { textoAjuda } from './ajuda.js';
import { icone, comIcones } from './icones.js';

/** Cria elemento. props: class, text, on<Evento>, value, checked, hidden, disabled, demais viram atributo.
 * Emoji conhecido dentro do texto vira o desenho do app (icones.js). */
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
    if (f instanceof Node) el.append(f);
    else if (tag === 'option' || tag === 'textarea') el.append(String(f));
    else el.append(...comIcones(f));
  }
  return el;
}

/** Toque duplo, ou outro toque enquanto ainda está gravando, não repete a ação (senão lança duas vezes). */
function semRepetir(acao) {
  let ultimo = -Infinity, rodando = false;
  return async (ev) => {
    const agora = performance.now();
    if (agora - ultimo < (rodando ? 4000 : 400)) return;
    ultimo = agora; rodando = true;
    try { await acao(ev); } finally { rodando = false; }
  };
}

/** Botão com ícone + texto (regra: todo botão tem os dois). */
export function botao(ico, texto, acao, classe = '') {
  return h('button', { type: 'button', class: `btn ${classe}`, onClick: acao && semRepetir(acao) },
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

/** Em que aba do menu de baixo cada rota fica. Rota que não está aqui não acende nenhuma. */
const ABA_DA_ROTA = {
  inicio: 'inicio',
  orcs: 'orcamentos', 'novo-orcamento': 'orcamentos', orc: 'orcamentos', etapa: 'orcamentos', 'orc-ver': 'orcamentos', dias: 'orcamentos', cobrar: 'orcamentos', material: 'orcamentos', agenda: 'orcamentos', lucro: 'orcamentos', clientes: 'orcamentos', cliente: 'orcamentos', fotos: 'orcamentos', extra: 'orcamentos',
  recebimentos: 'dinheiro', recebimento: 'dinheiro', relatorio: 'dinheiro', notas: 'dinheiro', nota: 'dinheiro', gastar: 'dinheiro', reserva: 'dinheiro',
  financas: 'dinheiro', movimento: 'dinheiro', movimentos: 'dinheiro', contas: 'dinheiro', conta: 'dinheiro', dividas: 'dinheiro', divida: 'dinheiro', retirada: 'dinheiro', plano: 'dinheiro',
  impostos: 'impostos', obrigacoes: 'impostos', das: 'impostos', dasn: 'impostos', ir: 'impostos', aprender: 'impostos'
};
/** Telas de topo (as do menu de baixo): sem seta de voltar. */
const TELAS_DE_TOPO = ['inicio', 'orcs', 'agenda', 'clientes', 'recebimentos', 'financas', 'impostos'];

let acaoVoltar = null;
let aoMontar = null;
/** Roda uma vez, logo depois que a próxima tela for desenhada (trocar de tela fecha a janela e apaga o recado). */
export function depoisDaTela(fn) { aoMontar = fn; }
/** Seta do topo: chamada por app.js. */
export function voltarTopo() { if (acaoVoltar) acaoVoltar(); else history.back(); }

/**
 * Desenha uma tela.
 * titulo: texto do topo · ajuda: chave em ajuda.js · corpo: elementos
 * voltar: { acao } → seta "←" no topo · proximo: { texto, ico?, acao, classe? } → botão fixo embaixo
 */
export function montarTela({ titulo, ajuda = 'geral', corpo = [], voltar, proximo }) {
  document.getElementById('recado').classList.remove('visivel');
  document.getElementById('titulo').textContent = titulo;
  document.title = titulo + ' — Orçamentos';
  ajudaAtual = ajuda;
  const rota = (location.hash.replace(/^#\/?/, '') || 'inicio').split('/')[0];
  const aba = ABA_DA_ROTA[rota];
  document.querySelectorAll('#abas a').forEach(a => {
    a.classList.toggle('ativa', a.dataset.aba === aba);
    if (a.dataset.aba === aba) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  // a tela inicial tem o topo laranja, junto com o painel do mês; as outras têm o topo claro
  const noInicio = rota === 'inicio';
  document.body.classList.toggle('tela-inicio', noInicio);
  window.tema?.pintarBarra();   // js/tema.js
  document.body.classList.toggle('sem-abas', rota === 'assistente');
  document.getElementById('btn-config').classList.toggle('ativa', ['config', 'precos', 'custos', 'ferramentas', 'transporte', 'parceiro', 'backup'].includes(rota));
  acaoVoltar = voltar ? voltar.acao : null;
  document.getElementById('btn-voltar').hidden = !voltar || TELAS_DE_TOPO.includes(rota);
  const app = document.getElementById('app');
  app.replaceChildren(...[...corpo.flat().filter(Boolean)].filter(Boolean));
  const rodape = document.getElementById('rodape');
  rodape.replaceChildren();
  if (proximo) {
    if (voltar && rota === 'assistente') rodape.append(botao('←', voltar.texto || 'Voltar', voltar.acao, 'btn-voltar'));
    rodape.append(botao(proximo.ico || '→', proximo.texto || 'Próximo', proximo.acao, proximo.classe || 'btn-principal'));
  }
  document.body.classList.toggle('com-rodape', !!proximo);
  window.scrollTo(0, 0);
  const depois = aoMontar;
  aoMontar = null;
  if (depois) depois();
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
  document.getElementById('janela-corpo').replaceChildren(...[...conteudo].filter(Boolean));
  document.getElementById('janela-botoes').replaceChildren(...[...botoes].filter(Boolean));
  if (!dlg.open) dlg.showModal();
  return dlg;
}

export function fecharJanela() {
  const dlg = document.getElementById('janela');
  if (dlg.open) dlg.close();
}

/** Folha com título e conteúdo livre (ex.: menu do "+"). Fecha no X, tocando fora ou no voltar do celular. */
export function abrirFolha(titulo, conteudo) {
  return abrirJanela([h('h2', {}, titulo), ...conteudo], [botao('✖', 'Fechar', fecharJanela)]);
}

/** Tocar fora da janela = cancelar (chamado uma vez por app.js). */
export function fecharAoTocarFora() {
  const dlg = document.getElementById('janela');
  dlg.addEventListener('click', (e) => {
    if (e.target !== dlg) return;
    const r = dlg.getBoundingClientRect();
    if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) return;
    dlg.dispatchEvent(new Event('cancel'));
    fecharJanela();
  });
}

/** Janela com título, conteúdo e botão "Entendi". */
export function mostrarJanela(titulo, conteudo) {
  const corpo = [h('h2', {}, titulo), ...conteudo];
  abrirJanela(corpo, [botao('✔', 'Entendi', fecharJanela, 'btn-principal')]);
}

/** Mostra a ajuda "?" da tela atual (ou de uma chave). */
export function mostrarAjuda(chave = ajudaAtual) {
  const { titulo, texto } = textoAjuda(chave);
  const paragrafos = texto.split('\n').filter(Boolean).map(t => h('p', {}, t));
  abrirJanela([h('h2', {}, titulo), ...paragrafos], [botao('✔', 'Entendi', fecharJanela, 'btn-principal')]);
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
  // com a janela aberta, o recado vai para dentro dela (senão fica escondido atrás)
  const dlg = document.getElementById('janela'), pai = dlg.open ? dlg : document.body;
  if (el.parentNode !== pai) pai.append(el);
  el.replaceChildren(...comIcones(texto));
  el.classList.add('visivel');
  clearTimeout(timerRecado);
  timerRecado = setTimeout(() => el.classList.remove('visivel'), ms);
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

// ---------- peças do visual novo (fase 6) ----------

/** Botões de escolha em forma de "pílula". opcoes: [{ valor, texto, ico? }]. Devolve a div; div.valor() = escolhido. */
export function escolha(opcoes, atual, aoEscolher) {
  let valor = atual;
  const caixa = h('div', { class: 'rapidos', role: 'group' });
  const desenhar = () => caixa.replaceChildren(...[...opcoes.map(o =>
    h('button', {
      type: 'button', class: 'btn-rapido', 'aria-pressed': String(o.valor === valor),
      onClick: () => { valor = o.valor; desenhar(); if (aoEscolher) aoEscolher(valor); }
    }, o.ico ? icone(o.ico) || o.ico : null, o.texto))].filter(Boolean));
  desenhar();
  caixa.valor = () => valor;
  caixa.mudar = (v) => { valor = v; desenhar(); };
  return caixa;
}

/** Duas ou três opções lado a lado (ex.: PF / PJ). */
export function segmento(opcoes, atual, aoMudar) {
  let valor = atual;
  const caixa = h('div', { class: 'segmento', role: 'group' });
  const desenhar = () => caixa.replaceChildren(...[...opcoes.map(o =>
    h('button', { type: 'button', class: o.valor === valor ? 'ativo' : '', 'aria-pressed': String(o.valor === valor), onClick: () => { valor = o.valor; desenhar(); if (aoMudar) aoMudar(valor); } }, o.texto))].filter(Boolean));
  desenhar();
  caixa.valor = () => valor;
  return caixa;
}

/** Linha de lista clicável: ícone, título, subtítulo, valor à direita. tom: 'ruim' | 'atencao' | 'bom' (cor do ícone) · extra: elemento embaixo do subtítulo. */
export function itemLista({ ico, titulo, sub, valor, valorSub, classeValor = '', acao, tom = '', extra }) {
  return h(acao ? 'button' : 'div', { type: acao ? 'button' : undefined, class: 'lista-item', onClick: acao },
    ico ? h('span', { class: `ico ${tom ? 'tom-' + tom : ''}`, 'aria-hidden': 'true' }, ico) : null,
    h('span', { class: 'meio' }, h('strong', {}, titulo), sub ? h('span', {}, sub) : null, extra),
    valor !== undefined && valor !== null ? h('span', { class: 'valor ' + classeValor }, valor, valorSub ? h('span', {}, valorSub) : null) : null);
}

/** Caixa de lista (com texto quando vazia). */
export function lista(itens, vazio = 'Nada por aqui ainda.') {
  return h('div', { class: 'lista' }, ...(itens.length ? itens : [h('div', { class: 'lista-vazia' }, vazio)]));
}

/** Título de seção com link opcional à direita. */
export function secao(titulo, link) {
  return h('div', { class: 'secao' }, h('h2', {}, titulo), link ? h('button', { type: 'button', onClick: link.acao }, link.texto) : null);
}

/** Número em destaque (painel). */
export function kpi(rotulo, valor, { sub, classe = '', acao } = {}) {
  return h(acao ? 'button' : 'div', { type: acao ? 'button' : undefined, class: `kpi ${classe} ${acao ? 'kpi-link' : ''}`, onClick: acao },
    h('small', {}, rotulo), h('strong', {}, valor), sub ? h('span', {}, sub) : null);
}

/** Andamento em tijolos: um tijolo por etapa, cheio quando a etapa já foi cobrada (terminou). */
export function tijolos(feitas, total, texto = `${feitas} de ${total} ${total === 1 ? 'etapa' : 'etapas'}`) {
  if (!total) return null;
  return h('span', { class: 'andamento' },
    h('span', { class: 'tijolos', 'aria-hidden': 'true' }, ...Array.from({ length: total }, (_, i) => h('i', { class: i < feitas ? 'cheio' : '' }))),
    h('span', { class: 'andamento-texto' }, texto));
}

/** Barra fina de quanto já juntou (0 a 100). O número sempre aparece escrito ao lado. */
export function progresso(pct) {
  return h('span', { class: 'barra-dia', 'aria-hidden': 'true' }, h('i', { class: 'marca', style: `width:${Math.min(100, Math.max(0, pct))}%` }));
}

/** Troca entre as duas telas da aba Dinheiro. */
export function abasDinheiro(atual) {
  return segmento([{ valor: 'recebimentos', texto: 'Recebidos' }, { valor: 'financas', texto: 'Finanças' }], atual, (v) => ir(v));
}

/** Troca entre as três telas da aba Orçamentos. */
export function abasObras(atual) {
  return segmento([{ valor: 'orcs', texto: 'Orçamentos' }, { valor: 'agenda', texto: 'Agenda' }, { valor: 'clientes', texto: 'Clientes' }], atual, (v) => ir(v));
}

/** Campo de data (calendário do celular). */
export function campoData({ rotulo, valor, aoMudar }) {
  const input = h('input', { type: 'date', value: valor });
  input.addEventListener('change', () => aoMudar && aoMudar(input.value));
  const label = h('label', { class: 'campo' }, rotulo, input);
  label.input = input;
  return label;
}

/** Navegação de mês: ← Novembro 2026 → */
export function navMes(mes, ir) {
  const [a, m] = mes.split('-').map(Number);
  const mover = (n) => { const d = new Date(Date.UTC(a, m - 1 + n, 1)); return d.toISOString().slice(0, 7); };
  const NOMES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
  return h('div', { class: 'cal-mes' },
    botao('←', '', () => ir(mover(-1)), 'btn-pequeno'),
    h('strong', {}, `${NOMES[m - 1]} ${a}`),
    botao('→', '', () => ir(mover(1)), 'btn-pequeno'));
}

/** Passos clicáveis (orçamento e etapa): pula direto para qualquer passo. passos: [{ id, nome }]. */
export function trilha(passos, atual, aoIr) {
  const i = passos.findIndex(p => p.id === atual);
  const el = h('nav', { class: 'trilha', 'aria-label': 'Passos' },
    ...passos.map((p, n) => h('button', {
      type: 'button', class: n === i ? 'atual' : n < i ? 'feito' : '', 'aria-current': n === i ? 'step' : undefined,
      onClick: () => { if (n !== i) aoIr(p.id); }
    }, `${n + 1}. ${p.nome}`)));
  setTimeout(() => el.querySelector('.atual')?.scrollIntoView({ inline: 'center', block: 'nearest' }), 0);
  return el;
}
