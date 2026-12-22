// extra.js — serviço a mais que o cliente pede com a obra já fechada (funções puras, testadas em tests/extra.test.js).
// Caminho: anota (o que é, valor, dias) → manda para o cliente → ele aprova → entra na obra, de um destes jeitos:
//   · junto com uma etapa aberta: vira um serviço dela e é cobrado com ela;
//   · numa etapa nova no fim: é cobrado separado (bom também para obra que já terminou).
// Depois de aprovado, quem vale é o serviço dentro da etapa (item com extra: true e extraId). orc.extras guarda só o pedido.
// O preço combinado não muda sozinho: o transporte dos dias a mais não é somado (diasSemExtra) e a entrada
// continua dividida só pelo valor de antes (entradaPorEtapa, em calculos.js).
import { totalItem, diasDaEquipe } from './calculos.js';

export const SITUACOES_EXTRA = {
  anotado: { ico: '✏️', nome: 'Anotado, falta mandar' },
  enviado: { ico: '⏰', nome: 'Esperando a resposta' },
  aprovado: { ico: '✅', nome: 'Aprovado' },
  recusado: { ico: '❌', nome: 'O cliente não quis' }
};

export const podeTerExtra = (orc) => ['aprovado', 'andamento', 'concluido'].includes(orc.situacao);

/** Dias da etapa sem os dos serviços extras (usado no transporte, que já estava no preço combinado). */
export function diasSemExtra(etapa) {
  return Math.max(0, (etapa.diasEstimados || 0) - etapa.itens.filter(i => i.extra).reduce((s, i) => s + (i.dias || 0), 0));
}

/** Serviços extras que estão dentro da etapa: [{ descricao, valor }]. */
export function extrasDaEtapa(etapa) { return (etapa.itens || []).filter(i => i.extra).map(i => ({ descricao: i.descricao, valor: totalItem(i) })); }

/** Frases curtas para o cartão da etapa: quais serviços a mais estão no valor dela. brl = formata dinheiro. */
export function frasesExtras(etapa, brl) {
  const l = extrasDaEtapa(etapa);
  if (l.length && l.length === etapa.itens.length) return ['➕ Serviço a mais que o cliente aprovou'];
  return l.map(x => `➕ Já com o serviço a mais: ${x.descricao}, ${brl(x.valor)}`);
}

/** Pedidos da obra, com o valor e a etapa de agora nos aprovados (o que foi tirado da etapa some da lista). */
export function extrasDaObra(orc) {
  return (orc.extras || []).map(x => {
    if (x.situacao !== 'aprovado') return { ...x };
    const etapa = orc.etapas.find(e => e.itens.some(i => i.extraId === x.id));
    if (!etapa) return null;
    const item = etapa.itens.find(i => i.extraId === x.id);
    return { ...x, descricao: item.descricao, valor: totalItem(item), dias: item.dias || 0, etapaId: etapa.id, etapaNome: etapa.nome, cobrada: etapa.situacao !== 'aberta' };
  }).filter(Boolean);
}

/** Soma (ou tira) dias da etapa para quem trabalha nela. */
function mudarDias(etapa, n) {
  const d = diasDaEquipe(etapa);
  if (!etapa.equipe && d.diasParceiro !== d.diasEu) etapa.diasAjustados = true;   // etapa antiga, com dias diferentes para cada um
  const mais = (v, vale) => Math.max(0, v + (vale ? n : 0));
  Object.assign(etapa, {
    equipe: d.equipe,
    diasEstimados: mais(etapa.diasEstimados || 0, true),
    diasEu: mais(d.diasEu, d.equipe !== 'parceiro'),
    diasParceiroEstimados: mais(d.diasParceiro, d.equipe !== 'eu'),
    diasAjudante: mais(d.diasAjudante, d.equipe === 'parceiro')
  });
}

/**
 * O cliente aprovou: põe o serviço na obra (muda orc). nova = etapa vazia para o fim da obra (de novaEtapa) ou null;
 * etapaId = etapa aberta que recebe o serviço. idItem = id do serviço. Devolve a etapa.
 */
export function aprovarExtra(orc, extraId, { etapaId = null, nova = null, idItem, agora }) {
  const x = orc.extras.find(e => e.id === extraId);
  const jaEsta = orc.etapas.find(e => e.itens.some(i => i.extraId === extraId));
  if (jaEsta) return jaEsta;   // já está na obra: não soma de novo
  const dias = x.dias || 0;
  const item = { id: idItem, tipo: 'empreitada', descricao: x.descricao, quantidade: 1, unidade: '', precoUnit: x.valor, dias, extra: true, extraId: x.id };
  let etapa = orc.etapas.find(e => e.id === etapaId && e.situacao === 'aberta');
  if (!etapa) {
    etapa = { ...nova, extra: true, deslocamento: 0, itens: [], diasEstimados: 0 };
    orc.etapas.push(etapa);
  }
  etapa.itens.push(item);
  mudarDias(etapa, dias);
  Object.assign(x, { situacao: 'aprovado', respondidoEm: agora });
  if (orc.situacao === 'concluido') {
    orc.situacao = 'andamento';
    if (orc.diasTrabalhados != null) orc.diasTrabalhados += dias;   // dias corrigidos à mão em "Quanto rende"
  }
  return etapa;
}

/** Tira da obra um extra ainda não cobrado e volta o pedido para "esperando a resposta". Devolve false se já foi cobrado. */
export function desfazerExtra(orc, extraId) {
  const x = (orc.extras || []).find(e => e.id === extraId);
  const etapa = orc.etapas.find(e => e.itens.some(i => i.extraId === extraId));
  if (!x || !etapa || etapa.situacao !== 'aberta') return false;
  const item = etapa.itens.find(i => i.extraId === extraId);
  Object.assign(x, { descricao: item.descricao, valor: totalItem(item), dias: item.dias || 0, situacao: 'enviado', respondidoEm: null });
  etapa.itens = etapa.itens.filter(i => i !== item);
  mudarDias(etapa, -(item.dias || 0));
  if (etapa.extra && !etapa.itens.length) orc.etapas = orc.etapas.filter(e => e !== etapa);
  if (orc.situacao === 'andamento' && orc.etapas.length && orc.etapas.every(e => e.situacao !== 'aberta')) {
    orc.situacao = 'concluido';
    if (orc.diasTrabalhados != null) orc.diasTrabalhados = Math.max(0, orc.diasTrabalhados - (item.dias || 0));
  }
  return true;
}
