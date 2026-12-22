// lucro.js — quanto cada obra rende por dia que você trabalha (funções puras, testadas em tests/lucro.test.js).
// A conta é de quem usa o app:
//   mão de obra − parte do parceiro − ajudante − transporte − outros gastos da obra − custo fixo dos dias = sobra
//   sobra ÷ dias que você trabalhou = quanto rende por dia (para comparar com a diária)
// Etapa cobrada usa a divisão travada; etapa aberta usa a conta do orçamento.
// Ajudante e transporte: obra terminada usa o gasto lançado e, se não lançou nada, o previsto.
// Com a obra andando vale o maior dos dois, porque ainda vai ter gasto.
import { contaDoOrcamento, custoDeslocamento } from './calculos.js';

export const SITUACOES_COM_CONTA = ['aprovado', 'andamento', 'concluido'];

const GRUPO = { ajudante: 'ajudante', combustivel: 'transporte', transporte: 'transporte' };
const soma = (l) => l.reduce((s, m) => s + (m.valor || 0), 0);

/**
 * Conta de uma obra (centavos).
 * config: preços de quem usa o app · custoDia: custo fixo por dia · movimentos: todos (usa os que têm orcamentoId da obra)
 * diasAgenda: dias em que você está na obra, contados pela agenda (0 = não está na agenda)
 * Devolve { terminou, maoDeObra, parteParceiro, ajudante, transporte, outros, fixo, sobra, dias, origemDias, porDia, gastos }.
 *   ajudante / transporte: { valor, qtd, previsto } · outros: { valor, qtd }
 *   origemDias: 'voce' (corrigido à mão) | 'agenda' | 'previsto' · porDia: null quando você não trabalhou nenhum dia
 */
export function contaDaObra({ orc, config, custoDia = 0, parceiros = [], movimentos = [], diasAgenda = 0 }) {
  const terminou = orc.situacao === 'concluido';
  let maoDeObra = 0, parteParceiro = 0, ajudantePrevisto = 0, diasPrevistos = 0;
  for (const e of orc.etapas || []) {
    const c = contaDoOrcamento(e, orc, { config, custoDia, parceiro: parceiros.find(p => p.id === e.parceiroId) });
    const travada = e.situacao === 'cobrada' ? e.divisao : null;
    maoDeObra += travada ? travada.valorEtapa : c.valor;
    parteParceiro += travada ? travada.parteParceiro || 0 : c.parteParceiro;
    ajudantePrevisto += c.ajudanteSeu;
    diasPrevistos += c.diasEu;
  }
  const [dias, origemDias] = terminou && orc.diasTrabalhados != null ? [orc.diasTrabalhados, 'voce']
    : diasAgenda ? [diasAgenda, 'agenda'] : [diasPrevistos, 'previsto'];

  const gastos = movimentos.filter(m => m.orcamentoId === orc.id && m.tipo === 'saida');
  const doGrupo = (g) => gastos.filter(m => GRUPO[m.categoria] === g);
  const escolher = (previsto, lancados) => {
    const real = soma(lancados);
    const usaReal = lancados.length > 0 && (terminou || real >= previsto);
    return usaReal ? { valor: real, qtd: lancados.length, previsto: false } : { valor: previsto, qtd: lancados.length, previsto: true };
  };
  const ajudante = escolher(ajudantePrevisto, doGrupo('ajudante'));
  const transporte = escolher(custoDeslocamento(config.transporte, orc.km || 0, dias), doGrupo('transporte'));
  const resto = gastos.filter(m => !GRUPO[m.categoria]);
  const outros = { valor: soma(resto), qtd: resto.length };
  const fixo = Math.round(custoDia * dias);
  const sobra = maoDeObra - parteParceiro - ajudante.valor - transporte.valor - outros.valor - fixo;
  return { terminou, maoDeObra, parteParceiro, ajudante, transporte, outros, fixo, sobra, dias, origemDias, porDia: dias ? Math.round(sobra / dias) : null, gastos };
}

/** Quanto as obras renderam por dia, juntas (a obra comprida pesa mais). null se não tem dia trabalhado. */
export function mediaPorDia(contas) {
  const com = contas.filter(c => c.dias);
  const dias = com.reduce((s, c) => s + c.dias, 0);
  return dias ? Math.round(com.reduce((s, c) => s + c.sobra, 0) / dias) : null;
}

/** 'bom' = paga a diária ou mais · 'atencao' = paga pelo menos 80% dela · 'ruim' = menos que isso ou prejuízo. */
export function nivelPorDia(porDia, diaria) {
  if (porDia === null) return '';
  if (porDia < 0) return 'ruim';
  return !diaria || porDia >= diaria ? 'bom' : porDia >= diaria * 0.8 ? 'atencao' : 'ruim';
}
