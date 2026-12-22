// gastar.js — "Quanto posso gastar hoje" (contas puras, com teste em tests/gastar.test.js).
// O que tem na conta pessoal − o que ainda vence antes de entrar dinheiro de novo (contas, parcelas, DAS), dividido pelos dias até lá.
// Dinheiro em centavos, datas 'AAAA-MM-DD', meses 'AAAA-MM'.
import { diasAte, somarMeses, somarDias } from './obrigacoes.js';
import { dasEmAberto } from './reserva.js';

/** Dia em que uma conta vence num mês (29, 30 e 31 viram 28, para existir em todo mês). */
export function venceEm(mes, dia) { return `${mes}-${String(Math.min(dia || 1, 28)).padStart(2, '0')}`; }

/** De que mês é o pagamento de uma conta fixa: conta do mês que vem, paga antes, guarda o mês em contaMes. */
export function mesDoPagamento(m) { return m.contaMes || (m.data || '').slice(0, 7); }

/**
 * Último dia que o dinheiro precisa durar: a véspera do próximo salário.
 * Sem dia de salário, o fim do mês (ou do mês que vem, quando falta menos de uma semana).
 */
export function ateQuando({ hoje, diaSalario }) {
  const mes = hoje.slice(0, 7);
  if (diaSalario) {
    const deste = venceEm(mes, diaSalario);
    return somarDias(hoje < deste ? deste : venceEm(somarMeses(mes, 1), diaSalario), -1);
  }
  const fim = (n) => somarDias(`${somarMeses(mes, n)}-01`, -1);
  return diasAte(hoje, fim(1)) < 7 ? fim(2) : fim(1);
}

/** O que um lançamento faz na conta pessoal: + entra, − sai. */
export function efeitoNaConta(m) {
  const v = m.valor || 0;
  if (m.tipo === 'retirada') return v;
  if (m.conta === 'pj') return 0;
  if (m.tipo === 'reserva') return m.sentido === 'tirar' ? v : -v;
  return m.tipo === 'entrada' ? v : -v;
}

/** Quanto tem hoje: o que a pessoa informou, mais e menos o que lançou na conta pessoal depois disso. saldo: { valor, dia, quando (ISO) }. */
export function saldoAgora({ saldo, movimentos = [], hoje }) {
  return movimentos.reduce((s, m) => {
    const depois = m.data > saldo.dia || (m.data === saldo.dia && (m.criadoEm || '') > saldo.quando);
    return depois && m.data <= hoje ? s + efeitoNaConta(m) : s;
  }, saldo.valor);
}

/** Gasto do dia a dia (mercado, lanche…) num dia: sem conta fixa, parcela nem DAS, que já saem à parte. */
export function gastoDoDia(movimentos, dia) {
  return movimentos.filter(m => m.tipo === 'saida' && m.conta !== 'pj' && m.data === dia && !m.contaId && !['dividas', 'das'].includes(m.categoria))
    .reduce((s, m) => s + (m.valor || 0), 0);
}

/**
 * O que ainda vence até `ate`, mais o que já venceu neste mês e não foi pago: contas da casa, parcelas e DAS (menos o que já separou para ele).
 * Devolve [{ tipo: 'conta' | 'divida' | 'das', id, nome, valor, vence }], do que vence antes para o que vence depois.
 */
export function oQueVence({ hoje, ate, contas = [], dividas = [], movimentos = [], obrigacoes = [], separado = {} }) {
  const itens = [];
  const temDAS = obrigacoes.some(o => o.tipo === 'das');   // o DAS já vem das obrigações: a conta fixa "DAS" não conta de novo
  const resta = new Map(dividas.map(d => [d.id, d.saldo || 0]));
  for (let mes = hoje.slice(0, 7); mes <= ate.slice(0, 7); mes = somarMeses(mes, 1)) {
    const pagou = (campo, id) => movimentos.some(m => m[campo] === id && mesDoPagamento(m) === mes);
    for (const c of contas) {
      const vence = venceEm(mes, c.dia);
      if (c.ativa === false || c.conta === 'pj' || (temDAS && c.categoria === 'das') || vence > ate || pagou('contaId', c.id)) continue;
      itens.push({ tipo: 'conta', id: c.id, nome: c.nome, valor: c.valor || 0, vence });
    }
    for (const d of dividas) {
      const vence = venceEm(mes, d.dia), valor = Math.min(d.parcela || 0, resta.get(d.id));
      // parcela que venceu antes de a dívida ser cadastrada: só conta se a pessoa disse que está atrasada
      if (valor <= 0 || vence > ate || (vence < (d.criadaEm || '') && !d.atrasada) || pagou('dividaId', d.id)) continue;
      resta.set(d.id, resta.get(d.id) - valor);
      itens.push({ tipo: 'divida', id: d.id, nome: d.credor, valor, vence });
    }
  }
  for (const d of dasEmAberto(obrigacoes, separado)) {
    if (d.falta && d.prazo <= ate) itens.push({ tipo: 'das', id: d.ref, nome: 'DAS', valor: d.falta, vence: d.prazo, separado: d.tem });
  }
  return itens.sort((a, b) => a.vence.localeCompare(b.vence));
}

/**
 * A conta toda. saldo: { valor, dia, quando, ate? (se a pessoa escolheu o dia) }.
 * Devolve { ate, dias, itens, tem, preso, livre, gastou, porDia, valor, falta }.
 * porDia: a parte de cada dia, em reais cheios · valor: o que ainda resta da parte de hoje · falta: quanto falta para pagar tudo o que vence.
 */
export function podeGastar({ hoje, saldo, diaSalario, movimentos = [], ...resto }) {
  const ate = (saldo.ate || '') >= hoje ? saldo.ate : ateQuando({ hoje, diaSalario });
  const itens = oQueVence({ hoje, ate, movimentos, ...resto });
  const tem = saldoAgora({ saldo, movimentos, hoje });
  const gastou = gastoDoDia(movimentos, hoje);
  const dias = diasAte(hoje, ate) + 1;
  const preso = itens.reduce((s, x) => s + x.valor, 0);
  const livre = tem - preso;
  const porDia = Math.max(0, Math.floor((livre + gastou) / dias / 100) * 100);
  return { ate, dias, itens, tem, preso, livre, gastou, porDia, valor: Math.max(0, porDia - gastou), falta: Math.max(0, -livre) };
}
