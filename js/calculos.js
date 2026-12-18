// calculos.js — funções puras (sem tela, sem banco). Testadas em tests/calculos.test.js.
// Todo dinheiro em CENTAVOS (inteiro). Datas no formato 'AAAA-MM-DD'.

// ---------- Regras do ano ----------

/** Regras fiscais do ano. Se o ano não existe na tabela, usa o mais próximo e marca aproximado=true. */
export function regrasDoAno(ano, tabela) {
  if (tabela[ano]) return { ...tabela[ano], ano, aproximado: false };
  const anos = Object.keys(tabela).map(Number).sort((a, b) => a - b);
  const anteriores = anos.filter(a => a < ano);
  const usado = anteriores.length ? anteriores[anteriores.length - 1] : anos[0];
  return { ...tabela[usado], ano: usado, aproximado: true };
}

/** Valor do DAS do mês (boleto do MEI) em centavos. */
export function dasMensal(regras) {
  const d = regras.das;
  return Math.round(regras.salarioMinimo * d.inss) + d.iss + d.cbsIbs;
}

// ---------- Rateio dos custos fixos (o "repasse") ----------

/**
 * Ferramentas e EPI por mês: cada item marcado vale preço ÷ meses que dura.
 * lista: [{ preco (centavos), meses, usa }]
 */
export function equipamentoMensal(lista) {
  const soma = (lista || []).filter(i => i.usa && i.meses > 0).reduce((s, i) => s + i.preco / i.meses, 0);
  return Math.round(soma);
}

/** Custo fixo do mês = DAS + ferramentas/EPI (lista) + outros. O transporte vai em cada orçamento. */
export function custoFixoMensal(custos, regras) {
  const c = custos || {};
  return dasMensal(regras) + equipamentoMensal(c.equipamentos) + (c.outros || 0);
}

/** Quanto cada dia de trabalho precisa render a mais para pagar os custos fixos (arredonda para cima). */
export function custoPorDia(custos, regras, diasPorMes) {
  if (!diasPorMes || diasPorMes <= 0) return 0;
  return Math.ceil(custoFixoMensal(custos, regras) / diasPorMes);
}

// ---------- Transporte até a obra (calculado por orçamento) ----------

/**
 * Gasto de ida e volta até a obra durante a obra toda, em centavos.
 * transporte: { modo: 'carro'|'moto'|'onibus'|'nenhum', precoCombustivel (centavos/litro), kmPorLitro, passagemDia (centavos) }
 * km = distância de casa até a obra (só ida). dias = dias de obra.
 */
export function custoDeslocamento(transporte, km, dias) {
  const t = transporte || {};
  if (!dias || dias <= 0) return 0;
  if (t.modo === 'carro' || t.modo === 'moto') {
    if (!km || !t.kmPorLitro) return 0;
    return Math.round(km * 2 * dias * t.precoCombustivel / t.kmPorLitro);
  }
  if (t.modo === 'onibus') return (t.passagemDia || 0) * dias;
  return 0;
}

// ---------- Teto do MEI ----------

/**
 * Teto do ano. Se o MEI abriu nesse ano: teto / 12 × meses de atividade
 * (o mês de abertura conta inteiro). Aberto antes: teto cheio. Aberto depois: 0.
 */
export function tetoDoAno(regras, ano, dataAbertura) {
  if (!dataAbertura) return regras.tetoAnualMEI;
  const [a, m] = dataAbertura.split('-').map(Number);
  if (a < ano) return regras.tetoAnualMEI;
  if (a > ano) return 0;
  const meses = 12 - m + 1;
  return Math.round(regras.tetoAnualMEI * meses / 12);
}

/** Limite máximo com a tolerância (acima disso o desenquadramento é retroativo). */
export function tetoComTolerancia(regras, teto) {
  return Math.round(teto * (1 + regras.toleranciaExcesso));
}

/**
 * Faixa da barra do teto: verde até 70%, amarelo de 70% a 90%, vermelho acima de 90%.
 * 'passou' = acima do teto, 'grave' = acima do teto + tolerância.
 */
export function faixaTeto(recebido, teto, tolerancia = 0.20) {
  if (!teto) return { pct: 0, faixa: 'sem-teto' };
  const pct = recebido / teto;
  let faixa = 'verde';
  if (pct > 1 + tolerancia) faixa = 'grave';
  else if (pct > 1) faixa = 'passou';
  else if (pct >= 0.9) faixa = 'vermelho';
  else if (pct >= 0.7) faixa = 'amarelo';
  return { pct, faixa };
}

// ---------- Projeção ----------

function diaUTC(iso) {
  const [a, m, d] = iso.split('-').map(Number);
  return Date.UTC(a, m - 1, d) / 86400000;
}

/**
 * "No ritmo atual, você chega a R$ X no fim do ano."
 * Conta do início do ano (ou da abertura, se foi nesse ano) até hoje e estica até 31/12.
 * poucosDados = menos de 30 dias de atividade (a conta ainda não é confiável).
 */
export function projecaoAnual(recebido, hojeISO, dataAbertura) {
  const ano = Number(hojeISO.slice(0, 4));
  let inicio = `${ano}-01-01`;
  if (dataAbertura && dataAbertura.slice(0, 4) === String(ano) && dataAbertura > inicio) inicio = dataAbertura;
  const fim = `${ano}-12-31`;
  const decorridos = diaUTC(hojeISO) - diaUTC(inicio) + 1;
  const total = diaUTC(fim) - diaUTC(inicio) + 1;
  if (decorridos <= 0) return { valor: recebido, poucosDados: true };
  return {
    valor: Math.round(recebido / decorridos * total),
    poucosDados: decorridos < 30
  };
}
