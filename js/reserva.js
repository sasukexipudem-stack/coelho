// reserva.js — dinheiro separado: o DAS de cada mês e a reserva para os meses fracos (contas puras, com teste em tests/reserva.test.js).
// O app não guarda dinheiro: só anota o que a pessoa separou, num movimento
// { tipo: 'reserva', para: 'das' | 'reserva', sentido: 'guardar' | 'tirar', conta: 'pj' | 'pf' (de onde saiu ou para onde foi), ref: 'AAAA-MM' (mês do DAS), valor, data }.

/** meta 'reserva': pct do recebimento, se separa o DAS, se lembra a cada "Recebi", meta em centavos e o que já tinha antes do app. */
export const RESERVA_PADRAO = { pct: 10, das: true, lembrar: true, meta: 0, inicial: 0 };

/** Maior parte de um recebimento que o app sugere separar para o DAS (recebimento pequeno não some todo no DAS). */
const TETO_DAS = 0.3;

/** Quanto tem separado agora: { reserva, das: { 'AAAA-MM': centavos }, totalDAS }. */
export function guardado({ movimentos = [], inicial = 0 }) {
  const das = {};
  let reserva = inicial;
  for (const m of movimentos) {
    if (m.tipo !== 'reserva') continue;
    const v = m.sentido === 'tirar' ? -m.valor : m.valor;
    if (m.para === 'das') das[m.ref] = (das[m.ref] || 0) + v;
    else reserva += v;
  }
  return { reserva, das, totalDAS: Object.values(das).reduce((s, v) => s + Math.max(0, v), 0) };
}

/** DAS ainda não pagos, do mais antigo para o mais novo: [{ ref, prazo, valor, tem, falta }]. obrigacoes: lista de listarObrigacoes(). */
export function dasEmAberto(obrigacoes = [], separado = {}) {
  return obrigacoes.filter(o => o.tipo === 'das' && o.situacao !== 'feito')
    .sort((a, b) => a.prazo.localeCompare(b.prazo))
    .map(o => { const tem = Math.max(0, separado[o.ref] || 0); return { ref: o.ref, prazo: o.prazo, valor: o.valor, tem, falta: Math.max(0, o.valor - tem) }; });
}

/** Divide um valor entre os DAS em aberto, enchendo primeiro o mais antigo: [{ ref, valor }]. */
export function repartirDAS(valor, abertos) {
  const partes = [];
  for (const d of abertos) {
    const v = Math.min(valor, d.falta);
    if (v > 0) { partes.push({ ref: d.ref, valor: v }); valor -= v; }
  }
  return partes;
}

/**
 * Quanto separar de um dinheiro que acabou de entrar: { das: [{ ref, valor }], valorDAS, reserva, total }.
 * Primeiro o que falta para os DAS em aberto (até 30% do que entrou); depois a parte da reserva, em reais cheios, até a meta.
 */
export function quantoSeparar({ valor, abertos = [], reservaAtual = 0, config = RESERVA_PADRAO }) {
  const das = config.das ? repartirDAS(Math.round(valor * TETO_DAS), abertos) : [];
  const valorDAS = das.reduce((s, d) => s + d.valor, 0);
  const cabe = config.meta ? Math.max(0, config.meta - reservaAtual) : Infinity;
  const reserva = Math.min(cabe, Math.round(valor * config.pct / 100_00) * 100);
  return { das, valorDAS, reserva, total: valorDAS + reserva };
}

/** Quantos dias de despesa da casa a reserva paga (null sem saber quanto a casa gasta). */
export function diasDeReserva(reserva, custoMes) {
  return custoMes > 0 ? Math.floor(reserva / custoMes * 30) : null;
}
