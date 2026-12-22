// dividas.js (tela) — dívidas: plano para sair delas (#/dividas) e uma dívida (#/divida/<id> ou #/divida/nova).
// Contas em js/financas.js (ordenarDividas, planoQuitacao, mesesParaQuitar, jurosDoMes).
import { h, botao, montarTela, campoTexto, campoDinheiro, campoDecimal, confirmar, recado, ir, escolha, segmento, itemLista, lista, secao, kpi, perguntarOpcoes } from '../ui.js';
import { listarDividas, lerDivida, salvarDivida, apagarDivida, anotarDivida, novaDivida, TIPOS_DIVIDA, lerMeta, salvarMeta, salvarMovimento, novoMovimento } from '../dados.js';
import { ordenarDividas, planoQuitacao, mesesParaQuitar, jurosDoMes, historicoDaDivida } from '../financas.js';
import { somarMeses } from '../obrigacoes.js';
import { linhas, chaveLinha } from '../graficos.js';
import { brl, hojeISO, nomeMes } from '../formato.js';

const pct = (n) => String(Math.round((n || 0) * 10) / 10).replace('.', ',') + '%';

const mesesTexto = (n) => `${n} ${n === 1 ? 'mês' : 'meses'}`;
/** "outubro de 2028", daqui a n meses */
const mesDaqui = (n) => { const m = somarMeses(hojeISO().slice(0, 7), n); return `${nomeMes(Number(m.slice(5))).toLowerCase()} de ${m.slice(0, 4)}`; };
function quandoAcaba(meses) {
  if (meses === Infinity) return 'nunca (o que você paga não cobre os juros)';
  return meses === 0 ? 'já está quitada' : `${mesesTexto(meses)} (${mesDaqui(meses)})`;
}
/** Linha "Só com as parcelas … 22 meses / outubro de 2028". */
const linhaFim = (chave, rotulo, plano) => h('div', { class: 'linha-valor' },
  h('span', {}, chaveLinha(chave), rotulo),
  h('strong', { class: 'fim-divida' }, plano.semFim ? 'não acaba' : mesesTexto(plano.meses), plano.semFim ? null : h('small', {}, mesDaqui(plano.meses))));

/** Até quantos meses para a frente o gráfico vai. */
const MAX_MESES = 60;

/**
 * Gráfico da dívida ao todo: o que já foi (linha escura), só com as parcelas (cinza) e com o valor a mais (laranja).
 * sem, com: planoQuitacao(); com = null quando não tem valor a mais.
 */
function graficoDivida({ anotado, total, sem, com }) {
  const mesHoje = hojeISO().slice(0, 7);
  const passado = historicoDaDivida(anotado, mesHoje, total);
  const hoje = passado.valores.length - 1;
  // vai até a dívida acabar; quando não acaba, mostra 2 anos crescendo
  const alcance = Math.min(MAX_MESES, Math.max(12, ...[sem, com].filter(Boolean).map(p => p.semFim ? 24 : p.meses)));
  const futuro = (p) => [...Array(hoje).fill(null), ...p.saldos.slice(0, alcance + 1)];
  const vazio = (l) => [...l, ...Array(Math.max(0, hoje + alcance + 1 - l.length)).fill(null)];
  const nome = (i) => mesDaqui(i - hoje);
  const quanto = (p, i) => p.saldos[i - hoje] ?? 0;
  const fim = hoje + alcance;
  return linhas({
    marcas: [hoje, fim, 0, Math.round((hoje + fim) / 2)],
    series: [
      { classe: 'g-sem', valores: vazio(futuro(sem)) },
      ...(com ? [{ classe: 'g-com', valores: vazio(futuro(com)) }] : []),
      { classe: 'g-passado', valores: vazio(passado.valores) }
    ],
    inicial: hoje, maximo: Math.max(total * 1.15, ...passado.valores),
    resumo: 'Quanto você deve ao todo, mês a mês',
    rotuloX: (i) => i === hoje ? 'hoje' : `${somarMeses(passado.inicio, i).slice(5)}/${somarMeses(passado.inicio, i).slice(2, 4)}`,
    ler: (i) => i <= hoje
      ? [h('strong', {}, brl(passado.valores[i])), h('span', {}, i === hoje ? 'é o que você deve hoje' : `em ${nome(i)}`)]
      : [h('strong', {}, com ? chaveLinha('g-com') : null, brl(quanto(com || sem, i))), h('span', {}, `em ${nome(i)}`),
        com ? h('span', { class: 'g-outra' }, chaveLinha('g-sem'), `${brl(quanto(sem, i))} só com as parcelas`) : null]
  });
}

export async function mostrarLista() {
  await anotarDivida();
  const [dividas, meta, anotado] = await Promise.all([listarDividas(), lerMeta('financas'), lerMeta('historicoDividas')]);
  const metodo = meta.metodo || 'avalanche';
  const ordem = ordenarDividas(dividas, metodo);
  const quitadas = dividas.filter(d => !(d.saldo > 0));
  const total = ordem.reduce((s, d) => s + d.saldo, 0);
  const parcelas = ordem.reduce((s, d) => s + Math.min(d.parcela || 0, d.saldo), 0);
  const juros = ordem.reduce((s, d) => s + jurosDoMes(d.saldo, d.jurosMes), 0);
  let extra = meta.extraDividas || 0;
  const resultado = h('div');
  const simular = () => {
    const sem = planoQuitacao(ordem, 0, metodo);
    const com = planoQuitacao(ordem, extra, metodo);
    const nome = (id) => ordem.find(d => d.id === id)?.credor || 'sem nome';
    resultado.replaceChildren(...[
      graficoDivida({ anotado, total, sem, com: extra ? com : null }),
      linhaFim('g-sem', 'Só com as parcelas', sem),
      extra ? linhaFim('g-com', `Com ${brl(extra)} a mais por mês`, com) : null,
      !com.semFim && !sem.semFim && extra ? h('p', { class: 'pequeno' }, `Juros que você deixa de pagar: ${brl(sem.jurosTotal - com.jurosTotal)}.`) : null,
      com.semFim
        ? h('div', { class: 'aviso ruim' }, h('p', {}, 'Do jeito que está, a dívida cresce mais do que você paga. Procure o credor para renegociar (veja as dicas abaixo) ou aumente o valor por mês.'))
        : h('ol', { class: 'pequeno' }, ...com.quitadas.map(q => h('li', {}, `${nome(q.id)}: quitada em ${quandoAcaba(q.mes)}`)))].filter(Boolean));
  };
  if (ordem.length) simular();

  montarTela({
    titulo: 'Dívidas',
    ajuda: 'dividas',
    corpo: [
      ordem.length
        ? h('div', { class: 'kpis' },
          kpi('Deve ao todo', brl(total), { classe: 'ruim' }),
          kpi('Parcelas/mês', brl(parcelas)),
          kpi('Juros/mês', brl(juros), { sub: 'quanto cresce por mês' }))
        : h('div', { class: 'aviso info' }, h('p', {}, 'Coloque aqui tudo o que você deve: cartão, cheque especial, empréstimo, carnê, conta atrasada, dinheiro emprestado de alguém. Ver tudo junto é o primeiro passo para sair.')),

      ordem.length ? secao('Em que ordem pagar') : null,
      ordem.length ? segmento([{ valor: 'avalanche', texto: '🔥 Mais cara primeiro' }, { valor: 'bola-de-neve', texto: '⛄ Menor primeiro' }], metodo, async (v) => { await salvarMeta('financas', { metodo: v }); mostrarLista(); }) : null,
      ordem.length ? h('p', { class: 'pequeno' }, metodo === 'avalanche'
        ? 'Pague a parcela de todas e ponha o dinheiro que sobrar na de juros mais alto. É o jeito que paga menos juros.'
        : 'Pague a parcela de todas e ponha o que sobrar na menor. Você quita uma logo e ganha ânimo. Paga um pouco mais de juros.') : null,
      lista(ordem.map((d, i) => itemLista({
        ico: i === 0 ? '🎯' : (TIPOS_DIVIDA[d.tipo]?.ico || '📦'),
        titulo: `${i + 1}º ${d.credor || '(sem nome)'}`,
        sub: `${TIPOS_DIVIDA[d.tipo]?.nome || ''} · juros ${pct(d.jurosMes)} ao mês${d.parcela ? ` · parcela ${brl(d.parcela)}` : ''}${d.atrasada ? ' · ⚠️ atrasada' : ''}`,
        valor: brl(d.saldo),
        classeValor: 'valor-neg',
        acao: () => ir('divida/' + d.id)
      })), 'Nenhuma dívida. 🎉'),
      botao('➕', 'Colocar uma dívida', () => ir('divida/nova'), ordem.length ? '' : 'btn-principal'),

      ordem.length ? secao('🧮 Quando você fica livre') : null,
      ordem.length ? h('div', { class: 'cartao' },
        campoDinheiro({
          rotulo: 'Quanto a mais por mês dá para pôr nas dívidas?', dica: 'Além das parcelas. Veja quanto sobra no Plano do mês.',
          valor: extra, aoMudar: (v) => { extra = v; simular(); salvarMeta('financas', { extraDividas: v }); }
        }),
        resultado) : null,

      quitadas.length ? secao(`✅ Quitadas (${quitadas.length})`) : null,
      quitadas.length ? lista(quitadas.map(d => itemLista({ ico: '✅', titulo: d.credor || '(sem nome)', sub: TIPOS_DIVIDA[d.tipo]?.nome, acao: () => ir('divida/' + d.id) }))) : null,

      secao('💡 Como sair das dívidas'),
      h('details', { class: 'cartao' }, h('summary', {}, '1. Pare de aumentar a dívida'),
        h('p', {}, 'Guarde o cartão de crédito até pagar. Não use o cheque especial como se fosse seu dinheiro. Não pegue empréstimo novo para pagar parcela atrasada, a não ser que os juros do novo sejam bem menores (ex.: trocar cartão por consignado).')),
      h('details', { class: 'cartao' }, h('summary', {}, '2. Primeiro o essencial, depois a dívida'),
        h('p', {}, 'Moradia, água, luz, comida, remédio e o transporte para trabalhar vêm antes. Sem trabalhar, não tem como pagar ninguém.'),
        h('p', {}, 'Depois, a parcela mínima de todas as dívidas. O que sobrar vai para a primeira da lista.')),
      h('details', { class: 'cartao' }, h('summary', {}, '3. Negocie (quase sempre dá desconto)'),
        h('p', {}, 'Ligue ou vá no banco/loja e diga: "Quero pagar, mas só consigo R$ X por mês". Peça desconto dos juros e da multa. Pagamento à vista costuma ter desconto grande.'),
        h('p', {}, 'Feirões de renegociação (Serasa, bancos, Procon) acontecem várias vezes por ano. Só aceite parcela que cabe no seu Plano do mês: acordo quebrado volta com tudo.'),
        h('p', {}, 'Cartão de crédito: os juros do rotativo têm limite por lei (não podem passar do valor da dívida). Peça para parcelar a fatura com juros menores.')),
      h('details', { class: 'cartao' }, h('summary', {}, '4. Descubra todas as dívidas no seu nome'),
        h('p', {}, 'No site do Banco Central, o "Registrato" mostra de graça todos os empréstimos e cartões no seu CPF (entra com a conta gov.br).'),
        h('p', {}, 'O Serasa e o Boa Vista mostram de graça as contas negativadas.')),
      h('details', { class: 'cartao' }, h('summary', {}, '⚠️ Cuidado com golpes'),
        h('p', {}, 'Ninguém "limpa seu nome" cobrando taxa adiantada. Não pague boleto de acordo que chegou por mensagem sem conferir no site ou app oficial do credor.')),
      h('p', { class: 'pequeno' }, 'Isto é orientação geral. Em caso de dívida muito alta (superendividamento), a Defensoria Pública e o Procon ajudam de graça a montar um plano com todos os credores (Lei 14.181/2021).')
    ],
    voltar: { acao: () => ir('financas') }
  });
}

export async function mostrar([id]) {
  const nova = id === 'nova';
  const d = nova ? novaDivida() : await lerDivida(id);
  if (!d) { ir('dividas'); return; }
  const erroEl = h('p', { class: 'erro' });
  const previsao = h('div', { class: 'aviso info' });
  const atualizar = () => {
    const r = mesesParaQuitar(d.saldo, d.jurosMes, d.parcela);
    previsao.replaceChildren(...[
      h('p', {}, `Juros deste mês: ${brl(jurosDoMes(d.saldo, d.jurosMes))}.`),
      d.parcela ? h('p', {}, `Pagando ${brl(d.parcela)} por mês, acaba em ${quandoAcaba(r.meses)}.`) : h('p', {}, 'Sem parcela definida: coloque quanto você paga por mês para ver quando acaba.'),
      d.parcela && r.meses !== Infinity && r.juros > 0 ? h('p', { class: 'pequeno' }, `Total de juros até quitar: ${brl(r.juros)}.`) : null].filter(Boolean));
  };
  atualizar();
  let jurosMexido = !nova;
  const campoJuros = campoDecimal({
    rotulo: 'Juros por mês', sufixo: '% ao mês', valor: d.jurosMes,
    dica: 'Está no contrato ou no extrato como "CET mensal". Não sabe? Deixe o valor que o app sugeriu para esse tipo.',
    aoMudar: (v) => { d.jurosMes = v || 0; jurosMexido = true; atualizar(); }
  });

  const salvar = async () => {
    if (!d.credor.trim()) { erroEl.textContent = 'Coloque para quem você deve.'; return; }
    if (!d.saldo && nova) { erroEl.textContent = 'Coloque quanto deve hoje.'; return; }
    await salvarDivida(d);
    recado('✔ Salvo', 1800);
    ir('dividas');
  };

  montarTela({
    titulo: nova ? 'Nova dívida' : (d.credor || 'Dívida'),
    ajuda: 'dividas',
    corpo: [
      campoTexto({ rotulo: 'Para quem você deve', valor: d.credor, placeholder: 'Ex.: Cartão Nubank, Casas Bahia, cunhado', aoMudar: (v) => { d.credor = v; } }),
      h('p', { class: 'rotulo' }, 'Tipo'),
      escolha(Object.entries(TIPOS_DIVIDA).map(([k, t]) => ({ valor: k, texto: t.nome, ico: t.ico })), d.tipo, (v) => {
        d.tipo = v;
        if (!jurosMexido) { d.jurosMes = TIPOS_DIVIDA[v].juros; campoJuros.querySelector('input').value = String(d.jurosMes).replace('.', ','); atualizar(); }
      }),
      campoDinheiro({ rotulo: 'Quanto deve hoje (saldo)', dica: 'O valor para quitar hoje. Pergunte no banco/loja ou veja no app deles.', valor: d.saldo, aoMudar: (v) => { d.saldo = v; atualizar(); } }),
      campoDinheiro({ rotulo: 'Parcela por mês', dica: 'Quanto você paga (ou combinou pagar) por mês. Cartão: o valor que você consegue pagar da fatura.', valor: d.parcela, aoMudar: (v) => { d.parcela = v; atualizar(); } }),
      campoJuros,
      previsao,
      campoTexto({ rotulo: 'Vence todo dia', valor: String(d.dia || ''), teclado: 'numeric', aoMudar: (v) => { d.dia = Math.min(31, Math.max(1, parseInt(v, 10) || 1)); } }),
      h('p', { class: 'rotulo' }, 'Está atrasada?'),
      segmento([{ valor: false, texto: 'Não, em dia' }, { valor: true, texto: '⚠️ Sim, atrasada' }], !!d.atrasada, (v) => { d.atrasada = v; }),
      campoTexto({ rotulo: 'Anotação (opcional)', valor: d.observacao, placeholder: 'Ex.: falei com a gerente dia 10, prometeu proposta', aoMudar: (v) => { d.observacao = v; } }),
      erroEl,
      nova ? null : h('div', { class: 'linha-acoes' },
        botao('💸', 'Paguei uma parcela', async () => {
          const campo = campoDinheiro({ rotulo: 'Quanto pagou', valor: d.parcela || 0 });
          const ok = await perguntarOpcoes(`Pagamento para ${d.credor}`, [{ ico: '✔', texto: 'Lançar', valor: true, classe: 'btn-principal' }], [campo, h('p', { class: 'pequeno' }, 'Sai do saldo da dívida e entra nos seus gastos do mês (Dívida).')]);
          if (!ok || !campo.valor()) return;
          d.saldo = Math.max(0, d.saldo - campo.valor());
          await salvarDivida(d);
          await salvarMovimento(novoMovimento({ tipo: 'saida', conta: 'pf', categoria: 'dividas', valor: campo.valor(), descricao: `Parcela — ${d.credor}`, dividaId: d.id }));
          recado(d.saldo ? '✔ Pagamento lançado' : '🎉 Dívida quitada!', 2500);
          mostrar([d.id]);
        }),
        botao('🗑️', 'Apagar', async () => {
          if (!await confirmar(`Apagar a dívida "${d.credor}"? Os pagamentos já lançados continuam nos gastos.`, { sim: 'Sim, apagar', icoSim: '🗑️', perigo: true })) return;
          await apagarDivida(d.id); ir('dividas');
        }, 'btn-perigo'))
    ],
    voltar: { acao: () => ir('dividas') },
    proximo: { ico: '✔', texto: 'Salvar', acao: salvar }
  });
}
