// financas.js — contas do controle financeiro (puras, com teste em tests/financas.test.js).
// Dinheiro em centavos. Juros em % ao mês (ex.: 8 = 8% ao mês).
//
// Caminho do dinheiro: cliente paga na conta PJ (do MEI) → o MEI paga o DAS e os gastos da obra pela PJ
// → passa um "salário" fixo para a conta PF (pessoal) → as contas da casa saem da PF.

/** Resumo de um mês. recebimentos: os do app (só 'recebido' contam como entrada da PJ). */
export function resumoMes({ mes, recebimentos = [], movimentos = [] }) {
  const doMes = (d) => (d || '').startsWith(mes);
  const pj = { entrou: 0, saiu: 0, retirado: 0 };
  const pf = { entrou: 0, saiu: 0 };
  const porCategoria = {};
  for (const r of recebimentos) if (r.situacao === 'recebido' && doMes(r.data)) pj.entrou += r.valor || 0;
  for (const m of movimentos) {
    if (!doMes(m.data)) continue;
    const v = m.valor || 0;
    if (m.tipo === 'retirada') { pj.retirado += v; pf.entrou += v; continue; }
    const lado = m.conta === 'pj' ? pj : pf;
    if (m.tipo === 'entrada') lado.entrou += v;
    else { lado.saiu += v; porCategoria[m.categoria || 'outros'] = (porCategoria[m.categoria || 'outros'] || 0) + v; }
  }
  pj.sobra = pj.entrou - pj.saiu - pj.retirado;
  pf.sobra = pf.entrou - pf.saiu;
  return { mes, pj, pf, porCategoria };
}

/** Juros de um mês sobre o saldo. */
export function jurosDoMes(saldo, jurosMes) {
  return Math.round(saldo * (jurosMes || 0) / 100);
}

/**
 * Quantos meses para quitar pagando `pagamento` por mês. Infinity se o pagamento não cobre nem os juros.
 * Também devolve o total de juros pago.
 */
export function mesesParaQuitar(saldo, jurosMes, pagamento, limite = 600) {
  let s = saldo, meses = 0, juros = 0;
  if (s <= 0) return { meses: 0, juros: 0 };
  if (pagamento <= jurosDoMes(s, jurosMes)) return { meses: Infinity, juros: Infinity };
  while (s > 0 && meses < limite) {
    const j = jurosDoMes(s, jurosMes);
    juros += j;
    s = s + j - pagamento;
    meses++;
  }
  return s > 0 ? { meses: Infinity, juros: Infinity } : { meses, juros };
}

/**
 * Ordem para pagar as dívidas.
 * 'avalanche' = a de juros mais alto primeiro (paga menos juros no total).
 * 'bola-de-neve' = a menor primeiro (acaba uma logo e dá ânimo).
 * Em qualquer método, a que está atrasada e cobra juros vem antes da que não cobra.
 */
export function ordenarDividas(dividas, metodo = 'avalanche') {
  const ativas = dividas.filter(d => (d.saldo || 0) > 0);
  return [...ativas].sort((a, b) => {
    if (metodo === 'bola-de-neve') return a.saldo - b.saldo || b.jurosMes - a.jurosMes;
    return (b.jurosMes || 0) - (a.jurosMes || 0) || a.saldo - b.saldo;
  });
}

/**
 * Simula o plano: todo mês paga a parcela mínima de cada dívida e põe `extra` na primeira da ordem.
 * Quando uma acaba, a parcela dela passa a ir para a próxima ("efeito bola de neve").
 * Dívida sem parcela (ex.: emprestado de alguém) só recebe o que sobra do extra.
 * Devolve { meses, jurosTotal, quitadas: [{ id, mes }], semFim }.
 */
export function planoQuitacao(dividas, extra = 0, metodo = 'avalanche', limite = 600) {
  const ordem = ordenarDividas(dividas, metodo).map(d => ({ id: d.id, saldo: d.saldo, juros: d.jurosMes || 0, parcela: d.parcela || 0 }));
  const orcamento = ordem.reduce((s, d) => s + d.parcela, 0) + Math.max(0, extra);
  const quitadas = [];
  let mes = 0, jurosTotal = 0;
  while (ordem.some(d => d.saldo > 0) && mes < limite) {
    mes++;
    for (const d of ordem) {
      if (d.saldo <= 0) continue;
      const j = jurosDoMes(d.saldo, d.juros);
      d.saldo += j; jurosTotal += j;
    }
    let caixa = orcamento;
    // primeiro as parcelas mínimas
    for (const d of ordem) {
      if (d.saldo <= 0) continue;
      const pago = Math.min(d.parcela, d.saldo, caixa);
      d.saldo -= pago; caixa -= pago;
    }
    // o que sobra vai para a primeira da ordem que ainda deve
    for (const d of ordem) {
      if (caixa <= 0) break;
      if (d.saldo <= 0) continue;
      const pago = Math.min(d.saldo, caixa);
      d.saldo -= pago; caixa -= pago;
    }
    for (const d of ordem) if (d.saldo <= 0 && !quitadas.some(q => q.id === d.id)) quitadas.push({ id: d.id, mes });
  }
  const semFim = ordem.some(d => d.saldo > 0);
  return { meses: semFim ? Infinity : mes, jurosTotal: semFim ? Infinity : jurosTotal, quitadas, semFim };
}

/**
 * Quanto passar por mês da conta PJ para a PF (o seu "salário").
 * Pega a média recebida nos meses com dado, tira o DAS, os gastos da obra e uma reserva para os meses fracos.
 */
export function sugestaoRetirada({ recebidoPorMes = [], gastosPJMes = 0, das = 0, reserva = 0.15 }) {
  const meses = recebidoPorMes.filter(v => v > 0);
  if (!meses.length) return { media: 0, valor: 0, reservaMes: 0, poucosDados: true };
  const media = Math.round(meses.reduce((s, v) => s + v, 0) / meses.length);
  const livre = Math.max(0, media - das - gastosPJMes);
  const reservaMes = Math.round(livre * reserva);
  const valor = Math.floor((livre - reservaMes) / 1000) * 1000; // arredonda para baixo em R$ 10
  return { media, livre, reservaMes, valor: Math.max(0, valor), poucosDados: meses.length < 3 };
}

/**
 * Gastos do dia a dia (mercado, farmácia, lazer…): média por mês dos que não são conta fixa nem parcela de dívida.
 * meses: lista 'AAAA-MM' para tirar a média (os últimos meses fechados).
 */
export function mediaDiaADia(movimentos, meses) {
  const soma = (mes) => movimentos.filter(m => m.tipo === 'saida' && m.conta !== 'pj' && !m.contaId && m.categoria !== 'dividas' && (m.data || '').startsWith(mes)).reduce((s, m) => s + m.valor, 0);
  const valores = meses.map(soma).filter(v => v > 0);
  return valores.length ? Math.round(valores.reduce((s, v) => s + v, 0) / valores.length) : 0;
}

/**
 * Plano do mês da casa: quanto entra na PF, quanto é fixo, quanto vai para dívidas e o que sobra.
 * contas: fixas ativas da PF; dividas: com parcela.
 */
export function planoDoMes({ rendaPF = 0, contas = [], dividas = [], diaADia = 0 }) {
  const ativas = contas.filter(c => c.ativa !== false && c.conta !== 'pj');
  const essenciais = ativas.filter(c => c.essencial !== false).reduce((s, c) => s + (c.valor || 0), 0);
  const outrasContas = ativas.filter(c => c.essencial === false).reduce((s, c) => s + (c.valor || 0), 0);
  const parcelas = dividas.filter(d => d.saldo > 0).reduce((s, d) => s + Math.min(d.parcela || 0, d.saldo), 0);
  const sobra = rendaPF - essenciais - outrasContas - parcelas - diaADia;
  return { rendaPF, essenciais, outrasContas, parcelas, diaADia, sobra };
}

/**
 * Imposto de renda da pessoa física do MEI (estimativa simples, sem contador).
 * lucro = faturamento − gastos da empresa; isento = faturamento × 32% (serviços);
 * tributável = o que passar do isento. Até `isencaoAnual` de tributável no ano, não paga IR.
 */
export function estimativaIR({ faturamento = 0, despesas = 0, outrosRendimentos = 0, deducoes = {}, ano = 9999, ir }) {
  const lucro = Math.max(0, faturamento - despesas);
  const isento = Math.min(lucro, Math.round(faturamento * ir.presuncaoServicos));
  const tributavelMEI = lucro - isento;
  const tributavel = tributavelMEI + outrosRendimentos;

  // modelo simplificado: 20% de desconto (com teto). Completo: dependentes + saúde (sem teto).
  const descontoSimplificado = Math.min(Math.round(tributavel * 0.2), ir.descontoSimplificadoMax);
  const deducoesCompleto = (deducoes.dependentes || 0) * ir.deducaoDependente + (deducoes.saude || 0);
  const red = ir.reducao && ano >= ir.reducao.desde ? reducaoIR(tributavel, ir) : 0;
  const final = (base) => { const imp = impostoTabela(Math.max(0, base), ir.tabelaAnual); return imp - Math.min(red, imp); };
  const simplificado = final(tributavel - descontoSimplificado);
  const completo = final(tributavel - deducoesCompleto);
  const melhor = completo < simplificado ? 'completo' : 'simplificado';
  const imposto = Math.min(simplificado, completo);
  return {
    lucro, isento, tributavelMEI, tributavel,
    descontoSimplificado, deducoesCompleto, reducao: red,
    simplificado, completo, melhor, imposto,
    obrigaDeclarar: tributavel > ir.limiteDeclaracao,
    situacao: imposto === 0 ? 'isento' : red > 0 ? 'reducao' : 'paga'
  };
}

/** Imposto pela tabela progressiva anual ([até, alíquota, parcela a deduzir], centavos). */
export function impostoTabela(base, tabela) {
  const faixa = tabela.find(([ate]) => base <= ate) || tabela[tabela.length - 1];
  return Math.max(0, Math.round(base * faixa[1] - faixa[2]));
}

/** Redução da Lei 15.270/2025 pelos rendimentos tributáveis do ano. */
export function reducaoIR(rendimentos, ir) {
  const r = ir.reducao;
  if (rendimentos <= ir.isencaoAnual) return r.maxima;
  if (rendimentos <= ir.reducaoAte) return Math.max(0, Math.round(r.constante - r.fator * rendimentos));
  return 0;
}
