// impostos.js (tela) — aba Impostos (#/impostos): resumo do DAS, limite, notas, obrigações e IR;
// e a estimativa do imposto de renda da pessoa física (#/ir[/<ano>]). Conta em js/financas.js (estimativaIR).
import { h, botao, montarTela, campoDinheiro, campoContador, ir as irPara, itemLista, lista, secao, kpi } from '../ui.js';
import { lerPerfil, listarRecebimentos, listarMovimentos, listarFeitos, regras, lerMeta, salvarMeta } from '../dados.js';
import { carregarObrigacoes } from '../lembretes.js';
import { obrigacoesUrgentes } from '../obrigacoes.js';
import { textoPrazo } from './obrigacoes.js';
import { dasMensal, tetoDoAno, recebidoPorMes } from '../calculos.js';
import { estimativaIR } from '../financas.js';
import { brl, hojeISO } from '../formato.js';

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
      !perfil.temMEI ? h('div', { class: 'aviso' }, h('p', {}, 'Você ainda não colocou o seu MEI. Sem MEI, o app não calcula DAS e prazos.'), botao('🏢', 'Colocar ou abrir o MEI', () => irPara('config/perfil'), 'btn-pequeno')) : null,
      h('div', { class: 'kpis' },
        kpi('DAS do mês', brl(das), { sub: dasPago ? '✔ pago' : `vence dia ${r.das.vencimentoDia}`, classe: dasPago ? 'bom' : '', acao: () => irPara('das/' + mesPassado) }),
        kpi('Limite do MEI', teto ? `${Math.round(recebidoAno / teto * 100)}%` : '—', { sub: teto ? `${brl(recebidoAno)} de ${brl(teto)}` : 'sem MEI', acao: () => irPara('inicio') }),
        kpi('Notas a emitir', String(obrig.notas.length), { classe: obrig.notas.length ? 'ruim' : 'bom', acao: () => irPara('notas') }),
        kpi('IR estimado', est.imposto === 0 ? 'Isento' : brl(est.imposto), { sub: `de ${ano}`, classe: est.situacao === 'isento' ? 'bom' : 'ruim', acao: () => irPara('ir/' + ano) })),

      secao('📅 Para fazer', { texto: 'Todas as obrigações', acao: () => irPara('obrigacoes') }),
      lista(urgentes.map(o => itemLista({
        ico: o.situacao === 'atrasado' ? '⚠️' : '⏰', titulo: o.titulo, sub: textoPrazo(o, obrig.hoje),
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
        itemLista({ ico: '🧮', titulo: 'Calcular meu imposto de renda', sub: 'Com o que você recebeu e gastou no ano', acao: () => irPara('ir/' + ano) })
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

export async function mostrarIR([anoParam]) {
  const hoje = hojeISO();
  const anoAtual = Number(hoje.slice(0, 4));
  const ano = Number(anoParam) || anoAtual;
  const r = regras(ano);
  const [recebimentos, movimentos, ded] = await Promise.all([listarRecebimentos(), listarMovimentos(), lerDeducoesIR()]);
  const faturamento = somaAno(recebimentos, ano);
  const despesas = movimentos.filter(m => m.conta === 'pj' && m.tipo === 'saida' && (m.data || '').startsWith(String(ano))).reduce((s, m) => s + m.valor, 0);
  let outros = 0;
  let meses = ano < anoAtual ? 12 : Number(hoje.slice(5, 7));
  const guardar = () => salvarMeta('ir', { ...ded });
  const resultado = h('div');
  const avisoDep = h('div');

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
    avisoDep.replaceChildren(...[ded.esposaDependente
      ? h('p', { class: 'pequeno' }, 'Ela entra como sua dependente (cônjuge). Se ela tiver renda própria (salário, aposentadoria), essa renda também entra na sua declaração: coloque em "Outros rendimentos".')
      : h('div', { class: 'aviso ruim' }, h('p', {}, 'Sem ela como dependente, o convênio dela não pode ser abatido na SUA declaração (só na dela, se ela declarar).'))].filter(Boolean));
  };

  const dependente = h('div', { class: 'segmento' });
  const desenharDep = () => dependente.replaceChildren(
    h('button', { type: 'button', 'aria-pressed': String(ded.esposaDependente), onClick: () => { ded.esposaDependente = true; guardar(); desenharDep(); calcular(); } }, '✅ É minha dependente'),
    h('button', { type: 'button', 'aria-pressed': String(!ded.esposaDependente), onClick: () => { ded.esposaDependente = false; guardar(); desenharDep(); calcular(); } }, 'Não é'));
  desenharDep();
  calcular();

  montarTela({
    titulo: `Imposto de renda ${ano}`,
    ajuda: 'ir',
    corpo: [
      h('div', { class: 'atalhos' },
        ...[anoAtual - 1, anoAtual].map(a => botao('📅', String(a), () => irPara('ir/' + a), a === ano ? 'btn-principal btn-pequeno' : 'btn-pequeno'))),
      h('p', { class: 'instrucao' }, 'O DAS é o imposto da empresa. O imposto de renda é o seu, pessoa física. A maior parte do que o MEI de serviço ganha é isenta.'),
      resultado,
      h('details', { class: 'cartao', open: true },
        h('summary', {}, `🩺 ${ded.saudeNome} (abate no IR)`),
        campoDinheiro({
          rotulo: 'Quanto paga por mês', valor: ded.saudeMensal,
          dica: 'Coloque o valor certo do boleto quando tiver. Fica guardado.',
          aoMudar: (v) => { ded.saudeMensal = v; guardar(); calcular(); }
        }),
        campoContador({ rotulo: `Meses pagos em ${ano}`, valor: meses, min: 0, max: 12, aoMudar: (v) => { meses = v; calcular(); } }),
        h('p', { class: 'pequeno', style: 'margin-bottom:4px' }, 'Na declaração, ela é sua dependente?'),
        dependente, avisoDep,
        campoContador({ rotulo: 'Outros dependentes (filhos, por exemplo)', valor: ded.outrosDependentes, min: 0, max: 10, aoMudar: (v) => { ded.outrosDependentes = v; guardar(); calcular(); } }),
        h('p', { class: 'pequeno' }, 'Guarde os boletos pagos. Em fevereiro o plano de saúde manda o "informe para o imposto de renda" com o total do ano: é esse valor que vai em "Pagamentos efetuados", com o CNPJ do plano e o nome dela como beneficiária.')),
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
