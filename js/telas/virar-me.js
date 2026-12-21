// virar-me.js (tela) — #/virar-me: passou do limite do MEI e vai virar microempresa (ME).
// Situação do ano (dentro / até 20% / acima de 20%), simulação dos impostos como ME (Simples, Anexo IV)
// comparada com MEI e autônomo, o passo a passo (marcável) e os documentos. Contas em js/financas.js e js/calculos.js.
import { h, botao, botaoLink, montarTela, campoDinheiro, segmento, ir as irPara, secao, kpi } from '../ui.js';
import { lerPerfil, listarRecebimentos, regras, lerMeta, salvarMeta } from '../dados.js';
import { dasMensal, tetoDoAno, recebidoPorMes, situacaoExcesso, projecaoAnual } from '../calculos.js';
import { custoME, custoExcesso, estimativaAutonomo } from '../financas.js';
import { lerAutonomo, lerDeducoesIR, deducoesDoAno } from './impostos.js';
import { brl, hojeISO, nomeMes } from '../formato.js';

const pct = (parte, todo) => todo ? `${(parte / todo * 100).toFixed(1).replace('.', ',')}%` : '—';
const linhaV = (rot, val, cls) => h('div', { class: 'linha-valor' }, h('span', {}, rot), h('strong', cls ? { class: cls } : {}, val));
const mesSeguinte = (m) => nomeMes(m === 12 ? 1 : m + 1).toLowerCase();

/** Passo a passo. modo 'antes' (sair do MEI por opção, planejado) ou 'passei' (passou do limite). */
function passos(modo, ano, sit, r) {
  const antes = modo === 'antes';
  const prazo = antes
    ? `Prazo: até ${r.me.opcaoAte}/${ano} para valer desde 1º de janeiro de ${ano + 1}. Pedido feito em janeiro não vale mais para o mesmo ano: só para o seguinte.`
    : sit.mesPassou
      ? `Prazo: até o último dia útil de ${mesSeguinte(sit.mesPassou)}${sit.mesPassou === 12 ? ` de ${ano + 1}` : ''} (mês seguinte ao que passou${sit.caso === 'acima20' ? ' dos 20%' : ' do limite'}).`
      : 'Prazo: até o último dia útil do mês seguinte ao que passou do limite. Não espere janeiro.';
  return [
    { id: 'docs', titulo: 'Junte os documentos', texto: 'A lista está logo abaixo. O relatório mensal de cada mês o app já faz.' },
    { id: 'contador', titulo: 'Contrate um contador', texto: `ME precisa de contabilidade. Ele faz quase todos os passos seguintes, calcula o imposto de cada mês e as declarações. Peça orçamento a 2 ou 3; o Sebrae indica.${antes ? ' Faça isso antes de pedir a saída do MEI.' : ''}` },
    { id: 'comunicar', titulo: antes ? 'Peça a saída do MEI por opção' : 'Avise a Receita que saiu do MEI (desenquadramento)', texto: `No Portal do Simples Nacional, entre com gov.br e vá em SIMEI → "Desenquadramento do SIMEI". Escolha "${antes ? 'por opção' : 'por excesso de receita'}". É de graça. ${prazo}`, link: ['🌐', 'Abrir o Portal do Simples', r.me.linkSimples] },
    { id: 'dasn', titulo: 'Faça a declaração anual do MEI (DASN-SIMEI)', texto: antes
      ? `A do ano em que ainda foi MEI, até ${r.dasnPrazo} do ano seguinte, com tudo o que recebeu.`
      : `Coloque tudo o que recebeu no ano, mesmo acima do limite. ${sit.caso === 'acima20' ? 'O contador vai ver o que muda, porque o ano inteiro passa a contar como ME.' : 'Ela gera o DAS a mais sobre o excesso. Pague junto.'}`, link: ['🧾', 'Abrir a DASN-SIMEI', r.links.dasn] },
    { id: 'junta', titulo: 'Atualize o registro (Junta Comercial / Redesim)', texto: 'O MEI vira Empresário Individual (ME). O CNPJ continua o mesmo. O contador faz pela Junta do seu estado ou pelo gov.br; tem uma taxa que muda por estado.' },
    { id: 'prefeitura', titulo: 'Atualize a prefeitura', texto: 'Inscrição municipal, alvará e o cadastro para emitir nota como ME. Como ME, em geral a nota é exigida em todo serviço, inclusive para pessoa física.' },
    { id: 'das-me', titulo: 'Pare o DAS fixo do MEI e comece o DAS da ME', texto: `Como ME o DAS muda todo mês: é uma porcentagem do que você recebeu, calculada pelo contador. Vence dia ${r.me.dasVencimentoDia} do mês seguinte${antes ? ' (o de janeiro vence em fevereiro)' : ''}. Junto vem a guia do INSS do pró-labore.` },
    { id: 'conta', titulo: 'Separe o dinheiro: pró-labore e lucro', texto: 'Tudo entra na conta PJ. Você tira um pró-labore fixo (o "salário" do dono, com INSS) e o resto como lucro, que não paga imposto de renda. Anote em Finanças como "PJ → PF".' }
  ];
}

/** Aviso da regra de transição 2026 → 2027 (limite maior), se houver no config. */
function textoTransicao(sit, r, ano) {
  const t = r.me.transicao;
  if (!t) return null;
  if (sit.caso === 'ate20' && t.ate20ContinuaMEI) return `Regra nova (Resolução CGSN 198/2026): quem passou até 20% em ${ano} continua MEI em ${ano + 1}, porque o limite sobe. Paga só o DAS do excesso.`;
  if (sit.caso === 'acima20' && sit.total <= t.voltaSeAte) return `Regra nova (Resolução CGSN 198/2026): com até ${brl(t.voltaSeAte)} no ano, pode pedir para voltar ao MEI de ${t.pedidoDe} a ${t.pedidoAte}. Os impostos de ${ano} como ME continuam devidos.`;
  return null;
}

function cartaoCaso(sit, extra, { ano, abertoEsteAno, r, exemplo }) {
  const trans = textoTransicao(sit, r, ano);
  const quando = sit.mesPassou && !exemplo ? ` (em ${nomeMes(sit.mesPassou).toLowerCase()})` : '';
  if (sit.caso === 'ate20') return h('div', { class: 'aviso ' + (exemplo ? '' : 'ruim') },
    h('p', {}, h('strong', {}, `${exemplo ? 'Se passar' : 'Você passou'} ${brl(sit.excesso)} do limite${quando}: menos de 20%.`)),
    h('p', {}, `Continua MEI até 31/12, sem multa e sem retroativo. Paga um DAS a mais sobre o excesso (uns ${brl(extra)}) na declaração anual${trans ? '.' : ` e vira ME em 1º de janeiro de ${ano + 1}.`}`),
    trans ? h('p', {}, trans) : null);
  return h('div', { class: 'aviso ' + (exemplo ? '' : 'ruim') },
    h('p', {}, h('strong', {}, `${exemplo ? 'Se chegar a' : 'Você chegou a'} ${brl(sit.total)}: mais de 20% acima do limite (${brl(sit.comMargem)})${quando}.`)),
    h('p', {}, `Perde o MEI desde ${abertoEsteAno ? 'a abertura' : `1º de janeiro de ${ano}`} (retroativo). O ano inteiro paga como ME: uns ${brl(extra)} a mais do que os DAS já pagos, mais juros e multa.${exemplo ? '' : ' Procure um contador já.'}`),
    trans ? h('p', {}, trans) : null);
}

function documentos() {
  return [
    'Certificado do MEI (CCMEI) e o cartão do CNPJ',
    'RG e CPF; comprovante de endereço',
    'Conta gov.br prata ou ouro (para entrar no Portal do Simples e no e-CAC)',
    'Relatórios mensais de receita do ano (o app faz em Recebidos → Relatório)',
    'Comprovantes dos DAS pagos e as declarações anuais (DASN-SIMEI) dos anos anteriores',
    'Notas fiscais emitidas e recibos dos serviços',
    'Extratos da conta da empresa (PJ)',
    'Inscrição municipal / alvará, se tiver'
  ];
}

export async function mostrar() {
  const hoje = hojeISO();
  const ano = Number(hoje.slice(0, 4));
  const mesAtual = Number(hoje.slice(5, 7));
  const r = regras(ano);
  const rProx = regras(ano + 1);
  const [perfil, recebimentos, meta, ded] = await Promise.all([lerPerfil(), listarRecebimentos(), lerMeta('virarME'), lerDeducoesIR()]);
  const aut = await lerAutonomo(rProx);
  const feitos = { ...(meta.feitos || {}) };
  const porMes = recebidoPorMes(recebimentos, ano);
  const semMEI = !perfil.temMEI;
  const teto = semMEI ? r.tetoAnualMEI : tetoDoAno(r, ano, perfil.dataAbertura);
  const sit = situacaoExcesso(porMes, teto, r.toleranciaExcesso);
  const proj = projecaoAnual(sit.total, hoje, semMEI ? '' : perfil.dataAbertura);
  const ritmo = proj.poucosDados ? sit.total : Math.max(proj.valor, sit.total);
  const abertoEsteAno = !semMEI && perfil.dataAbertura && perfil.dataAbertura.slice(0, 4) === String(ano);
  const mesesMEI = Math.max(0, mesAtual - (abertoEsteAno ? Number(perfil.dataAbertura.slice(5, 7)) : 1) + 1);
  const dasPagos = dasMensal(r) * mesesMEI;
  const extra = custoExcesso({ situacao: sit, dasMEIPagos: dasPagos, r });
  let faturamento = ritmo;
  let proLabore = meta.proLabore ?? rProx.salarioMinimo;
  let contador = meta.contador ?? rProx.me.contadorPadrao;
  const guardar = () => salvarMeta('virarME', { feitos, proLabore, contador });
  const tetoProx = rProx.tetoAnualMEI;
  const diasAteFim = Math.round((Date.UTC(ano, 11, 31) - Date.UTC(ano, mesAtual - 1, Number(hoje.slice(8, 10)))) / 86400000);
  let modo = sit.caso === 'dentro' ? 'antes' : 'passei';

  // ---- modo "mudar antes": quanto ainda pode receber e quando pedir a saída ----
  const decisao = h('div');
  const desenharDecisao = () => {
    const passa = faturamento > tetoProx;
    const muito = faturamento > Math.round(tetoProx * (1 + rProx.toleranciaExcesso));
    decisao.replaceChildren(h('div', { class: 'aviso ' + (muito ? 'ruim' : passa ? '' : 'bom') },
      !passa
        ? h('p', {}, `Recebendo ${brl(faturamento)} em ${ano + 1}, cabe no MEI (limite ${brl(tetoProx)}). Não precisa mudar: o MEI é o mais barato.`)
        : h('p', {}, h('strong', {}, `Recebendo ${brl(faturamento)} em ${ano + 1}, passa do limite (${brl(tetoProx)})${muito ? ' em mais de 20%' : ''}.`)),
      passa ? h('p', {}, `Para ser ME desde 1º de janeiro de ${ano + 1}, sem multa e sem retroativo: peça a saída do MEI por opção até ${rProx.me.opcaoAte}/${ano}${diasAteFim >= 0 && diasAteFim <= 60 ? ` (faltam ${diasAteFim} dias)` : ''}. Pedido depois disso só vale em 1º de janeiro de ${ano + 2}.`) : null,
      passa && !muito ? h('p', { class: 'pequeno' }, 'Como passaria menos de 20%, também dá para continuar MEI o ano todo e só pagar 4,5% sobre o que passar. Mudar antes vale a pena se o valor pode crescer mais.') : null,
      muito ? h('p', { class: 'pequeno' }, 'Acima de 20% o MEI é cancelado desde janeiro e cobra o ano todo como ME, com multa. Por isso, mude antes.') : null));
  };

  const planoAntes = () => [
    semMEI ? h('div', { class: 'aviso info' }, h('p', {}, `Você está sem MEI no app. As contas abaixo usam o limite do MEI (${brl(teto)}) como se tivesse.`)) : null,
    h('p', { class: 'instrucao' }, 'Para não pagar multa nem imposto retroativo: não passe de 20% acima do limite no ano e, se o ano que vem vai passar, peça a saída do MEI antes de virar o ano.'),
    h('div', { class: 'kpis' },
      kpi(`Ainda pode receber em ${ano}`, brl(sit.falta), { sub: 'sem passar do limite', classe: sit.falta ? 'bom' : 'ruim' }),
      kpi('Margem dos 20%', brl(Math.max(0, sit.comMargem - sit.total)), { sub: 'até aqui sem retroativo', classe: sit.total > sit.comMargem ? 'ruim' : '' }),
      kpi(`Recebido em ${ano}`, brl(sit.total), { sub: teto ? `${pct(sit.total, teto)} do limite` : '' }),
      kpi('No ritmo de hoje', brl(ritmo), { sub: `fim de ${ano}`, classe: ritmo > sit.comMargem ? 'ruim' : ritmo > teto ? '' : 'bom' })),
    sit.caso !== 'dentro'
      ? cartaoCaso(sit, extra, { ano, abertoEsteAno, r })
      : ritmo > sit.comMargem
        ? h('div', { class: 'aviso ruim' }, h('p', {}, `No ritmo de hoje passaria MAIS de 20%. Não receba mais que ${brl(sit.comMargem - sit.total)} em ${ano}: o resto, combine com o cliente para janeiro.`))
        : ritmo > teto
          ? h('div', { class: 'aviso' }, h('p', {}, `No ritmo de hoje passaria até 20%: sem multa nem retroativo, só uns ${brl(Math.round((ritmo - teto) * r.me.anexoIV[0][1]))} de DAS a mais. Para não passar nada, deixe ${brl(ritmo - teto)} em serviços para janeiro.`))
          : null,
    secao(`🗓️ E em ${ano + 1}?`),
    campoAno(`Quanto espera receber em ${ano + 1}`),
    decisao
  ];

  // ---- modo "já passei": situação de verdade, ou exemplos se ainda não passou ----
  const campoAno = (rotulo) => campoDinheiro({ rotulo, valor: faturamento, dica: 'Começa com o ritmo de hoje. Mude para testar. Os impostos como ME logo abaixo usam este valor.', aoMudar: (v) => { faturamento = v; desenharDecisao(); calcular(); } });
  const planoPassei = () => {
    if (sit.caso !== 'dentro') return [cartaoCaso(sit, extra, { ano, abertoEsteAno, r }), campoAno('Quanto espera receber por ano')];
    const ex = (fator) => {
      const total = Math.round(teto * fator);
      const s2 = { caso: fator > 1 + r.toleranciaExcesso ? 'acima20' : 'ate20', total, excesso: total - teto, comMargem: sit.comMargem, mesPassou: 0 };
      return cartaoCaso(s2, custoExcesso({ situacao: s2, dasMEIPagos: dasMensal(r) * 12, r }), { ano, abertoEsteAno, r, exemplo: true });
    };
    return [
      h('div', { class: 'aviso bom' }, h('p', {}, `Você ainda não passou: recebeu ${brl(sit.total)} de ${brl(teto)}${semMEI ? ' (limite do MEI, como se tivesse)' : ''}. Veja como seria nos dois casos:`)),
      ex(1.1), ex(1.3),
      h('p', { class: 'pequeno' }, 'O limite conta só o que está em Recebidos (dinheiro recebido). Lançamentos em Finanças não entram.')
    ].concat(campoAno('Quanto espera receber por ano'));
  };

  const topo = h('div');
  const listaPassos = h('ol', { class: 'passos-check' });
  const desenharTopo = () => { topo.replaceChildren(...[...(modo === 'antes' ? planoAntes() : planoPassei())].filter(Boolean)); desenharDecisao(); };

  // ---- simulação ----
  const resultado = h('div');
  const calcular = () => {
    const me = custoME({ faturamento, proLabore, contador, r: rProx });
    const autE = estimativaAutonomo({
      receitas: Array(12).fill(Math.round(faturamento / 12)), meses: 12, plano: aut.plano, ano: ano + 1, r: rProx,
      iss: { modo: aut.issModo, porcento: aut.issPorcento, fixoAno: aut.issFixoAno }, deducoes: deducoesDoAno(ded, 12)
    });
    const dasMEI = dasMensal(rProx) * 12;
    const cabeMEI = faturamento <= tetoProx;
    resultado.replaceChildren(...[
      h('div', { class: 'kpis' },
        kpi('DAS da ME', brl(Math.round(me.das / 12)), { sub: `por mês · ${pct(me.das, faturamento)}` }),
        kpi('INSS do pró-labore', brl(Math.round((me.cpp + me.inssSocio) / 12)), { sub: 'por mês (31%)' }),
        kpi('Contador', brl(contador), { sub: 'por mês' }),
        kpi('Total no ano', brl(me.total), { sub: `${pct(me.total, faturamento)} do que recebe`, classe: 'ruim' })),
      h('div', { class: 'cartao' },
        h('h3', { style: 'margin:0 0 6px' }, `🧮 Como ME, recebendo ${brl(faturamento)} por ano`),
        linhaV(`DAS (Simples, obra: ${pct(me.das, faturamento)} do recebido)`, brl(me.das)),
        linhaV('INSS da empresa sobre o pró-labore (20%)', brl(me.cpp)),
        linhaV('Seu INSS sobre o pró-labore (11%)', brl(me.inssSocio)),
        me.irProLabore ? linhaV('Imposto de renda do pró-labore', brl(me.irProLabore)) : null,
        linhaV('Contador', brl(me.contador)),
        h('div', { class: 'linha-valor' }, h('strong', {}, 'Total no ano'), h('strong', { class: 'destaque valor-neg' }, brl(me.total))),
        h('p', { class: 'pequeno' }, 'O DAS da obra (Anexo IV) não inclui o INSS da empresa: por isso ele vem à parte. O ISS já está no DAS. O que sobra você tira como lucro, sem imposto de renda.'),
        me.passaLimiteME ? h('p', { class: 'erro pequeno' }, `Acima de ${brl(rProx.me.limiteME)} por ano deixa de ser ME (vira EPP). Converse com o contador.`) : null),
      h('div', { class: 'cartao' },
        h('h3', { style: 'margin:0 0 6px' }, '⚖️ Comparando os três jeitos'),
        linhaV('MEI (DAS fixo)', cabeMEI ? `${brl(dasMEI)} · ${pct(dasMEI, faturamento)}` : `não cabe (limite ${brl(tetoProx)})`, cabeMEI ? 'valor-pos' : ''),
        linhaV('ME (com contador)', `${brl(me.total)} · ${pct(me.total, faturamento)}`),
        linhaV('Autônomo no CPF', `${brl(autE.total)} · ${pct(autE.total, faturamento)}`),
        h('p', { class: 'pequeno' }, cabeMEI
          ? (sit.caso !== 'dentro' ? `Esse valor caberia no limite do MEI de ${rProx.ano}. Confirme com o contador se dá para continuar ou voltar ao MEI: seria o mais barato.` : 'Enquanto couber no limite, o MEI é o mais barato.')
          : me.total <= autE.total
            ? 'Acima do limite do MEI, a ME sai mais barata que trabalhar no CPF e deixa tudo certo com nota e CNPJ.'
            : 'Neste valor, trabalhar no CPF sairia mais barato, mas sem CNPJ e com o imposto de renda subindo junto com o que ganha. Converse com o contador.')),
      h('p', { class: 'pequeno' }, `Usa as regras de ${rProx.ano}${rProx.aproximado ? ' (aproximadas)' : ''}. O autônomo usa os seus ajustes da tela "Sem MEI" (INSS e ISS).`)
    ].filter(Boolean));
  };
  calcular();

  // ---- passo a passo (marcável) ----
  const desenharPassos = () => listaPassos.replaceChildren(...passos(modo, ano, sit, r).map(p => h('li', {},
    h('label', { class: 'campo-check' },
      h('input', { type: 'checkbox', checked: !!feitos[p.id], onChange: (ev) => { feitos[p.id] = ev.target.checked; guardar(); desenharPassos(); } }),
      h('span', {}, feitos[p.id] ? h('s', {}, p.titulo) : h('strong', {}, p.titulo), h('small', {}, p.texto))),
    p.link && !feitos[p.id] ? botaoLink(...p.link) : null)));
  desenharPassos();
  desenharTopo();

  montarTela({
    titulo: 'Virar ME (microempresa)',
    ajuda: 'virar-me',
    corpo: [
      segmento([{ valor: 'antes', texto: '🗓️ Mudar antes (sem multa)' }, { valor: 'passei', texto: '⚠️ Já passei do limite' }], modo,
        (v) => { modo = v; desenharTopo(); desenharPassos(); }),
      topo,
      secao('💸 Como ficam os impostos como ME'),
      h('details', { class: 'cartao' },
        h('summary', {}, '⚙️ Pró-labore e contador'),
        campoDinheiro({ rotulo: 'Pró-labore por mês', valor: proLabore, dica: 'O "salário" do dono, com INSS. O mínimo é 1 salário mínimo. Quanto menor, menos INSS (mas a aposentadoria também é menor).', aoMudar: (v) => { proLabore = v; guardar(); calcular(); } }),
        campoDinheiro({ rotulo: 'Contador por mês', valor: contador, dica: 'Peça orçamento: muda muito de cidade para cidade.', aoMudar: (v) => { contador = v; guardar(); calcular(); } })),
      resultado,

      secao('📋 O que muda como ME'),
      h('div', { class: 'cartao' },
        h('ul', {},
          h('li', {}, 'O CNPJ continua o mesmo. O nome passa a ser de Empresário Individual (ME).'),
          h('li', {}, `O DAS deixa de ser fixo: é uma porcentagem do que recebeu no mês (obra começa em ${String(rProx.me.anexoIV[0][1] * 100).replace('.', ',')}%).`),
          h('li', {}, 'Paga INSS do pró-labore todo mês (guia separada).'),
          h('li', {}, 'Precisa de contador e de nota fiscal nos serviços.'),
          h('li', {}, `Limite da ME: ${brl(rProx.me.limiteME)} por ano. Pode registrar funcionário.`),
          h('li', {}, 'Declarações: o contador faz a do Simples (DEFIS, no começo do ano) e as do pró-labore todo mês.'))),

      secao('✅ Passo a passo'),
      h('p', { class: 'pequeno' }, 'Marque o que já fez. Fica guardado.'),
      listaPassos,

      secao('📁 Documentos para separar'),
      h('div', { class: 'cartao' }, h('ul', {}, ...documentos().map(d => h('li', {}, d)))),
      botao('📄', 'Ver os relatórios mensais', () => irPara('relatorio/' + hoje.slice(0, 7))),

      h('p', { class: 'pequeno' }, 'Estimativa, sem contador. Prazos e porcentagens estão marcados para conferir. O Sebrae (0800 570 0800) orienta de graça.')
    ].filter(Boolean),
    voltar: { acao: () => irPara('impostos') }
  });
}
