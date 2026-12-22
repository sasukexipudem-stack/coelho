// impostos.js (tela) — aba Impostos (#/impostos): resumo do DAS, limite, notas, obrigações e IR;
// e a estimativa do imposto de renda da pessoa física (#/ir[/<ano>]). Conta em js/financas.js (estimativaIR).
import { h, botao, montarTela, campoDinheiro, campoContador, campoDecimal, segmento, ir as irPara, itemLista, lista, secao, kpi } from '../ui.js';
import { lerPerfil, listarRecebimentos, listarMovimentos, listarFeitos, regras, lerMeta, salvarMeta } from '../dados.js';
import { carregarObrigacoes } from '../lembretes.js';
import { obrigacoesUrgentes } from '../obrigacoes.js';
import { textoPrazo } from './obrigacoes.js';
import { dasMensal, tetoDoAno, recebidoPorMes } from '../calculos.js';
import { estimativaIR, estimativaAutonomo } from '../financas.js';
import { brl, hojeISO, nomeMes } from '../formato.js';

export const TEMAS_IMPOSTO = [
  ['impostos', '🧾', 'Os impostos do MEI', 'DAS, nota, relatório, declaração anual e o limite'],
  ['ir', '🦁', 'Imposto de renda (sua pessoa física)', 'O que é isento, quando declarar'],
  ['reduzir', '✂️', 'Como pagar menos imposto', 'Do jeito certo, sem problema com a Receita'],
  ['caminho', '🔀', 'Cliente → PJ → PF', 'Como o dinheiro deve andar']
];

function somaAno(recebimentos, ano) { return recebidoPorMes(recebimentos, ano).reduce((s, v) => s + v, 0); }

export async function mostrar() {
  const hoje = hojeISO();
  const ano = Number(hoje.slice(0, 4));
  const r = regras(ano);
  const [perfil, recebimentos, movimentos, feitos, obrig] = await Promise.all([lerPerfil(), listarRecebimentos(), listarMovimentos(), listarFeitos(), carregarObrigacoes()]);
  if (!perfil.temMEI) return mostrarSemMEI({ recebimentos, movimentos });
  const recebidoAno = somaAno(recebimentos, ano);
  const teto = perfil.temMEI ? tetoDoAno(r, ano, perfil.dataAbertura) : 0;
  const das = dasMensal(r);
  const mesPassado = new Date(Date.UTC(ano, Number(hoje.slice(5, 7)) - 2, 1)).toISOString().slice(0, 7);
  const dasPago = feitos.has('das-' + mesPassado);
  const urgentes = obrigacoesUrgentes(obrig.lista);
  const mesesNoAno = Number(hoje.slice(5, 7));
  const dasAno = das * mesesNoAno;
  const despesasAno = movimentos.filter(m => m.conta === 'pj' && m.tipo === 'saida' && (m.data || '').startsWith(String(ano))).reduce((s, m) => s + m.valor, 0);
  const est = estimativaIR({ faturamento: recebidoAno, despesas: despesasAno, ano, deducoes: deducoesDoAno(await lerDeducoesIR(), Number(hoje.slice(5, 7))), ir: r.ir });

  montarTela({
    titulo: 'Impostos',
    ajuda: 'impostos',
    corpo: [
      teto && recebidoAno > teto * 0.7 ? h('div', { class: 'aviso ' + (recebidoAno > teto ? 'ruim' : '') },
        h('p', {}, recebidoAno > teto ? `Você passou do limite do MEI (${brl(recebidoAno)} de ${brl(teto)}). Veja o que fazer e quanto vai pagar como ME.` : `Você já usou ${Math.round(recebidoAno / teto * 100)}% do limite do MEI. Veja o que acontece se passar.`),
        botao('🚀', 'Passou do limite: virar ME', () => irPara('virar-me'), 'btn-pequeno')) : null,
      h('div', { class: 'kpis' },
        kpi('DAS do mês', brl(das), { sub: dasPago ? '✔ pago' : `vence dia ${r.das.vencimentoDia}`, classe: dasPago ? 'bom' : '', acao: () => irPara('das/' + mesPassado) }),
        kpi('Limite do MEI', teto ? `${Math.round(recebidoAno / teto * 100)}%` : '—', { sub: teto ? `${brl(recebidoAno)} de ${brl(teto)}` : 'sem MEI', acao: () => irPara('inicio') }),
        kpi('Notas a emitir', String(obrig.notas.length), { classe: obrig.notas.length ? 'ruim' : 'bom', acao: () => irPara('notas') }),
        kpi('IR estimado', est.imposto === 0 ? 'Isento' : brl(est.imposto), { sub: `de ${ano}`, classe: est.situacao === 'isento' ? 'bom' : 'ruim', acao: () => irPara('ir/' + ano) })),

      secao('📅 Para fazer', { texto: 'Todas as obrigações', acao: () => irPara('obrigacoes') }),
      lista(urgentes.map(o => itemLista({
        ico: o.situacao === 'atrasado' ? '⚠️' : '⏰', titulo: o.titulo, sub: textoPrazo(o, obrig.hoje), tom: o.situacao === 'atrasado' ? 'ruim' : 'atencao',
        valor: o.valor ? brl(o.valor) : undefined, classeValor: o.situacao === 'atrasado' ? 'valor-neg' : '',
        acao: () => irPara(o.tipo === 'das' ? 'das/' + o.ref : o.tipo === 'dasn' ? 'dasn/' + o.ref : 'relatorio/' + o.ref)
      })), '✔ Nada atrasado nem vencendo nos próximos dias.'),

      secao('💸 Quanto você paga de imposto'),
      h('div', { class: 'cartao' },
        h('div', { class: 'linha-valor' }, h('span', {}, `DAS em ${ano} (${mesesNoAno} meses)`), h('strong', {}, brl(dasAno))),
        h('div', { class: 'linha-valor' }, h('span', {}, `Recebido em ${ano}`), h('strong', {}, brl(recebidoAno))),
        h('div', { class: 'linha-valor' }, h('strong', {}, 'Imposto sobre o que recebeu'), h('strong', { class: 'destaque' }, recebidoAno ? `${(dasAno / recebidoAno * 100).toFixed(1).replace('.', ',')}%` : '—')),
        h('p', { class: 'pequeno' }, 'O DAS é fixo: quanto mais você trabalha dentro do limite, menor fica a porcentagem. Fora do MEI, uma empresa de obra no Simples paga uma porcentagem de cada nota (a partir de uns 4,5%) e mais o INSS à parte.')),

      secao('📚 Entenda'),
      lista([
        ...TEMAS_IMPOSTO.map(([id, ico, titulo, sub]) => itemLista({ ico, titulo, sub, acao: () => irPara('aprender/' + id) })),
        itemLista({ ico: '🧮', titulo: 'Calcular meu imposto de renda', sub: 'Com o que você recebeu e gastou no ano', acao: () => irPara('ir/' + ano) }),
        itemLista({ ico: '🚀', titulo: 'Passou do limite? Virar ME', sub: 'Impostos da microempresa, documentos e passo a passo', acao: () => irPara('virar-me') })
      ])
    ]
  });
}

// ---------- IR ----------

/** Deduções do IR guardadas (meta 'ir'). Começa com o convênio da esposa (R$ 870/mês), como pedido; dá para mudar na tela. */
export async function lerDeducoesIR() {
  const m = await lerMeta('ir');
  return {
    saudeMensal: m.saudeMensal ?? 870_00,
    saudeNome: m.saudeNome ?? 'Convênio da esposa',
    esposaDependente: m.esposaDependente ?? true,
    outrosDependentes: m.outrosDependentes ?? 0
  };
}

/** Deduções do ano: saúde × meses e número de dependentes. */
export function deducoesDoAno(d, meses) {
  return { saude: d.saudeMensal * meses, dependentes: (d.esposaDependente ? 1 : 0) + (d.outrosDependentes || 0) };
}

/** Cartão do convênio da esposa e dependentes (guarda na meta 'ir'). aoMudar(meses) a cada mudança. */
function cartaoConvenio({ ded, ano, meses, aoMudar }) {
  const guardar = () => { salvarMeta('ir', { ...ded }); aoMudar(meses); };
  const avisoDep = h('div');
  const desenharAviso = () => avisoDep.replaceChildren(ded.esposaDependente
    ? h('p', { class: 'pequeno' }, 'Ela entra como sua dependente (cônjuge). Se ela tiver renda própria (salário, aposentadoria), essa renda também entra na sua declaração: coloque em "Outros rendimentos".')
    : h('div', { class: 'aviso ruim' }, h('p', {}, 'Sem ela como dependente, o convênio dela não pode ser abatido na SUA declaração (só na dela, se ela declarar).')));
  desenharAviso();
  return h('details', { class: 'cartao', open: true },
    h('summary', {}, `🩺 ${ded.saudeNome} (abate no IR)`),
    campoDinheiro({
      rotulo: 'Quanto paga por mês', valor: ded.saudeMensal,
      dica: 'Coloque o valor certo do boleto quando tiver. Fica guardado.',
      aoMudar: (v) => { ded.saudeMensal = v; guardar(); }
    }),
    campoContador({ rotulo: `Meses pagos em ${ano}`, valor: meses, min: 0, max: 12, aoMudar: (v) => { meses = v; aoMudar(meses); } }),
    h('p', { class: 'pequeno', style: 'margin-bottom:4px' }, 'Na declaração, ela é sua dependente?'),
    segmento([{ valor: true, texto: '✅ É minha dependente' }, { valor: false, texto: 'Não é' }], ded.esposaDependente,
      (v) => { ded.esposaDependente = v; desenharAviso(); guardar(); }),
    avisoDep,
    campoContador({ rotulo: 'Outros dependentes (filhos, por exemplo)', valor: ded.outrosDependentes, min: 0, max: 10, aoMudar: (v) => { ded.outrosDependentes = v; guardar(); } }),
    h('p', { class: 'pequeno' }, 'Guarde os boletos pagos. Em fevereiro o plano de saúde manda o "informe para o imposto de renda" com o total do ano: é esse valor que vai em "Pagamentos efetuados", com o CNPJ do plano e o nome dela como beneficiária.'));
}

export async function mostrarIR([anoParam]) {
  if (!(await lerPerfil()).temMEI) return mostrarAutonomo([anoParam]);
  const hoje = hojeISO();
  const anoAtual = Number(hoje.slice(0, 4));
  const ano = Number(anoParam) || anoAtual;
  const r = regras(ano);
  const [recebimentos, movimentos, ded] = await Promise.all([listarRecebimentos(), listarMovimentos(), lerDeducoesIR()]);
  const faturamento = somaAno(recebimentos, ano);
  const despesas = movimentos.filter(m => m.conta === 'pj' && m.tipo === 'saida' && (m.data || '').startsWith(String(ano))).reduce((s, m) => s + m.valor, 0);
  let outros = 0;
  let meses = ano < anoAtual ? 12 : Number(hoje.slice(5, 7));
  const resultado = h('div');

  const calcular = () => {
    const e = estimativaIR({ faturamento, despesas, outrosRendimentos: outros, deducoes: deducoesDoAno(ded, meses), ano, ir: r.ir });
    const linha = (rot, val, cls) => h('div', { class: 'linha-valor' }, h('span', {}, rot), h('strong', cls ? { class: cls } : {}, val));
    const textoSit = e.imposto === 0
      ? `Não paga imposto de renda em ${ano}${e.reducao ? ' (com a redução da lei nova, até R$ 5 mil por mês fica isento)' : ''}.`
      : `Imposto estimado: ${brl(e.imposto)} no ano, no modelo ${e.melhor}. Vale conferir com um contador: com o livro caixa (gastos anotados), parte maior do lucro pode ficar isenta.`;
    resultado.replaceChildren(...[
      h('div', { class: 'cartao' },
        linha('Recebido dos clientes', brl(faturamento)),
        linha('Gastos da empresa (lançados como PJ)', '− ' + brl(despesas)),
        h('div', { class: 'linha-valor' }, h('strong', {}, 'Lucro'), h('strong', {}, brl(e.lucro))),
        linha(`Parte isenta (${Math.round(r.ir.presuncaoServicos * 100)}% do recebido)`, brl(e.isento), 'valor-pos'),
        linha('Parte tributável do MEI', brl(e.tributavelMEI)),
        outros ? linha('Outros rendimentos', brl(outros)) : null,
        h('div', { class: 'linha-valor' }, h('strong', {}, 'Rendimentos tributáveis'), h('strong', {}, brl(e.tributavel)))),
      h('div', { class: 'cartao' },
        h('h3', { style: 'margin:0 0 6px' }, '⚖️ Os dois jeitos de declarar'),
        linha(`Simplificado (desconto de 20%: ${brl(e.descontoSimplificado)})`, brl(e.simplificado), e.melhor === 'simplificado' ? 'valor-pos' : ''),
        linha(`Completo (convênio e dependentes: ${brl(e.deducoesCompleto)})`, brl(e.completo), e.melhor === 'completo' ? 'valor-pos' : ''),
        e.reducao ? h('p', { class: 'pequeno' }, `Já com a redução da Lei 15.270/2025 (até ${brl(e.reducao)}).`) : null,
        h('p', { class: 'pequeno' }, e.simplificado === e.completo
          ? 'Nos dois dá o mesmo. O programa da Receita mostra os dois e você escolhe.'
          : `Melhor: ${e.melhor === 'completo' ? 'COMPLETO — o convênio ajuda a pagar menos' : 'SIMPLIFICADO — o desconto padrão de 20% já é maior que o convênio'}. O programa da Receita mostra os dois no fim.`)),
      h('div', { class: 'aviso ' + (e.imposto === 0 ? 'bom' : 'ruim') }, h('p', {}, textoSit)),
      h('div', { class: 'aviso ' + (e.obrigaDeclarar ? '' : 'info') }, h('p', {}, e.obrigaDeclarar
        ? `Você PRECISA fazer a declaração de IR de ${ano} (no ano que vem, até maio): o tributável passou de ${brl(r.ir.limiteDeclaracao)}. Mesmo sem imposto a pagar, tem que declarar.`
        : `Pelo valor, não é obrigado a declarar o IR de ${ano}. Mas também precisa declarar se tiver bens acima de R$ 800 mil, rendimentos isentos acima de R$ 200 mil, ou vendeu algo com lucro. Declarar mesmo sem obrigação pode ajudar a comprovar renda (empréstimo, financiamento).`))].filter(Boolean));
  };
  calcular();

  montarTela({
    titulo: `Imposto de renda ${ano}`,
    ajuda: 'ir',
    corpo: [
      h('div', { class: 'atalhos' },
        ...[anoAtual - 1, anoAtual].map(a => botao('📅', String(a), () => irPara('ir/' + a), a === ano ? 'btn-principal btn-pequeno' : 'btn-pequeno'))),
      h('p', { class: 'instrucao' }, 'O DAS é o imposto da empresa. O imposto de renda é o seu, pessoa física. A maior parte do que o MEI de serviço ganha é isenta.'),
      resultado,
      cartaoConvenio({ ded, ano, meses, aoMudar: (m) => { meses = m; calcular(); } }),
      campoDinheiro({
        rotulo: 'Outros rendimentos no ano (opcional)', valor: 0,
        dica: 'Salário de carteira, aluguel que você recebe, aposentadoria, renda da esposa (se dependente). Não coloque o que veio do MEI.',
        aoMudar: (v) => { outros = v; calcular(); }
      }),
      ano === anoAtual ? h('p', { class: 'pequeno' }, 'O ano ainda não acabou: os números vão mudar.') : null,
      r.aproximado ? h('p', { class: 'pequeno' }, `Tabela de ${r.ano} usada como aproximação para ${ano}.`) : null,
      despesas === 0 ? h('p', { class: 'pequeno' }, 'Nenhum gasto da empresa lançado neste ano. Lance em Finanças (conta PJ) os gastos com nota no CNPJ: combustível da obra, ferramentas, EPI.') : null,
      h('details', { class: 'cartao' }, h('summary', {}, '📝 Como colocar na declaração'),
        h('ol', {},
          h('li', {}, 'A parte isenta vai em "Rendimentos Isentos e Não Tributáveis", na linha de lucros de titular de microempresa/MEI (Simples Nacional), com o CNPJ do seu MEI.'),
          h('li', {}, 'A parte tributável (se tiver) vai em "Rendimentos Tributáveis Recebidos de Pessoa Jurídica", também com o CNPJ do MEI, sem imposto retido.'),
          h('li', {}, 'Esposa: em "Dependentes" (cônjuge, com o CPF dela). O convênio: em "Pagamentos Efetuados", código de plano de saúde, com ela como beneficiária.'),
          h('li', {}, 'Guarde o relatório mensal, os boletos e os comprovantes de gastos por 5 anos.')),
        h('p', { class: 'pequeno' }, 'O nome das linhas pode mudar de um ano para outro no programa da Receita. Confira no ano.')),
      h('p', { class: 'pequeno' }, 'Estimativa simples, sem contador. Os valores da tabela estão para conferir. O Sebrae (0800 570 0800) atende o MEI de graça.'),
      botao('📚', 'Entender o imposto de renda', () => irPara('aprender/ir'))
    ],
    voltar: { acao: () => irPara('impostos') }
  });
}

// ---------- sem MEI: autônomo no CPF ----------

/** Como o autônomo paga (meta 'autonomo'): plano do INSS e ISS da cidade. */
export async function lerAutonomo(r) {
  const m = await lerMeta('autonomo');
  return {
    plano: m.plano ?? 'simplificado',
    issModo: m.issModo ?? 'porcento',
    issPorcento: m.issPorcento ?? r.autonomo.issPadrao,
    issFixoAno: m.issFixoAno ?? 0
  };
}

function gastosPorMes(movimentos, ano) {
  const meses = Array(12).fill(0);
  for (const m of movimentos) if (m.conta === 'pj' && m.tipo === 'saida' && (m.data || '').startsWith(ano + '-')) meses[Number(m.data.slice(5, 7)) - 1] += m.valor;
  return meses;
}

/** Simula o ano sem MEI e, para comparar, o mesmo ano com MEI (DAS + IR do MEI). */
function simular({ ano, meses, recebimentos, movimentos, ded, aut, outros = 0 }) {
  const r = regras(ano);
  const receitas = recebidoPorMes(recebimentos, ano);
  const despesas = gastosPorMes(movimentos, ano);
  const deducoes = deducoesDoAno(ded, meses);
  const e = estimativaAutonomo({
    receitas, despesas, meses, plano: aut.plano, outrosRendimentos: outros, deducoes, ano, r,
    iss: { modo: aut.issModo, porcento: aut.issPorcento, fixoAno: aut.issFixoAno }
  });
  const faturamento = receitas.slice(0, meses).reduce((s, v) => s + v, 0);
  const gastos = despesas.slice(0, meses).reduce((s, v) => s + v, 0);
  const irMEI = estimativaIR({ faturamento, despesas: gastos, outrosRendimentos: outros, deducoes, ano, ir: r.ir }).imposto;
  const das = dasMensal(r) * meses;
  return { r, e, mei: { das, ir: irMEI, total: das + irMEI } };
}

const pct = (parte, todo) => todo ? `${(parte / todo * 100).toFixed(1).replace('.', ',')}%` : '—';
const linhaV = (rot, val, cls) => h('div', { class: 'linha-valor' }, h('span', {}, rot), h('strong', cls ? { class: cls } : {}, val));

function cartaoComparacao({ e, mei, r, meses }) {
  if (!e.faturamento) return h('p', { class: 'pequeno' }, 'Sem recebimentos lançados neste período, não dá para comparar com o MEI.');
  const dif = e.total - mei.total;
  return h('div', { class: 'cartao' },
    h('h3', { style: 'margin:0 0 6px' }, '⚖️ Sem MEI × com MEI'),
    linhaV('Sem MEI (INSS + ISS + IR)', `${brl(e.total)} · ${pct(e.total, e.faturamento)}`, dif > 0 ? 'valor-neg' : 'valor-pos'),
    linhaV(`Com MEI (DAS ${meses}× ${brl(dasMensal(r))}${mei.ir ? ' + IR' : ''})`, `${brl(mei.total)} · ${pct(mei.total, e.faturamento)}`, dif > 0 ? 'valor-pos' : ''),
    h('p', { class: 'pequeno' }, dif > 0
      ? `Com o MEI você pagaria ${brl(dif)} a menos neste período. O DAS já inclui o INSS (mesma aposentadoria do plano de 11%) e o ISS.`
      : dif < 0 ? `Neste período, sem MEI saiu ${brl(-dif)} mais barato. Lembre que o MEI também dá CNPJ e nota fiscal fácil.` : 'Deu o mesmo valor.'),
    e.faturamento > r.tetoAnualMEI * meses / 12 ? h('p', { class: 'pequeno' }, `Atenção: no ritmo de hoje você passaria do limite do MEI (${brl(r.tetoAnualMEI)} por ano).`) : null);
}

/** Aba Impostos para quem está sem MEI: guias do mês, total do ano e comparação com o MEI. */
async function mostrarSemMEI({ recebimentos, movimentos }) {
  const hoje = hojeISO();
  const ano = Number(hoje.slice(0, 4));
  const mesAtual = Number(hoje.slice(5, 7));
  const r = regras(ano);
  const [ded, aut] = await Promise.all([lerDeducoesIR(), lerAutonomo(r)]);
  const { e, mei } = simular({ ano, meses: mesAtual, recebimentos, movimentos, ded, aut });
  // guias que vencem agora = trabalho do mês passado (em janeiro, dezembro do ano anterior)
  const anoPass = mesAtual === 1 ? ano - 1 : ano;
  const mesPass = mesAtual === 1 ? 12 : mesAtual - 1;
  const ultimo = anoPass === ano ? e.meses[mesPass - 1] : simular({ ano: anoPass, meses: 12, recebimentos, movimentos, ded, aut: { ...aut } }).e.meses[11];
  const guiasMes = ultimo.inss + ultimo.carneLeao + ultimo.iss;
  const a = r.autonomo;

  montarTela({
    titulo: 'Impostos',
    ajuda: 'autonomo',
    corpo: [
      h('div', { class: 'aviso info' },
        h('p', {}, 'Você está sem MEI. Esta é a conta de quem trabalha como autônomo, no CPF, pagando tudo o que é devido: INSS, carnê-leão (imposto de renda do mês) e ISS da prefeitura.'),
        botao('🏢', 'Já tenho MEI', () => irPara('config/perfil'), 'btn-pequeno')),
      h('div', { class: 'kpis' },
        kpi('Guias deste mês', brl(guiasMes), { sub: `do trabalho de ${nomeMes(mesPass).toLowerCase()}`, classe: guiasMes ? 'ruim' : 'bom', acao: () => irPara('autonomo/' + anoPass) }),
        kpi(`Impostos em ${ano}`, brl(e.total), { sub: `${pct(e.total, e.faturamento)} do recebido`, acao: () => irPara('autonomo/' + ano) }),
        kpi('Com MEI seria', brl(mei.total), { sub: mei.total < e.total ? `${brl(e.total - mei.total)} a menos` : 'não ficaria mais barato', classe: mei.total < e.total ? 'bom' : '', acao: () => irPara('autonomo/' + ano) }),
        kpi('IR do ano', e.ir.imposto === 0 ? 'Isento' : brl(e.ir.imposto), { sub: e.acerto < 0 ? `volta ${brl(-e.acerto)}` : e.acerto > 0 ? `falta ${brl(e.acerto)}` : `de ${ano}`, classe: e.ir.imposto ? 'ruim' : 'bom', acao: () => irPara('autonomo/' + ano) })),

      secao(`📅 Para pagar agora (trabalho de ${nomeMes(mesPass).toLowerCase()})`, { texto: 'Mês a mês', acao: () => irPara('autonomo/' + anoPass) }),
      lista([
        itemLista({ ico: '👴', titulo: 'INSS (guia GPS)', sub: `Código ${a.codigoINSS[aut.plano]} · vence dia ${a.inssVencimentoDia}`, valor: brl(ultimo.inss) }),
        itemLista({ ico: '🦁', titulo: 'Carnê-leão (imposto de renda)', sub: 'DARF 0190 · até o último dia útil do mês', valor: ultimo.carneLeao ? brl(ultimo.carneLeao) : 'R$ 0' }),
        itemLista({ ico: '🏛️', titulo: 'ISS da prefeitura', sub: aut.issModo === 'nao' ? 'sua cidade não cobra' : aut.issModo === 'fixo' ? 'valor fixo (parte do mês)' : `${String(aut.issPorcento * 100).replace('.', ',')}% do que recebeu`, valor: brl(ultimo.iss) })
      ]),
      ultimo.receita ? null : h('p', { class: 'pequeno' }, `Nenhum recebimento lançado em ${nomeMes(mesPass).toLowerCase()}: mês sem trabalho não tem guia.`),

      secao('💸 Quanto você paga de imposto'),
      cartaoComparacao({ e, mei, r, meses: mesAtual }),
      botao('🧮', 'Ver a conta completa e ajustar', () => irPara('autonomo/' + ano)),

      secao('📚 Entenda'),
      lista([
        itemLista({ ico: '🧾', titulo: 'Como abrir o MEI', sub: 'Passo a passo', acao: () => irPara('config/perfil') }),
        itemLista({ ico: '🚀', titulo: 'E se crescer? Microempresa (ME)', sub: 'Quanto pagaria como ME', acao: () => irPara('virar-me') }),
        ...TEMAS_IMPOSTO.filter(([id]) => id !== 'impostos').map(([id, ico, titulo, sub]) => itemLista({ ico, titulo, sub, acao: () => irPara('aprender/' + id) }))
      ])
    ].filter(Boolean)
  });
}

/** #/autonomo[/ano] — a conta sem MEI mês a mês, o acerto no IR e os ajustes (INSS, ISS, convênio). */
export async function mostrarAutonomo([anoParam]) {
  const hoje = hojeISO();
  const anoAtual = Number(hoje.slice(0, 4));
  const ano = Number(anoParam) || anoAtual;
  const r = regras(ano);
  const a = r.autonomo;
  const [recebimentos, movimentos, ded, aut] = await Promise.all([listarRecebimentos(), listarMovimentos(), lerDeducoesIR(), lerAutonomo(r)]);
  let meses = ano < anoAtual ? 12 : Number(hoje.slice(5, 7));
  let outros = 0;
  const guardar = () => salvarMeta('autonomo', { ...aut });
  const resultado = h('div');
  const campoISS = h('div');

  const calcular = () => {
    const { e, mei } = simular({ ano, meses, recebimentos, movimentos, ded, aut, outros });
    const trabalhados = e.meses.filter(m => m.receita > 0);
    resultado.replaceChildren(...[
      h('div', { class: 'kpis' },
        kpi('Recebido', brl(e.faturamento), { sub: `${meses} ${meses === 1 ? 'mês' : 'meses'} de ${ano}` }),
        kpi('Impostos', brl(e.total), { sub: `${pct(e.total, e.faturamento)} do recebido`, classe: 'ruim' }),
        kpi('INSS', brl(e.inss), { sub: aut.plano === 'normal' ? '20% do ganho' : '11% do mínimo' }),
        kpi('ISS', brl(e.iss), { sub: 'prefeitura' })),
      cartaoComparacao({ e, mei, r, meses }),

      secao('📆 Mês a mês'),
      lista(trabalhados.map(m => itemLista({
        ico: '📅', titulo: `${nomeMes(m.mes)}: recebeu ${brl(m.receita)}`,
        sub: `INSS ${brl(m.inss)} · carnê-leão ${brl(m.carneLeao)} · ISS ${brl(m.iss)}${m.livroCaixa ? ` · gastos abatidos ${brl(m.livroCaixa)}` : ''}`,
        valor: brl(m.inss + m.carneLeao + m.iss)
      })), `Nenhum recebimento lançado em ${ano}.`),

      h('div', { class: 'cartao' },
        h('h3', { style: 'margin:0 0 6px' }, `🦁 Imposto de renda de ${ano} (declaração)`),
        linhaV('Rendimentos (tudo é tributável sem MEI)', brl(e.tributavel)),
        linhaV(`Simplificado (desconto de 20%: ${brl(e.ir.descontoSimplificado)})`, brl(e.ir.simplificado), e.ir.melhor === 'simplificado' ? 'valor-pos' : ''),
        linhaV(`Completo (gastos ${brl(e.livroCaixa)} + INSS + convênio + dependentes: ${brl(e.deducoesCompleto)})`, brl(e.ir.completo), e.ir.melhor === 'completo' ? 'valor-pos' : ''),
        linhaV('Já pago no carnê-leão', '− ' + brl(e.carneLeao)),
        h('div', { class: 'linha-valor' }, h('strong', {}, e.acerto < 0 ? 'Volta para você (restituição)' : 'Paga na declaração'), h('strong', { class: 'destaque ' + (e.acerto < 0 ? 'valor-pos' : e.acerto > 0 ? 'valor-neg' : '') }, brl(Math.abs(e.acerto)))),
        e.ir.reducao ? h('p', { class: 'pequeno' }, `Já com a redução da Lei 15.270/2025 (até R$ 5 mil por mês fica isento).`) : null,
        h('p', { class: 'pequeno' }, e.obrigaDeclarar
          ? `Precisa fazer a declaração de ${ano} (até maio do ano que vem). O carnê-leão do e-CAC já passa os valores para ela.`
          : `Pelo valor, não é obrigado a declarar ${ano}, mas quem pagou carnê-leão a mais só recebe de volta declarando.`)),
      r.aproximado ? h('p', { class: 'pequeno' }, `Regras de ${r.ano} usadas como aproximação para ${ano}.`) : null
    ].filter(Boolean));
  };

  const desenharISS = () => campoISS.replaceChildren(...[
    aut.issModo === 'porcento' ? campoDecimal({
      rotulo: 'Porcentagem do ISS', sufixo: '%', valor: Math.round(aut.issPorcento * 10000) / 100,
      dica: 'Para obra, as cidades cobram de 2% a 5%.',
      aoMudar: (v) => { aut.issPorcento = (Number(v) || 0) / 100; guardar(); calcular(); }
    }) : null,
    aut.issModo === 'fixo' ? campoDinheiro({
      rotulo: 'Quanto paga por ano', valor: aut.issFixoAno,
      dica: 'Some as parcelas do ano (algumas cidades cobram por trimestre).',
      aoMudar: (v) => { aut.issFixoAno = v; guardar(); calcular(); }
    }) : null,
    aut.issModo === 'nao' ? h('p', { class: 'pequeno' }, 'Algumas cidades não cobram ISS de autônomo sem endereço fixo, ou dão isenção. Confirme na prefeitura: mesmo isento, pode ter que fazer a inscrição.') : null
  ].filter(Boolean));
  desenharISS();
  calcular();

  montarTela({
    titulo: `Sem MEI ${ano}`,
    ajuda: 'autonomo',
    corpo: [
      h('div', { class: 'atalhos' },
        ...[anoAtual - 1, anoAtual].map(x => botao('📅', String(x), () => irPara('autonomo/' + x), x === ano ? 'btn-principal btn-pequeno' : 'btn-pequeno'))),
      h('p', { class: 'instrucao' }, 'Trabalhando como autônomo (sem CNPJ), você paga três coisas: o INSS (aposentadoria), o carnê-leão (imposto de renda todo mês) e o ISS da prefeitura. A conta usa o que você lançou em Recebimentos.'),
      resultado,
      h('details', { class: 'cartao', open: true },
        h('summary', {}, '⚙️ Como você paga'),
        h('p', { class: 'pequeno', style: 'margin-bottom:4px' }, 'INSS (aposentadoria e auxílio-doença)'),
        segmento([
          { valor: 'simplificado', texto: `11% (${brl(Math.round(a.inssSimplificado * r.salarioMinimo))})` },
          { valor: 'normal', texto: '20% do ganho' }
        ], aut.plano, (v) => { aut.plano = v; guardar(); calcular(); }),
        h('p', { class: 'pequeno' }, '11%: mais barato, aposenta por idade com 1 salário mínimo (o mesmo do MEI). Só para quem atende pessoa física. 20%: a aposentadoria pode ser maior, mas paga sobre o que ganha (até o teto).'),
        h('p', { class: 'pequeno', style: 'margin:10px 0 4px' }, 'ISS da sua prefeitura'),
        segmento([
          { valor: 'porcento', texto: '% do serviço' },
          { valor: 'fixo', texto: 'Valor fixo' },
          { valor: 'nao', texto: 'Não cobra' }
        ], aut.issModo, (v) => { aut.issModo = v; guardar(); desenharISS(); calcular(); }),
        campoISS,
        h('p', { class: 'pequeno' }, 'Cada cidade tem sua regra. Pergunte na prefeitura (setor de ISS ou cadastro de autônomos) como funciona para pedreiro autônomo.')),
      cartaoConvenio({ ded, ano, meses, aoMudar: (m) => { meses = m; calcular(); } }),
      campoDinheiro({
        rotulo: 'Outros rendimentos no ano (opcional)', valor: 0,
        dica: 'Salário de carteira, aluguel que você recebe, aposentadoria, renda da esposa (se dependente).',
        aoMudar: (v) => { outros = v; calcular(); }
      }),
      h('details', { class: 'cartao' }, h('summary', {}, '📝 Como pagar cada guia'),
        h('ol', {},
          h('li', {}, `INSS: no app ou site Meu INSS, ou no site "SAL" da Receita, gere a GPS com o seu número do PIS/NIT. Código ${a.codigoINSS.simplificado} (11%) ou ${a.codigoINSS.normal} (20%). Vence dia ${a.inssVencimentoDia} do mês seguinte.`),
          h('li', {}, 'Carnê-leão: no app Meu Imposto de Renda ou no e-CAC (gov.br), entre em Carnê-Leão. Lance cada recebimento com o CPF do cliente e os gastos do trabalho (livro caixa). Ele calcula e gera o DARF (código 0190), que vence no último dia útil do mês seguinte. Se der zero, não paga nada.'),
          h('li', {}, 'ISS: faça a inscrição de autônomo na prefeitura. Ela diz quanto e quando pagar.'),
          h('li', {}, 'Na declaração do ano seguinte, importe os dados do carnê-leão. Se pagou a mais, recebe de volta.')),
        h('p', { class: 'pequeno' }, 'Gastos do trabalho (livro caixa) só valem com nota ou recibo no seu CPF: material que você comprou, ferramenta, combustível da obra. O app usa os gastos lançados na conta do trabalho (PJ) em Finanças.')),
      h('p', { class: 'pequeno' }, 'Estimativa, sem contador. Os valores das tabelas estão marcados para conferir. O Sebrae (0800 570 0800) orienta de graça, inclusive sobre abrir o MEI.'),
      botao('🏢', 'Ver como abrir o MEI', () => irPara('config/perfil'))
    ],
    voltar: { acao: () => irPara('impostos') }
  });
}
