// orcamentos.js — "Meus orçamentos" (#/orcs) e o detalhe de um orçamento (#/orc-ver/<id>).
// No detalhe: mudar situação, registrar entrada, e por etapa: dias do parceiro e cobrar.
import { h, botao, montarTela, confirmar, perguntarOpcoes, recado, ir, selo, campoTexto, segmento, secao, lista, itemLista } from '../ui.js';
import {
  listarOrcamentos, salvarOrcamento, apagarOrcamento, listarClientes, lerCliente, listarParceiros,
  SITUACOES_ORCAMENTO, FORMAS_PAGAMENTO, novoRecebimento, salvarRecebimento, lerRecebimento
} from '../dados.js';
import { valorEtapa, totalOrcamento } from '../calculos.js';
import { brl, dataBR, hojeISO } from '../formato.js';
import { carregarOrc, podeEditar, enviarPDF } from './orcamento.js';

function seloSituacao(s) {
  const x = SITUACOES_ORCAMENTO[s] || { ico: '', nome: s };
  return selo(`${x.ico} ${x.nome}`, 'sit-' + s);
}

const SITUACAO_ETAPA = { aberta: '🔨 Aberta', cobrada: '💰 Cobrada' };

/** Pergunta como o dinheiro chegou e em que dia. Devolve { forma, data } ou null. */
export async function perguntarRecebimento(texto) {
  const data = campoTexto({ rotulo: 'Dia que recebeu', tipo: 'date', valor: hojeISO() });
  data.input.max = hojeISO();
  const forma = await perguntarOpcoes(texto,
    Object.entries(FORMAS_PAGAMENTO).map(([v, t]) => ({ ico: t.split(' ')[0], texto: t.split(' ').slice(1).join(' '), valor: v })),
    [data]);
  if (!forma) return null;
  return { forma, data: data.input.value || hojeISO() };
}

// ---------- lista ----------

export async function mostrarLista([filtroParam]) {
  const [orcs, clientes] = await Promise.all([listarOrcamentos(), listarClientes()]);
  const nomeCliente = (id) => clientes.find(c => c.id === id)?.nome || 'Sem cliente';
  const filtro = filtroParam || 'abertos';
  const GRUPOS = {
    abertos: [['🧱 Em obra', ['andamento', 'aprovado']], ['📤 Esperando o cliente', ['enviado']], ['✏️ Rascunhos', ['rascunho']]],
    terminados: [['✅ Concluídos', ['concluido']], ['❌ Recusados', ['recusado']]]
  };
  const soma = (sits) => orcs.filter(o => sits.includes(o.situacao)).reduce((t, o) => t + totalOrcamento(o), 0);
  const conta = (sits) => orcs.filter(o => sits.includes(o.situacao)).length;
  const enviados = orcs.filter(o => o.situacao !== 'rascunho').length;
  const aprovados = conta(['aprovado', 'andamento', 'concluido']);
  const corpo = [
    h('div', { class: 'kpis' },
      h('div', { class: 'kpi' }, h('small', {}, 'Em obra'), h('strong', {}, brl(soma(['aprovado', 'andamento']))), h('span', {}, `${conta(['aprovado', 'andamento'])} obras`)),
      h('div', { class: 'kpi' }, h('small', {}, 'Esperando resposta'), h('strong', {}, brl(soma(['enviado']))), h('span', {}, `${conta(['enviado'])} orçamentos`)),
      h('div', { class: 'kpi' }, h('small', {}, 'Aprovação'), h('strong', {}, enviados ? `${Math.round(aprovados / enviados * 100)}%` : '—'), h('span', {}, `${aprovados} de ${enviados} enviados`))),
    botao('📝', 'Novo orçamento', () => ir('novo-orcamento'), 'btn-principal'),
    segmento([{ valor: 'abertos', texto: 'Em aberto' }, { valor: 'terminados', texto: 'Terminados' }], filtro, (v) => ir('orcs/' + v))
  ];
  for (const [titulo, sits] of GRUPOS[filtro] || GRUPOS.abertos) {
    const doGrupo = orcs.filter(o => sits.includes(o.situacao));
    if (!doGrupo.length) continue;
    corpo.push(secao(`${titulo} (${doGrupo.length})`));
    corpo.push(lista(doGrupo.map(o => {
      const cobradas = o.etapas.filter(e => e.situacao === 'cobrada').length;
      return itemLista({
        ico: SITUACOES_ORCAMENTO[o.situacao]?.ico,
        titulo: nomeCliente(o.clienteId),
        sub: `Nº ${o.numero} · ${o.etapas.length} ${o.etapas.length === 1 ? 'etapa' : 'etapas'}${cobradas ? ` (${cobradas} cobrada${cobradas > 1 ? 's' : ''})` : ''} · ${dataBR((o.criadoEm || '').slice(0, 10))}`,
        valor: brl(totalOrcamento(o)),
        acao: () => ir(o.situacao === 'rascunho' ? `orc/${o.id}/resumo` : 'orc-ver/' + o.id)
      });
    })));
  }
  if (!orcs.some(o => (GRUPOS[filtro] || GRUPOS.abertos).some(([, sits]) => sits.includes(o.situacao)))) {
    corpo.push(lista([], filtro === 'abertos' ? 'Nenhum orçamento em aberto. Toque em "Novo orçamento".' : 'Nenhum orçamento terminado ainda.'));
  }
  montarTela({ titulo: 'Orçamentos', ajuda: 'orcamentos', corpo });
}

// ---------- detalhe ----------

export async function mostrarDetalhe([id]) {
  const orc = await carregarOrc(id);
  if (!orc) return;
  const [cliente, parceiros] = await Promise.all([lerCliente(orc.clienteId), listarParceiros()]);
  const recarregar = () => mostrarDetalhe([orc.id]);
  const mudar = async (sit) => { orc.situacao = sit; await salvarOrcamento(orc); recarregar(); };
  const corpo = [];

  corpo.push(h('div', { class: 'cartao' },
    h('h2', {}, `Orçamento Nº ${orc.numero}`),
    h('p', { class: 'instrucao' }, cliente?.nome || 'Sem cliente'),
    cliente?.endereco ? h('p', { class: 'pequeno' }, cliente.endereco) : null,
    h('div', { class: 'linha-valor' }, h('span', {}, 'Total da mão de obra'), h('strong', { class: 'destaque' }, brl(totalOrcamento(orc)))),
    h('p', {}, seloSituacao(orc.situacao))));

  const editar = botao('✏️', 'Mudar o orçamento', async () => {
    if (orc.situacao === 'aprovado' && !await confirmar('O cliente já aprovou. Mudar mesmo assim? Lembre de mandar o PDF novo para ele.', { sim: 'Sim, mudar' })) return;
    ir(`orc/${orc.id}/etapas`);
  });
  const reenviar = botao('📤', 'Enviar o PDF pelo WhatsApp', async () => { await enviarPDF(orc); recarregar(); });
  const apagarBtn = botao('🗑️', 'Apagar este orçamento', async () => {
    if (await confirmar(`Apagar o orçamento Nº ${orc.numero}${cliente ? ' de ' + cliente.nome : ''}? Não dá para desfazer.`, { sim: 'Sim, apagar', icoSim: '🗑️', perigo: true })) {
      await apagarOrcamento(orc.id); recado('Orçamento apagado'); ir('orcs');
    }
  }, 'btn-perigo');

  if (orc.situacao === 'rascunho') {
    corpo.push(botao('✏️', 'Continuar o orçamento', () => ir(`orc/${orc.id}/${orc.clienteId ? 'etapas' : 'cliente'}`), 'btn-principal'), apagarBtn);
  } else if (orc.situacao === 'enviado') {
    corpo.push(h('h3', {}, 'O cliente respondeu?'),
      h('div', { class: 'escolhas' },
        botao('👍', 'Cliente aprovou', () => mudar('aprovado'), 'btn-principal'),
        botao('❌', 'Cliente não quis', async () => { if (await confirmar('Marcar que o cliente não quis o orçamento?', { sim: 'Sim, marcar' })) mudar('recusado'); })),
      editar, reenviar, apagarBtn);
  } else if (orc.situacao === 'recusado') {
    corpo.push(botao('↩️', 'O cliente mudou de ideia', () => mudar('enviado')), apagarBtn);
  } else {
    // aprovado, andamento, concluido
    if (orc.entrada?.valor) {
      // se o recebimento da entrada foi apagado, volta a pedir "Recebi a entrada"
      if (orc.entrada.recebimentoId && !await lerRecebimento(orc.entrada.recebimentoId)) orc.entrada.recebimentoId = null;
      if (!orc.entrada.recebimentoId) {
        corpo.push(h('div', { class: 'aviso' },
          h('p', {}, `Entrada combinada: ${brl(orc.entrada.valor)}.`),
          botao('💵', 'Recebi a entrada', async () => {
            const r = await perguntarRecebimento(`Como recebeu a entrada de ${brl(orc.entrada.valor)}?`);
            if (!r) return;
            const rec = novoRecebimento({
              orcamentoId: orc.id, etapaId: 'entrada', descricao: `Entrada — orçamento Nº ${orc.numero}`,
              valor: orc.entrada.valor, situacao: 'recebido', data: r.data, forma: r.forma,
              tomador: { nome: cliente?.nome || '', cpf: cliente?.cpf || '' }
            });
            await salvarRecebimento(rec);
            orc.entrada.recebimentoId = rec.id;
            if (orc.situacao === 'aprovado') orc.situacao = 'andamento';
            await salvarOrcamento(orc);
            recado('✔ Entrada registrada'); recarregar();
          }, 'btn-principal')));
      } else {
        const rec = await lerRecebimento(orc.entrada.recebimentoId);
        corpo.push(h('p', { class: 'pequeno' }, rec?.situacao === 'recebido'
          ? `✔ Entrada de ${brl(orc.entrada.valor)} recebida em ${dataBR(rec.data)}.`
          : `Entrada de ${brl(orc.entrada.valor)}: está em "Dinheiro recebido", a receber.`));
      }
    }

    corpo.push(h('h2', {}, 'Etapas'));
    orc.etapas.forEach((e, n) => {
      const parc = parceiros.find(p => p.id === e.parceiroId);
      const card = h('div', { class: 'cartao' },
        h('div', { class: 'linha-valor' }, h('strong', {}, `${n + 1}. ${e.nome}`), h('strong', {}, brl(valorEtapa(e, orc.deslocamentoModo)))),
        h('p', {}, selo(SITUACAO_ETAPA[e.situacao] || e.situacao, 'et-' + e.situacao),
          parc ? h('span', { class: 'pequeno' }, ` 🤝 ${parc.nome}: ${e.diasParceiro.length} ${e.diasParceiro.length === 1 ? 'dia marcado' : 'dias marcados'}`) : null));
      if (e.situacao === 'aberta') {
        if (e.parceiroId) card.append(botao('📅', `Dias que ${parc?.nome || 'o parceiro'} trabalhou`, () => ir(`dias/${orc.id}/${e.id}`)));
        card.append(botao('💰', 'Etapa terminou: cobrar', () => ir(`cobrar/${orc.id}/${e.id}`), 'btn-principal'));
      } else {
        card.append(h('p', { class: 'pequeno' }, `Cobrada em ${dataBR((e.cobradaEm || '').slice(0, 10))}: você ${brl(e.divisao.parteResponsavel)}${e.divisao.parteParceiro ? `, parceiro ${brl(e.divisao.parteParceiro)}` : ''}.`));
        card.append(botao('💰', 'Ver a cobrança', () => ir(`cobrar/${orc.id}/${e.id}`)));
      }
      corpo.push(card);
    });
    corpo.push(h('h3', {}, 'Outras opções'), reenviar);
    if (podeEditar(orc)) corpo.push(editar);
    if (orc.situacao === 'aprovado' && podeEditar(orc) && !orc.entrada?.recebimentoId) {
      corpo.push(botao('↩️', 'Voltar para "esperando o cliente"', () => mudar('enviado')));
    }
  }

  montarTela({ titulo: `Orçamento Nº ${orc.numero}`, ajuda: 'orc-ver', corpo, voltar: { acao: () => ir('orcs') } });
}
