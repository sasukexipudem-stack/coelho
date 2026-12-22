// dados.js — perfil, configurações, parceiros, clientes, orçamentos, recebimentos e meta.
// Telas usam isto, não o db.js direto.
import { ler, gravar, apagar, todos, porIndice, novoId } from './db.js';
import { FISCAL } from '../config-fiscal.js';
import { regrasDoAno, dasMensal } from './calculos.js';
import { guardado, RESERVA_PADRAO } from './reserva.js';
import { hojeISO, nomeMes } from './formato.js';

const UNICO = 'principal';

export const SERVICOS_SUGERIDOS = [
  'Assentamento de piso',
  'Reboco',
  'Contrapiso',
  'Alvenaria de bloco',
  'Chapisco',
  'Azulejo (revestimento de parede)'
];

export const UNIDADES = ['m²', 'm', 'un'];

// Ferramentas e EPI comuns de pedreiro: preço aproximado (centavos) e quantos meses dura.
// Preços de loja variam: são só um ponto de partida, ele pode corrigir na tela "Ferramentas e EPI".
// Itens "por mês" (discos, luvas, máscaras) são gasto de consumo: meses = 1.
export const EQUIPAMENTOS_SUGERIDOS = [
  ['ferramentas', 'Colher de pedreiro', 45_00, 12],
  ['ferramentas', 'Desempenadeiras (aço e plástico)', 50_00, 12],
  ['ferramentas', 'Nível', 60_00, 24],
  ['ferramentas', 'Prumo', 35_00, 36],
  ['ferramentas', 'Trena', 35_00, 12],
  ['ferramentas', 'Esquadro', 40_00, 36],
  ['ferramentas', 'Martelo e marreta', 90_00, 36],
  ['ferramentas', 'Talhadeira e ponteiro', 40_00, 12],
  ['ferramentas', 'Linha e mangueira de nível', 30_00, 6],
  ['ferramentas', 'Balde e broxa', 40_00, 6],
  ['ferramentas', 'Régua de alumínio', 80_00, 24],
  ['ferramentas', 'Pá e enxada', 120_00, 24],
  ['ferramentas', 'Carrinho de mão', 300_00, 36],
  ['ferramentas', 'Cortador de piso', 250_00, 36],
  ['maquinas', 'Serra mármore (makita)', 450_00, 24],
  ['maquinas', 'Martelete / furadeira', 600_00, 36],
  ['maquinas', 'Extensão elétrica', 100_00, 24],
  ['maquinas', 'Discos de corte (gasto por mês)', 40_00, 1],
  ['epi', 'Botina', 120_00, 6],
  ['epi', 'Luvas (gasto por mês)', 20_00, 1],
  ['epi', 'Máscaras contra pó (gasto por mês)', 30_00, 1],
  ['epi', 'Óculos de proteção', 20_00, 6],
  ['epi', 'Protetor de ouvido', 15_00, 6],
  ['epi', 'Capacete', 40_00, 24]
];

export const GRUPOS_EQUIPAMENTO = {
  ferramentas: '🔨 Ferramentas',
  maquinas: '🔌 Máquinas e discos',
  epi: '🦺 Proteção (EPI)',
  outros: '➕ Outros itens'
};

// Como vai para a obra. kmPorLitro é o padrão de cada um (ele pode mudar).
export const MODOS_TRANSPORTE = {
  carro: { ico: '🚗', nome: 'Carro', kmPorLitro: 10 },
  moto: { ico: '🏍️', nome: 'Moto', kmPorLitro: 35 },
  onibus: { ico: '🚌', nome: 'Ônibus', kmPorLitro: 0 },
  nenhum: { ico: '🤝', nome: 'Carona ou a pé (sem gasto)', kmPorLitro: 0 }
};

function equipamentosPadrao() {
  return EQUIPAMENTOS_SUGERIDOS.map(([grupo, nome, preco, meses]) =>
    ({ id: novoId(), grupo, nome, preco, meses, usa: true }));
}

function perfilPadrao() {
  return {
    id: UNICO, nome: '', cpf: '', temMEI: null, cnpj: '', dataAbertura: '',
    telefone: '', cidade: '', logo: '', pix: ''
  };
}

function configPadrao() {
  return {
    id: UNICO,
    diaria: 0,
    diasPorMes: 22,
    servicos: SERVICOS_SUGERIDOS.map(nome => ({ id: novoId(), nome, unidade: 'm²', preco: 0 })),
    custos: { equipamentos: equipamentosPadrao(), outros: 0 },
    transporte: { modo: null, precoCombustivel: 6_30, kmPorLitro: 10, passagemDia: 0 }
  };
}

export async function lerPerfil() { return { ...perfilPadrao(), ...(await ler('perfil', UNICO)) }; }
export async function salvarPerfil(p) { await gravar('perfil', { ...p, id: UNICO }); }

export async function lerConfig() {
  const salvo = await ler('config', UNICO);
  if (!salvo) return configPadrao();
  const padrao = configPadrao();
  const c = { ...padrao, ...salvo };
  // v0.1.0 tinha custos.transporte e custos.ferramentas em R$/mês: saíram (transporte agora é por obra).
  const antigos = salvo.custos || {};
  c.custos = {
    equipamentos: antigos.equipamentos || padrao.custos.equipamentos,
    outros: antigos.outros || 0
  };
  c.transporte = { ...padrao.transporte, ...(salvo.transporte || {}) };
  return c;
}
export async function salvarConfig(c) { await gravar('config', { ...c, id: UNICO }); }

/** meta: { id, ...valores } — ex.: lerMeta('assistente') -> { concluido, passo } */
export async function lerMeta(id) { return (await ler('meta', id)) || { id }; }
export async function salvarMeta(id, valores) { await gravar('meta', { ...(await lerMeta(id)), ...valores, id }); }

/** Regras fiscais do ano (padrão: o ano do relógio do celular). */
export function regras(ano = new Date().getFullYear()) { return regrasDoAno(ano, FISCAL); }

// ---------- parceiros (quem trabalha junto e recebe por diária) ----------

export async function listarParceiros() { return (await todos('parceiros')).sort((a, b) => (a.criadoEm || '').localeCompare(b.criadoEm || '')); }
export async function lerParceiro(id) { return id ? ler('parceiros', id) : null; }
export async function salvarParceiro(p) { await gravar('parceiros', p); }
export async function apagarParceiro(id) { await apagar('parceiros', id); }
export function novoParceiro() {
  return { id: novoId(), nome: '', cnpj: '', pix: '', diaria: 0, criadoEm: new Date().toISOString() };
}

// ---------- clientes ----------

export async function listarClientes() { return (await todos('clientes')).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')); }
export async function lerCliente(id) { return id ? ler('clientes', id) : null; }
export async function salvarCliente(c) { await gravar('clientes', c); }
export async function apagarCliente(id) { await apagar('clientes', id); }
export function novoCliente() { return { id: novoId(), nome: '', telefone: '', endereco: '', cpf: '' }; }

// ---------- orçamentos ----------

export const SITUACOES_ORCAMENTO = {
  rascunho: { ico: '✏️', nome: 'Rascunho' },
  enviado: { ico: '📤', nome: 'Enviado ao cliente' },
  aprovado: { ico: '👍', nome: 'Aprovado' },
  andamento: { ico: '🧱', nome: 'Em andamento' },
  concluido: { ico: '✅', nome: 'Concluído' },
  recusado: { ico: '❌', nome: 'Recusado' }
};

export const ETAPAS_SUGERIDAS = ['Alvenaria', 'Chapisco e reboco', 'Contrapiso', 'Piso', 'Azulejo', 'Acabamento', 'Telhado', 'Demolição'];

export async function listarOrcamentos() {
  return (await todos('orcamentos')).sort((a, b) => (b.criadoEm || '').localeCompare(a.criadoEm || ''));
}
export async function lerOrcamento(id) { return ler('orcamentos', id); }
export async function salvarOrcamento(o) { o.alteradoEm = new Date().toISOString(); await gravar('orcamentos', o); }
/** Apaga o orçamento e as fotos dele. */
export async function apagarOrcamento(id) {
  for (const f of await listarFotos(id)) await apagarFoto(f.id);
  await apagar('orcamentos', id);
}

// ---------- fotos da obra (regras em js/fotos.js) ----------

/** Fotos de uma obra ou, sem id, todas. */
export async function listarFotos(orcamentoId) { return orcamentoId ? porIndice('fotos', 'orcamentoId', orcamentoId) : todos('fotos'); }
/** Foto de obra do exemplo sai junto com o exemplo; a de obra de verdade fica. */
export async function salvarFoto(f) { await gravar('fotos', (await lerOrcamento(f.orcamentoId))?.exemplo ? { ...f, exemplo: true } : f); }
/** Foto que voltou da cópia: entra do jeito que estava. */
export async function trazerFoto(f) { await gravar('fotos', f); }
export async function apagarFoto(id) { await apagar('fotos', id); }

/** Orçamento novo (rascunho), já com o número seguinte deste celular. */
export async function novoOrcamento() {
  const cont = await lerMeta('contador');
  const numero = (cont.orcamento || 0) + 1;
  await salvarMeta('contador', { orcamento: numero });
  const config = await lerConfig();
  return {
    id: novoId(), numero, criadoEm: new Date().toISOString(),
    clienteId: null, situacao: 'rascunho', validadeDias: 15,
    km: null, deslocamentoModo: config.transporte.modo && config.transporte.modo !== 'nenhum' ? 'embutido' : 'nao',
    entrada: { valor: 0, recebimentoId: null },
    etapas: [], materiais: [], observacoes: ''
  };
}

export function novaEtapa(nome) {
  return {
    id: novoId(), nome, itens: [], diasEstimados: 0, deslocamento: 0,
    parceiroId: null, diasParceiroEstimados: 0, diasParceiro: [],
    situacao: 'aberta', divisao: null, cobradaEm: null, reciboEnviado: false
  };
}

// ---------- recebimentos (só a parte do dono deste celular) ----------

export const FORMAS_PAGAMENTO = {
  pix: '📱 Pix', dinheiro: '💵 Dinheiro', cartao: '💳 Cartão', transferencia: '🏦 Transferência'
};

export async function listarRecebimentos() {
  return (await todos('recebimentos')).sort((a, b) => (b.criadoEm || '').localeCompare(a.criadoEm || ''));
}
export async function lerRecebimento(id) { return ler('recebimentos', id); }
/** Dinheiro de obra ou de cliente do exemplo sai junto com o exemplo; o de verdade fica. */
export async function salvarRecebimento(r) {
  const deExemplo = !r.exemplo && ((r.orcamentoId && (await lerOrcamento(r.orcamentoId))?.exemplo) || (r.clienteId && (await lerCliente(r.clienteId))?.exemplo));
  await gravar('recebimentos', deExemplo ? { ...r, exemplo: true } : r);
}
export async function apagarRecebimento(id) { await apagar('recebimentos', id); }
export function novoRecebimento(campos) {
  return {
    id: novoId(), criadoEm: new Date().toISOString(),
    orcamentoId: null, etapaId: null, descricao: '', valor: 0,
    situacao: 'a-receber', data: null, forma: null,
    notaEmitida: false, numeroNota: '', tomador: { nome: '', cpf: '' },
    origem: 'proprio', reciboId: null,
    ...campos
  };
}

// ---------- agenda ----------

/**
 * Regras e anotações da agenda (meta 'agenda'): { sabado, folgas: [{ dia, motivo }], extras: [dia], compromissos: [{ id, dia, hora, texto, diaTodo }] }.
 * O dia em que cada obra começa fica no orçamento (orc.inicio). As contas ficam em js/agenda.js.
 */
export async function lerAgenda() { return { sabado: false, folgas: [], extras: [], compromissos: [], ...(await lerMeta('agenda')) }; }
export async function salvarAgenda(valores) { await salvarMeta('agenda', valores); }

// ---------- Obrigações (fase 4): store `checklist` guarda só o que foi feito ----------
// Registro: { id: 'das-2026-11' | 'relatorio-2026-11' | 'dasn-2026', feito: true, feitoEm: 'AAAA-MM-DD' }

export async function listarFeitos() { return new Set((await todos('checklist')).filter(x => x.feito).map(x => x.id)); }
export async function marcarFeito(id, feito = true, extra = {}) {
  // com o exemplo ligado, a marca é do exemplo (sai junto quando tirar o exemplo)
  const exemplo = !!(await lerMeta('exemplo')).carregado;
  if (feito) await gravar('checklist', { id, feito: true, feitoEm: hojeISO(), ...(exemplo ? { exemplo: true } : {}), ...extra });
  else await apagar('checklist', id);
  if (id.startsWith('das-')) await lancarDASPago(id.slice(4), feito);
}

/** DAS marcado como pago: lança o gasto da empresa e tira do guardado o que estava separado para ele. Desmarcado: desfaz os dois. */
async function lancarDASPago(ref, pago) {
  const movs = await listarMovimentos();
  for (const m of movs) if (m.dasPago === ref) await apagarMovimento(m.id);
  if (!pago) return;
  const nome = `DAS de ${nomeMes(Number(ref.slice(5, 7)))}`;
  const separado = guardado({ movimentos: movs.filter(m => m.dasPago !== ref) }).das[ref] || 0;
  if (separado > 0) await salvarMovimento(novoMovimento({ tipo: 'reserva', para: 'das', sentido: 'tirar', ref, conta: 'pj', categoria: 'reserva', valor: separado, dasPago: ref, descricao: `${nome} pago com o separado` }));
  // já lançou este mês à mão ou pela conta fixa "DAS"? então não lança de novo
  const mes = hojeISO().slice(0, 7);
  if (movs.some(m => m.tipo === 'saida' && m.categoria === 'das' && !m.dasPago && m.data.startsWith(mes))) return;
  const conta = (await listarContas()).find(c => c.categoria === 'das' && c.ativa !== false);
  await salvarMovimento(novoMovimento({ conta: 'pj', categoria: 'das', valor: dasMensal(regras(Number(ref.slice(0, 4)))), descricao: nome, dasPago: ref, ...(conta ? { contaId: conta.id } : {}) }));
}

/** Mês a partir do qual o app cobra as obrigações (o primeiro uso). Grava na primeira vez. */
export async function obrigacoesDesde() {
  const m = await lerMeta('obrigacoes');
  if (m.desde) return m.desde;
  const desde = hojeISO().slice(0, 7);
  await salvarMeta('obrigacoes', { desde });
  return desde;
}

// ---------- finanças (fase 6): movimentos, contas fixas, dívidas ----------

/** Regras da reserva (meta 'reserva', contas em js/reserva.js). usa: a pessoa já mexeu nela ou já guardou algum dinheiro. */
export async function lerReserva() { const m = await lerMeta('reserva'); return { ...RESERVA_PADRAO, ...m, usa: m.pct !== undefined }; }
export async function salvarReserva(valores) { await salvarMeta('reserva', valores); }

/** Categorias. conta: em qual conta costuma acontecer (pj = conta da empresa, pf = sua conta pessoal). */
export const CATEGORIAS = {
  saida: [
    { id: 'moradia', ico: '🏠', nome: 'Moradia', conta: 'pf', essencial: true },
    { id: 'agua-luz', ico: '💡', nome: 'Água, luz e gás', conta: 'pf', essencial: true },
    { id: 'mercado', ico: '🛒', nome: 'Mercado', conta: 'pf', essencial: true },
    { id: 'saude', ico: '💊', nome: 'Saúde e remédio', conta: 'pf', essencial: true },
    { id: 'transporte', ico: '🚌', nome: 'Transporte', conta: 'pf', essencial: true },
    { id: 'celular', ico: '📱', nome: 'Celular e internet', conta: 'pf', essencial: false },
    { id: 'escola', ico: '🎒', nome: 'Escola e filhos', conta: 'pf', essencial: true },
    { id: 'dividas', ico: '💳', nome: 'Dívida (parcela)', conta: 'pf', essencial: false },
    { id: 'lazer', ico: '🎉', nome: 'Lazer', conta: 'pf', essencial: false },
    { id: 'das', ico: '🧾', nome: 'DAS (MEI)', conta: 'pj', essencial: true },
    { id: 'combustivel', ico: '⛽', nome: 'Combustível da obra', conta: 'pj', essencial: false },
    { id: 'ferramentas', ico: '🔨', nome: 'Ferramentas e EPI', conta: 'pj', essencial: false },
    { id: 'ajudante', ico: '👷', nome: 'Ajudante', conta: 'pj', essencial: false },
    { id: 'material', ico: '🧱', nome: 'Material da obra', conta: 'pj', essencial: false },
    { id: 'outros', ico: '📦', nome: 'Outros', conta: 'pf', essencial: false }
  ],
  entrada: [
    { id: 'bico', ico: '🛠️', nome: 'Bico', conta: 'pf' },
    { id: 'beneficio', ico: '🏛️', nome: 'Benefício / aposentadoria', conta: 'pf' },
    { id: 'familia', ico: '👨‍👩‍👧', nome: 'Ajuda da família', conta: 'pf' },
    { id: 'venda', ico: '🏷️', nome: 'Venda de algo', conta: 'pf' },
    { id: 'outros', ico: '📦', nome: 'Outros', conta: 'pf' }
  ]
};
export function categoria(tipo, id) {
  return (CATEGORIAS[tipo] || []).find(c => c.id === id) || { id, ico: '📦', nome: 'Outros', conta: 'pf' };
}

export const TIPOS_DIVIDA = {
  cartao: { ico: '💳', nome: 'Cartão de crédito', juros: 14 },
  cheque: { ico: '🏦', nome: 'Cheque especial', juros: 7.5 },
  emprestimo: { ico: '💵', nome: 'Empréstimo pessoal', juros: 5 },
  consignado: { ico: '📄', nome: 'Consignado', juros: 1.8 },
  financiamento: { ico: '🚗', nome: 'Financiamento', juros: 2 },
  crediario: { ico: '🛍️', nome: 'Crediário / carnê de loja', juros: 6 },
  conta: { ico: '🧾', nome: 'Conta atrasada (luz, água…)', juros: 2 },
  pessoa: { ico: '🤝', nome: 'Emprestado de alguém', juros: 0 },
  outra: { ico: '📦', nome: 'Outra', juros: 3 }
};

/** Com o exemplo ligado, o que é criado agora é do exemplo (sai junto quando tirar o exemplo). */
async function marcarSeExemplo(store, obj) {
  if (obj.exemplo || !(await lerMeta('exemplo')).carregado) return obj;
  return (await ler(store, obj.id)) ? obj : { ...obj, exemplo: true };
}

export async function listarMovimentos() { return (await todos('movimentos')).sort((a, b) => (b.data || '').localeCompare(a.data || '') || (b.criadoEm || '').localeCompare(a.criadoEm || '')); }
export async function lerMovimento(id) { return ler('movimentos', id); }
export async function salvarMovimento(m) { await gravar('movimentos', await marcarSeExemplo('movimentos', m)); }
export async function apagarMovimento(id) { await apagar('movimentos', id); }
export function novoMovimento(campos = {}) {
  return { id: novoId(), tipo: 'saida', conta: 'pf', categoria: 'outros', valor: 0, data: hojeISO(), descricao: '', criadoEm: new Date().toISOString(), ...campos };
}

export async function listarContas() { return (await todos('contas')).sort((a, b) => (a.dia || 99) - (b.dia || 99)); }
export async function lerConta(id) { return ler('contas', id); }
export async function salvarConta(c) { await gravar('contas', await marcarSeExemplo('contas', c)); }
export async function apagarConta(id) { await apagar('contas', id); }
export function novaConta() { return { id: novoId(), nome: '', valor: 0, dia: 10, categoria: 'moradia', conta: 'pf', ativa: true }; }

export async function listarDividas() { return todos('dividas'); }
export async function lerDivida(id) { return ler('dividas', id); }
export async function salvarDivida(d) { await gravar('dividas', await marcarSeExemplo('dividas', d)); await anotarDivida(); }
export async function apagarDivida(id) { await apagar('dividas', id); await anotarDivida(); }
/** Guarda quanto deve ao todo neste mês (meta historicoDividas), para o gráfico de Dívidas. */
export async function anotarDivida() {
  const mes = hojeISO().slice(0, 7), antes = await lerMeta('historicoDividas');
  const total = (await listarDividas()).reduce((s, d) => s + Math.max(0, d.saldo || 0), 0);
  if (antes[mes] !== total && (total || Object.keys(antes).some(k => k !== 'id'))) await salvarMeta('historicoDividas', { [mes]: total });
}
export function novaDivida() {
  return { id: novoId(), credor: '', tipo: 'cartao', saldo: 0, parcela: 0, jurosMes: TIPOS_DIVIDA.cartao.juros, dia: 10, atrasada: false, observacao: '', criadaEm: hojeISO() };
}
