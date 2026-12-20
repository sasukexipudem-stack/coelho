// dados.js — perfil, configurações, parceiros, clientes, orçamentos, recebimentos e meta.
// Telas usam isto, não o db.js direto.
import { ler, gravar, apagar, todos, novoId } from './db.js';
import { FISCAL } from '../config-fiscal.js';
import { regrasDoAno } from './calculos.js';
import { hojeISO } from './formato.js';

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
export async function apagarOrcamento(id) { await apagar('orcamentos', id); }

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
export async function salvarRecebimento(r) { await gravar('recebimentos', r); }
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

// ---------- Obrigações (fase 4): store `checklist` guarda só o que foi feito ----------
// Registro: { id: 'das-2026-11' | 'relatorio-2026-11' | 'dasn-2026', feito: true, feitoEm: 'AAAA-MM-DD' }

export async function listarFeitos() { return new Set((await todos('checklist')).filter(x => x.feito).map(x => x.id)); }
export async function marcarFeito(id, feito = true, extra = {}) {
  // com o exemplo ligado, a marca é do exemplo (sai junto quando tirar o exemplo)
  const exemplo = !!(await lerMeta('exemplo')).carregado;
  if (feito) await gravar('checklist', { id, feito: true, feitoEm: hojeISO(), ...(exemplo ? { exemplo: true } : {}), ...extra });
  else await apagar('checklist', id);
}

/** Mês a partir do qual o app cobra as obrigações (o primeiro uso). Grava na primeira vez. */
export async function obrigacoesDesde() {
  const m = await lerMeta('obrigacoes');
  if (m.desde) return m.desde;
  const desde = hojeISO().slice(0, 7);
  await salvarMeta('obrigacoes', { desde });
  return desde;
}
