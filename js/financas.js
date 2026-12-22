// financas.js — contas do controle financeiro (puras, com teste em tests/financas.test.js).
// Dinheiro em centavos. Juros em % ao mês (ex.: 8 = 8% ao mês).
//
// Caminho do dinheiro: cliente paga na conta PJ (do MEI) → o MEI paga o DAS e os gastos da obra pela PJ
// → passa um "salário" fixo para a conta PF (pessoal) → as contas da casa saem da PF.

import { somarMeses } from './obrigacoes.js';

/** Resumo de um mês. recebimentos: os do app (só 'recebido' contam como entrada da PJ). guardado: o que foi separado (reserva.js), menos o que voltou. */
export function resumoMes({ mes, recebimentos = [], movimentos = [] }) {
  const doMes = (d) => (d || '').startsWith(mes);
  const pj = { entrou: 0, saiu: 0, retirado: 0, guardado: 0 };
  const pf = { entrou: 0, saiu: 0, guardado: 0 };
  const porCategoria = {};
  for (const r of recebimentos) if (r.situacao === 'recebido' && doMes(r.data)) pj.entrou += r.valor || 0;
  for (const m of movimentos) {
    if (!doMes(m.data)) continue;
    const v = m.valor || 0;
    if (m.tipo === 'retirada') { pj.retirado += v; pf.entrou += v; continue; }
    const lado = m.conta === 'pj' ? pj : pf;
    if (m.tipo === 'entrada') lado.entrou += v;
    else if (m.tipo === 'reserva') lado.guardado += m.sentido === 'tirar' ? -v : v;
    else { lado.saiu += v; porCategoria[m.categoria || 'outros'] = (porCategoria[m.categoria || 'outros'] || 0) + v; }
  }
  pj.sobra = pj.entrou - pj.saiu - pj.retirado - pj.guardado;
  pf.sobra = pf.entrou - pf.saiu - pf.guardado;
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
 * Devolve { meses, jurosTotal, quitadas: [{ id, mes }], semFim, saldos } — saldos[n] = quanto ainda deve ao todo daqui a n meses.
 */
export function planoQuitacao(dividas, extra = 0, metodo = 'avalanche', limite = 600) {
  const ordem = ordenarDividas(dividas, metodo).map(d => ({ id: d.id, saldo: d.saldo, juros: d.jurosMes || 0, parcela: d.parcela || 0 }));
  const orcamento = ordem.reduce((s, d) => s + d.parcela, 0) + Math.max(0, extra);
  const quitadas = [], total = () => ordem.reduce((s, d) => s + d.saldo, 0), saldos = [total()];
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
    saldos.push(total());
  }
  const semFim = ordem.some(d => d.saldo > 0);
  return { meses: semFim ? Infinity : mes, jurosTotal: semFim ? Infinity : jurosTotal, quitadas, semFim, saldos };
}

/**
 * Quanto devia ao todo, mês a mês, até hoje: { inicio: 'AAAA-MM', valores } (o último é o de hoje).
 * anotado: { 'AAAA-MM': total } (meta historicoDividas). Mês sem anotação repete o anterior. No máximo `limite` meses para trás.
 * Começa no primeiro mês com dívida: antes disso a pessoa só não tinha anotado.
 */
export function historicoDaDivida(anotado, mesHoje, totalHoje, limite = 12) {
  const antes = Object.keys(anotado || {}).filter(m => /^\d{4}-\d{2}$/.test(m) && m < mesHoje).sort();
  while (antes.length && !anotado[antes[0]]) antes.shift();
  const maisAntigo = somarMeses(mesHoje, -limite), valores = [];
  let inicio = antes[0] || mesHoje, ultimo = 0;
  for (let m = inicio; m < mesHoje; m = somarMeses(m, 1)) { ultimo = anotado[m] ?? ultimo; if (m >= maisAntigo) valores.push(ultimo); }
  if (inicio < maisAntigo) inicio = maisAntigo;
  return { inicio, valores: [...valores, totalHoje] };
}

/**
 * Para onde foi o dinheiro num mês: { total, categorias: [{ id, valor, parte }], antes, subiu }.
 * antes: total do mês anterior; com `ateDia` (mês em andamento), compara só até o mesmo dia. subiu: { id, valor } que mais aumentou (R$ 20 ou mais).
 */
export function paraOndeFoi(movimentos, mes, ateDia = 31) {
  const soma = (m) => resumoMes({ mes: m, movimentos: movimentos.filter(x => Number((x.data || '').slice(8)) <= ateDia) }).porCategoria;
  const agora = soma(mes), passado = soma(somarMeses(mes, -1));
  const total = Object.values(agora).reduce((s, v) => s + v, 0), antes = Object.values(passado).reduce((s, v) => s + v, 0);
  const categorias = Object.entries(agora).map(([id, valor]) => ({ id, valor, parte: valor / total })).sort((a, b) => b.valor - a.valor);
  const subiu = categorias.map(c => ({ id: c.id, valor: c.valor - (passado[c.id] || 0) })).sort((a, b) => b.valor - a.valor)[0];
  return { total, categorias, antes, subiu: antes && subiu?.valor >= 20_00 ? subiu : null };
}

/**
 * Quanto passar por mês da conta PJ para a PF (o seu "salário").
 * Pega a média recebida nos meses com dado, tira o DAS, os gastos da obra e uma reserva para os meses fracos.
 * pctRecebido: a parte de cada recebimento que a pessoa escolheu guardar (reserva.js); sem ela, 15% do que sobra.
 */
export function sugestaoRetirada({ recebidoPorMes = [], gastosPJMes = 0, das = 0, reserva = 0.15, pctRecebido }) {
  const meses = recebidoPorMes.filter(v => v > 0);
  if (!meses.length) return { media: 0, valor: 0, reservaMes: 0, poucosDados: true };
  const media = Math.round(meses.reduce((s, v) => s + v, 0) / meses.length);
  const livre = Math.max(0, media - das - gastosPJMes);
  const reservaMes = pctRecebido ? Math.min(livre, Math.round(media * pctRecebido / 100)) : Math.round(livre * reserva);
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

  const deducoesCompleto = (deducoes.dependentes || 0) * ir.deducaoDependente + (deducoes.saude || 0);
  const { descontoSimplificado, reducao: red, simplificado, completo, melhor, imposto } = irAnual({ tributavel, deducoesCompleto, ano, ir });
  return {
    lucro, isento, tributavelMEI, tributavel,
    descontoSimplificado, deducoesCompleto, reducao: red,
    simplificado, completo, melhor, imposto,
    obrigaDeclarar: tributavel > ir.limiteDeclaracao,
    situacao: imposto === 0 ? 'isento' : red > 0 ? 'reducao' : 'paga'
  };
}

/** Declaração anual: simplificado (20% com teto) × completo (deduções sem teto), com a redução da Lei 15.270. */
export function irAnual({ tributavel = 0, deducoesCompleto = 0, ano = 9999, ir }) {
  const descontoSimplificado = Math.min(Math.round(tributavel * 0.2), ir.descontoSimplificadoMax);
  const reducao = ir.reducao && ano >= ir.reducao.desde ? reducaoIR(tributavel, ir) : 0;
  const final = (base) => { const imp = impostoTabela(Math.max(0, base), ir.tabelaAnual); return imp - Math.min(reducao, imp); };
  const simplificado = final(tributavel - descontoSimplificado);
  const completo = final(tributavel - deducoesCompleto);
  return { descontoSimplificado, reducao, simplificado, completo, melhor: completo < simplificado ? 'completo' : 'simplificado', imposto: Math.min(simplificado, completo) };
}

// ---------- sem MEI: autônomo no CPF ----------

/** INSS do autônomo no mês (só nos meses em que trabalhou). Simplificado: 11% do mínimo. Normal: 20% do ganho, entre o mínimo e o teto. */
export function inssAutonomoMes(receita, plano, r) {
  if (!(receita > 0)) return 0;
  const a = r.autonomo;
  if (plano === 'normal') return Math.round(a.inssNormal * Math.min(Math.max(receita, r.salarioMinimo), a.tetoINSS));
  return Math.round(a.inssSimplificado * r.salarioMinimo);
}

/** Carnê-leão do mês: tabela mensal sobre (recebido − o maior entre [gastos do livro caixa + INSS + dependentes] e o desconto simplificado), menos a redução da Lei 15.270. */
export function carneLeaoMes({ receita = 0, despesas = 0, inss = 0, dependentes = 0, ano = 9999, cl }) {
  if (!(receita > 0)) return 0;
  const base = Math.max(0, receita - Math.max(despesas + inss + dependentes * cl.dependente, cl.descontoSimplificado || 0));
  const imp = impostoTabela(base, cl.tabela);
  const rd = cl.reducao;
  const red = !rd || ano < rd.desde ? 0 : receita <= rd.ate ? rd.maxima : receita <= rd.fim ? Math.max(0, Math.round(rd.constante - rd.fator * receita)) : 0;
  return imp - Math.min(red, imp);
}

/** ISS da prefeitura no mês: % do serviço, valor fixo por ano (dividido em 12) ou nada. */
export function issAutonomoMes(receita, iss = {}) {
  if (iss.modo === 'nao') return 0;
  if (iss.modo === 'fixo') return Math.round((iss.fixoAno || 0) / 12);
  return receita > 0 ? Math.round(receita * (iss.porcento ?? 0)) : 0;
}

/**
 * Tudo o que o autônomo sem MEI paga no ano: INSS, carnê-leão e ISS mês a mês, e o acerto na declaração.
 * receitas/despesas: 12 valores (centavos) por mês; meses: quantos meses contar (do 1º em diante).
 * Gasto do livro caixa maior que o recebido no mês passa para o mês seguinte (no mesmo ano).
 */
export function estimativaAutonomo({ receitas = [], despesas = [], meses = 12, plano = 'simplificado', iss = {}, outrosRendimentos = 0, deducoes = {}, ano = 9999, r }) {
  const lista = [];
  let sobraGasto = 0;
  for (let m = 0; m < meses; m++) {
    const receita = receitas[m] || 0;
    const gasto = (despesas[m] || 0) + sobraGasto;
    const usado = Math.min(gasto, receita);
    sobraGasto = gasto - usado;
    const inss = inssAutonomoMes(receita, plano, r);
    const carneLeao = carneLeaoMes({ receita, despesas: usado, inss, dependentes: deducoes.dependentes || 0, ano, cl: r.autonomo.carneLeao });
    lista.push({ mes: m + 1, receita, livroCaixa: usado, inss, carneLeao, iss: issAutonomoMes(receita, iss) });
  }
  const soma = (k) => lista.reduce((s, x) => s + x[k], 0);
  const faturamento = soma('receita'), livroCaixa = soma('livroCaixa'), inss = soma('inss'), carneLeao = soma('carneLeao'), issTotal = soma('iss');
  const tributavel = faturamento + outrosRendimentos;
  const deducoesCompleto = livroCaixa + inss + (deducoes.dependentes || 0) * r.ir.deducaoDependente + (deducoes.saude || 0);
  const anual = irAnual({ tributavel, deducoesCompleto, ano, ir: r.ir });
  return {
    meses: lista, faturamento, livroCaixa, inss, carneLeao, iss: issTotal, tributavel, deducoesCompleto,
    ir: anual,
    acerto: anual.imposto - carneLeao,              // > 0: paga na declaração; < 0: recebe de volta (restituição)
    total: inss + issTotal + anual.imposto,         // custo de verdade no ano
    obrigaDeclarar: tributavel > r.ir.limiteDeclaracao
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

// ---------- virar ME (Simples Nacional) ----------

/** Alíquota efetiva do Simples: (receita de 12 meses × alíquota − parcela a deduzir) ÷ receita. */
export function aliquotaEfetiva(rbt12, tabela) {
  if (!(rbt12 > 0)) return tabela[0][1];
  const [, aliq, ded] = tabela.find(([ate]) => rbt12 <= ate) || tabela[tabela.length - 1];
  return (rbt12 * aliq - ded) / rbt12;
}

/**
 * Quanto custa por ano ser ME (obra = Anexo IV): DAS sobre o faturamento, INSS do pró-labore
 * (20% da empresa + 11% do dono), IR do pró-labore (tabela mensal) e o contador.
 * O que sobra o dono tira como lucro, sem imposto de renda (com a contabilidade em dia).
 */
export function custoME({ faturamento = 0, proLabore, contador, r }) {
  const me = r.me;
  const pl = proLabore ?? r.salarioMinimo;
  const mensal = contador ?? me.contadorPadrao;
  const aliquota = aliquotaEfetiva(faturamento, me.anexoIV);
  const das = Math.round(faturamento * aliquota);
  const cpp = Math.round(pl * me.cpp) * 12;
  const inssSocio = Math.round(pl * me.inssSocio) * 12;
  const irProLabore = carneLeaoMes({ receita: pl, inss: Math.round(pl * me.inssSocio), ano: r.ano, cl: r.autonomo.carneLeao }) * 12;
  const contadorAno = mensal * 12;
  const impostos = das + cpp + inssSocio + irProLabore;
  return { aliquota, das, cpp, inssSocio, irProLabore, contador: contadorAno, impostos, total: impostos + contadorAno, passaLimiteME: faturamento > me.limiteME };
}

/**
 * Quanto custa o ano em que passou do limite do MEI.
 * ate20: DAS a mais sobre o excesso (alíquota da 1ª faixa do anexo). acima20: o ano inteiro vira ME:
 * DAS de ME sobre tudo menos os DAS do MEI já pagos (fora juros e multa, que o contador calcula).
 */
export function custoExcesso({ situacao, dasMEIPagos = 0, r }) {
  const primeira = r.me.anexoIV[0][1];
  if (situacao.caso === 'ate20') return Math.round(situacao.excesso * primeira);
  if (situacao.caso === 'acima20') return Math.max(0, Math.round(situacao.total * aliquotaEfetiva(situacao.total, r.me.anexoIV)) - dasMEIPagos);
  return 0;
}

