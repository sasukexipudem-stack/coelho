// virar-me.js (tela) — #/virar-me: passou do limite do MEI e vai virar microempresa (ME).
// Situação do ano (dentro / até 20% / acima de 20%), simulação dos impostos como ME (Simples, Anexo IV)
// comparada com MEI e autônomo, o passo a passo (marcável) e os documentos. Contas em js/financas.js e js/calculos.js.
import { h, botao, botaoLink, montarTela, campoDinheiro, ir as irPara, secao, kpi } from '../ui.js';
import { lerPerfil, listarRecebimentos, regras, lerMeta, salvarMeta } from '../dados.js';
import { dasMensal, tetoDoAno, recebidoPorMes, situacaoExcesso, projecaoAnual } from '../calculos.js';
import { custoME, custoExcesso, estimativaAutonomo } from '../financas.js';
import { lerAutonomo, lerDeducoesIR, deducoesDoAno } from './impostos.js';
import { brl, hojeISO, nomeMes } from '../formato.js';

const pct = (parte, todo) => todo ? `${(parte / todo * 100).toFixed(1).replace('.', ',')}%` : '—';
const linhaV = (rot, val, cls) => h('div', { class: 'linha-valor' }, h('span', {}, rot), h('strong', cls ? { class: cls } : {}, val));
const mesSeguinte = (m) => nomeMes(m === 12 ? 1 : m + 1).toLowerCase();

/** Passo a passo. `quando` aparece embaixo do título; o texto pode depender do caso. */
function passos(caso, ano, sit, r) {
  const prazo = caso === 'acima20' && sit.mesPassou
    ? `Prazo: até o último dia útil de ${mesSeguinte(sit.mesPassou)}${sit.mesPassou === 12 ? ` de ${ano + 1}` : ''} (mês seguinte ao que passou dos 20%).`
    : `Prazo: até o último dia útil de janeiro de ${ano + 1}.`;
  return [
    { id: 'docs', titulo: 'Junte os documentos', texto: 'A lista está logo abaixo. O relatório mensal de cada mês o app já faz.' },
    { id: 'contador', titulo: 'Contrate um contador', texto: 'ME precisa de contabilidade. Ele faz quase todos os passos seguintes, calcula o imposto de cada mês e as declarações. Peça orçamento a 2 ou 3; o Sebrae indica.' },
    { id: 'comunicar', titulo: 'Avise a Receita que saiu do MEI (desenquadramento)', texto: `No Portal do Simples Nacional, entre com gov.br e vá em SIMEI → "Desenquadramento do SIMEI". Escolha "por excesso de receita". É de graça. ${prazo}`, link: ['🌐', 'Abrir o Portal do Simples', r.me.linkSimples] },
    { id: 'dasn', titulo: 'Faça a declaração anual do MEI (DASN-SIMEI) com o total certo', texto: `Coloque tudo o que recebeu no ano, mesmo acima do limite. ${caso === 'acima20' ? 'O contador vai ver o que muda, porque o ano inteiro passa a contar como ME.' : 'Ela gera o DAS a mais sobre o excesso. Pague junto.'}`, link: ['🧾', 'Abrir a DASN-SIMEI', r.links.dasn] },
    { id: 'junta', titulo: 'Atualize o registro (Junta Comercial / Redesim)', texto: 'O MEI vira Empresário Individual (ME). O CNPJ continua o mesmo. O contador faz pela Junta do seu estado ou pelo gov.br; tem uma taxa que muda por estado.' },
    { id: 'prefeitura', titulo: 'Atualize a prefeitura', texto: 'Inscrição municipal, alvará e o cadastro para emitir nota como ME. Como ME, em geral a nota é exigida em todo serviço, inclusive para pessoa física.' },
    { id: 'das-me', titulo: 'Pare o DAS fixo do MEI e comece o DAS da ME', texto: `Como ME o DAS muda todo mês: é uma porcentagem do que você recebeu, calculada pelo contador. Vence dia ${r.me.dasVencimentoDia}. Junto vem a guia do INSS do pró-labore.` },
    { id: 'conta', titulo: 'Separe o dinheiro: pró-labore e lucro', texto: 'Tudo entra na conta PJ. Você tira um pró-labore fixo (o "salário" do dono, com INSS) e o resto como lucro, que não paga imposto de renda. Anote em Finanças como "PJ → PF".' }
  ];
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
  const teto = perfil.temMEI ? tetoDoAno(r, ano, perfil.dataAbertura) : 0;
  const sit = situacaoExcesso(porMes, teto, r.toleranciaExcesso);
  const proj = projecaoAnual(sit.total, hoje, perfil.temMEI ? perfil.dataAbertura : '');
  const abertoEsteAno = perfil.dataAbertura && perfil.dataAbertura.slice(0, 4) === String(ano);
  const mesesMEI = Math.max(0, mesAtual - (abertoEsteAno ? Number(perfil.dataAbertura.slice(5, 7)) : 1) + 1);
  const extra = custoExcesso({ situacao: sit, dasMEIPagos: dasMensal(r) * mesesMEI, r });
  let faturamento = Math.max(proj.poucosDados ? 0 : proj.valor, sit.total, 0);
  let proLabore = meta.proLabore ?? rProx.salarioMinimo;
  let contador = meta.contador ?? rProx.me.contadorPadrao;
  const guardar = () => salvarMeta('virarME', { feitos, proLabore, contador });

  // ---- situação do ano ----
  const caso = perfil.temMEI ? sit.caso : 'sem-mei';
  const situacao = {
    'sem-mei': h('div', { class: 'aviso info' }, h('p', {}, 'Você está sem MEI. Esta tela mostra como seria ter uma microempresa (ME) e o que precisa para isso. O comum é começar pelo MEI.')),
    dentro: h('div', { class: 'aviso ' + (!proj.poucosDados && proj.valor > teto ? 'ruim' : 'bom') },
      h('p', {}, `Você ainda está dentro do limite: recebeu ${brl(sit.total)} de ${brl(teto)}. Faltam ${brl(sit.falta)}.`),
      !proj.poucosDados && proj.valor > teto
        ? h('p', {}, `No ritmo de hoje, termina o ano com ${brl(proj.valor)}: ${proj.valor <= sit.comMargem ? 'passaria até 20% (paga a diferença e vira ME no ano que vem)' : 'passaria MAIS de 20% (perde o MEI desde janeiro)'}. Se der, deixe serviço para janeiro e fale com um contador.`)
        : h('p', {}, 'Veja abaixo o que acontece se passar, para não ser pego de surpresa.')),
    ate20: h('div', { class: 'aviso ruim' },
      h('p', {}, h('strong', {}, `Você passou ${brl(sit.excesso)} do limite${sit.mesPassou ? ` (em ${nomeMes(sit.mesPassou).toLowerCase()})` : ''}, mas menos de 20%.`)),
      h('p', {}, `Continua MEI até 31/12. Paga um DAS a mais sobre o excesso (uns ${brl(extra)}) na declaração anual e vira ME em 1º de janeiro de ${ano + 1}.`)),
    acima20: h('div', { class: 'aviso ruim' },
      h('p', {}, h('strong', {}, `Você passou mais de 20% do limite (${brl(sit.total)} de ${brl(sit.comMargem)})${sit.mesPassou ? `, em ${nomeMes(sit.mesPassou).toLowerCase()}` : ''}.`)),
      h('p', {}, `Deixa de ser MEI desde ${abertoEsteAno ? 'a abertura' : `1º de janeiro de ${ano}`}. O ano inteiro paga como ME: uns ${brl(extra)} a mais do que os DAS já pagos, fora juros e multa. Procure um contador já.`))
  }[caso];

  const tetoProx = rProx.tetoAnualMEI;
  const dicaLimite = perfil.temMEI && caso !== 'dentro' && tetoProx > r.tetoAnualMEI
    ? h('p', { class: 'pequeno' }, `O limite do MEI sobe para ${brl(tetoProx)} em ${ano + 1}. Pergunte ao contador se, no seu caso, dá para continuar ou voltar ao MEI.`)
    : null;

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
          ? (caso === 'ate20' || caso === 'acima20' ? `Esse valor caberia no limite do MEI de ${rProx.ano}. Confirme com o contador se dá para continuar ou voltar ao MEI: seria o mais barato.` : 'Enquanto couber no limite, o MEI é o mais barato.')
          : me.total <= autE.total
            ? 'Acima do limite do MEI, a ME sai mais barata que trabalhar no CPF e deixa tudo certo com nota e CNPJ.'
            : 'Neste valor, trabalhar no CPF sairia mais barato, mas sem CNPJ e com o imposto de renda subindo junto com o que ganha. Converse com o contador.')),
      h('p', { class: 'pequeno' }, `Usa as regras de ${rProx.ano}${rProx.aproximado ? ' (aproximadas)' : ''}. O autônomo usa os seus ajustes da tela "Sem MEI" (INSS e ISS).`)
    ].filter(Boolean));
  };
  calcular();

  // ---- passo a passo (marcável) ----
  const listaPassos = h('ol', { class: 'passos-check' });
  const desenharPassos = () => listaPassos.replaceChildren(...passos(caso, ano, sit, r).map(p => h('li', {},
    h('label', { class: 'campo-check' },
      h('input', { type: 'checkbox', checked: !!feitos[p.id], onChange: (ev) => { feitos[p.id] = ev.target.checked; guardar(); desenharPassos(); } }),
      h('span', {}, feitos[p.id] ? h('s', {}, p.titulo) : h('strong', {}, p.titulo), h('small', {}, p.texto))),
    p.link && !feitos[p.id] ? botaoLink(...p.link) : null)));
  desenharPassos();

  montarTela({
    titulo: 'Passou do limite: virar ME',
    ajuda: 'virar-me',
    corpo: [
      situacao,
      dicaLimite,
      perfil.temMEI ? h('div', { class: 'kpis' },
        kpi(`Recebido em ${ano}`, brl(sit.total), { sub: teto ? `${pct(sit.total, teto)} do limite` : '' }),
        kpi('Limite + 20%', brl(sit.comMargem), { sub: `limite ${brl(teto)}` })) : null,

      secao('💸 Como ficam os impostos como ME'),
      campoDinheiro({ rotulo: 'Quanto espera receber por ano', valor: faturamento, dica: 'Começa com o ritmo de hoje. Mude para testar.', aoMudar: (v) => { faturamento = v; guardar(); calcular(); } }),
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
