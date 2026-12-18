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

// ---------- Orçamento: área, itens, etapas ----------

export function arredonda2(n) { return Math.round(n * 100) / 100; }

/** Área em m²: soma das medidas (a × b) menos os descontos (portas, janelas). Nunca negativa. */
export function areaTotal(medidas, descontos) {
  const soma = (l) => (l || []).reduce((s, m) => s + (m.a || 0) * (m.b || 0), 0);
  return Math.max(0, arredonda2(soma(medidas) - soma(descontos)));
}

/** Total de um item: quantidade × preço (empreitada: quantidade 1). */
export function totalItem(item) {
  return Math.round((item.quantidade || 0) * (item.precoUnit || 0));
}

export function totalItens(itens) {
  return (itens || []).reduce((s, i) => s + totalItem(i), 0);
}

/** Valor da etapa para o cliente = serviços + deslocamento (se o orçamento cobra deslocamento). */
export function valorEtapa(etapa, modoDeslocamento) {
  const desloc = modoDeslocamento === 'nao' ? 0 : (etapa.deslocamento || 0);
  return totalItens(etapa.itens) + desloc;
}

export function totalOrcamento(orc) {
  return (orc.etapas || []).reduce((s, e) => s + valorEtapa(e, orc.deslocamentoModo), 0);
}

/** "Isso equivale a X diárias" (1 casa decimal). */
export function equivalenteDiarias(valor, diaria) {
  if (!diaria) return 0;
  return Math.round(valor / diaria * 10) / 10;
}

/**
 * Confere se a etapa paga a diária do responsável + o custo fixo do dia + as diárias do parceiro + o deslocamento.
 * Devolve { minimo, sobra, porDia, abaixo }: sobra = o que fica para o responsável; porDia = sobra ÷ dias.
 */
export function conferirEtapa({ valor, dias, diaria, custoDia, diasParceiro = 0, diariaParceiro = 0, deslocamento = 0 }) {
  const minimo = (dias || 0) * ((diaria || 0) + (custoDia || 0)) + diasParceiro * diariaParceiro + deslocamento;
  const sobra = valor - diasParceiro * diariaParceiro - deslocamento;
  const porDia = dias ? Math.round(sobra / dias) : 0;
  return { minimo, sobra, porDia, abaixo: valor < minimo };
}

// ---------- Entrada e divisão da etapa com o parceiro ----------

/**
 * Divide a entrada entre as etapas na proporção do valor de cada uma.
 * A última etapa fica com a sobra dos centavos, para a soma fechar exato. Entrada maior que o total é limitada ao total.
 */
export function ratearEntrada(entrada, valores) {
  const total = valores.reduce((s, v) => s + v, 0);
  if (!entrada || !total) return valores.map(() => 0);
  const e = Math.min(entrada, total);
  let usado = 0;
  return valores.map((v, i) => {
    if (i === valores.length - 1) return e - usado;
    const d = Math.round(e * v / total);
    usado += d;
    return d;
  });
}

/**
 * Divisão na conclusão da etapa (o cliente paga cada um direto, por Pix).
 * parteParceiro = dias × diária do parceiro; parteResponsavel = valor a cobrar − parteParceiro.
 * (parteResponsavel é a "parte do pai" quando o pai é o responsável pela obra.)
 * bloqueio: 'prejuizo' se a parte do parceiro ≥ valor da etapa;
 *           'entrada' se a parte do parceiro > valor a cobrar (a entrada já levou parte do valor e o parceiro teria que receber pelo responsável).
 */
export function dividirEtapa({ valorEtapa, descontoEntrada = 0, dias = 0, diariaParceiro = 0 }) {
  const aCobrar = valorEtapa - descontoEntrada;
  const parteParceiro = dias * diariaParceiro;
  const parteResponsavel = aCobrar - parteParceiro;
  let bloqueio = null;
  if (parteParceiro > 0 && parteParceiro >= valorEtapa) bloqueio = 'prejuizo';
  else if (parteParceiro > aCobrar) bloqueio = 'entrada';
  return { valorEtapa, descontoEntrada, aCobrar, dias, diariaParceiro, parteParceiro, parteResponsavel, bloqueio };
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

// ---------- Recebimentos e relatório mensal (fase 3) ----------

/** Só o que já foi recebido conta (faturamento = dia em que o dinheiro entrou). */
function recebidosDe(recebimentos, prefixo) {
  return recebimentos.filter(r => r.situacao === 'recebido' && (r.data || '').startsWith(prefixo));
}

/**
 * Relatório Mensal das Receitas Brutas (prestação de serviços).
 * mes = 'AAAA-MM'. semNota = linha VII (dispensa de documento fiscal), comNota = linha VIII.
 */
export function relatorioMensal(recebimentos, mes) {
  const itens = recebidosDe(recebimentos, mes).sort((a, b) => a.data.localeCompare(b.data));
  const comNota = itens.filter(r => r.notaEmitida).reduce((s, r) => s + r.valor, 0);
  const total = itens.reduce((s, r) => s + r.valor, 0);
  return { mes, itens, comNota, semNota: total - comNota, total };
}

/** Total recebido em cada mês do ano: [jan, …, dez] em centavos. */
export function recebidoPorMes(recebimentos, ano) {
  const meses = Array(12).fill(0);
  for (const r of recebidosDe(recebimentos, `${ano}-`)) meses[Number(r.data.slice(5, 7)) - 1] += r.valor;
  return meses;
}

/** Cliente pagou só uma parte: { recebido, resta } ou null se a parte não faz sentido. */
export function separarParcela(valor, parte) {
  if (!(parte > 0) || parte >= valor) return null;
  return { recebido: parte, resta: valor - parte };
}
