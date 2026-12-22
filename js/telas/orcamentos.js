// orcamentos.js — "Meus orçamentos" (#/orcs) e o detalhe de um orçamento (#/orc-ver/<id>).
// No detalhe: mudar situação, registrar entrada, e por etapa: dias do parceiro e cobrar.
import { h, botao, montarTela, confirmar, perguntarOpcoes, recado, ir, selo, campoTexto, segmento, secao, lista, itemLista, kpi, tijolos, abasObras } from '../ui.js';
import {
  listarOrcamentos, salvarOrcamento, apagarOrcamento, listarClientes, lerCliente, listarParceiros,
  SITUACOES_ORCAMENTO, FORMAS_PAGAMENTO, novoRecebimento, salvarRecebimento, lerRecebimento, lerPerfil, listarFotos
} from '../dados.js';
import { valorEtapa, totalOrcamento } from '../calculos.js';
import { brl, dataBR, diaDe, hojeISO } from '../formato.js';
import { carregarOrc, podeEditar, enviarPDF } from './orcamento.js';
import { abrirPix } from './pix.js';
import { cartaoAgenda, textoSeAprovar } from './agenda.js';
import { linhaLucro } from './lucro.js';
import { botoesContato } from './clientes.js';
import { depoisDeReceber } from './recibo.js';
import { cartaoFotos } from './fotos.js';
import { parteExtras } from './extra.js';
import { frasesExtras } from '../extra.js';
import { textoMateriais } from '../documentos.js';
import { abrirWhatsApp } from '../compartilhar.js';

function seloSituacao(s) {
  const x = SITUACOES_ORCAMENTO[s] || { ico: '', nome: s };
  return selo(`${x.ico} ${x.nome}`, 'sit-' + s);
}

const SITUACAO_ETAPA = { aberta: 'Aberta', cobrada: '✔ Cobrada' };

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
    abertos: [['Em obra', ['andamento', 'aprovado']], ['Esperando o cliente', ['enviado']], ['Rascunhos', ['rascunho']]],
    terminados: [['Concluídos', ['concluido']], ['Recusados', ['recusado']]]
  };
  const soma = (sits) => orcs.filter(o => sits.includes(o.situacao)).reduce((t, o) => t + totalOrcamento(o), 0);
  const conta = (sits) => orcs.filter(o => sits.includes(o.situacao)).length;
  const enviados = orcs.filter(o => o.situacao !== 'rascunho').length;
  const aprovados = conta(['aprovado', 'andamento', 'concluido']);
  const hoje = hojeISO();
  const corpo = [
    abasObras('orcs'),
    h('div', { class: 'kpis' },
      kpi('Em obra', brl(soma(['aprovado', 'andamento'])), { sub: `${conta(['aprovado', 'andamento'])} ${conta(['aprovado', 'andamento']) === 1 ? 'obra' : 'obras'}` }),
      kpi('Esperando resposta', brl(soma(['enviado'])), { sub: `${conta(['enviado'])} ${conta(['enviado']) === 1 ? 'orçamento' : 'orçamentos'}` })),
    botao('📝', 'Novo orçamento', () => ir('novo-orcamento'), 'btn-principal'),
    segmento([{ valor: 'abertos', texto: 'Em aberto' }, { valor: 'terminados', texto: 'Terminados' }], filtro, (v) => ir('orcs/' + v))
  ];
  for (const [titulo, sits] of GRUPOS[filtro] || GRUPOS.abertos) {
    const doGrupo = orcs.filter(o => sits.includes(o.situacao));
    if (!doGrupo.length) continue;
    corpo.push(secao(`${titulo} (${doGrupo.length})`));
    corpo.push(lista(doGrupo.map(o => {
      const cobradas = o.etapas.filter(e => e.situacao === 'cobrada').length;
      const emObra = ['andamento', 'aprovado'].includes(o.situacao);
      return itemLista({
        ico: SITUACOES_ORCAMENTO[o.situacao]?.ico,
        tom: { andamento: 'marca', aprovado: 'marca', concluido: 'bom', enviado: 'atencao' }[o.situacao],
        titulo: nomeCliente(o.clienteId),
        sub: `Nº ${o.numero}${emObra ? '' : ` · ${o.etapas.length} ${o.etapas.length === 1 ? 'etapa' : 'etapas'}`} · ${emObra && o.inicio ? `${o.inicio > hoje ? 'começa' : 'começou'} ${dataBR(o.inicio).slice(0, 5)}` : dataBR(diaDe(o.criadoEm))}`,
        extra: emObra ? tijolos(cobradas, o.etapas.length) : null,
        valor: brl(totalOrcamento(o)),
        acao: () => ir(o.situacao === 'rascunho' ? `orc/${o.id}/resumo` : 'orc-ver/' + o.id)
      });
    })));
  }
  if (!orcs.some(o => (GRUPOS[filtro] || GRUPOS.abertos).some(([, sits]) => sits.includes(o.situacao)))) {
    corpo.push(lista([], filtro === 'abertos' ? 'Nenhum orçamento em aberto. Toque em "Novo orçamento".' : 'Nenhum orçamento terminado ainda.'));
  }
  if (conta(['aprovado', 'andamento', 'concluido'])) {
    corpo.push(lista([itemLista({ ico: '📊', titulo: 'Quanto rende cada obra', sub: 'O que sobra para você por dia de trabalho', acao: () => ir('lucro') })]));
  }
  if (enviados) corpo.push(h('p', { class: 'pequeno', style: 'text-align:center;margin-top:18px' }, `De cada 10 orçamentos que você manda, ${Math.round(aprovados / enviados * 10)} viram obra (${aprovados} de ${enviados}).`));
  montarTela({ titulo: 'Orçamentos', ajuda: 'orcamentos', corpo });
}

// ---------- detalhe ----------

export async function mostrarDetalhe([id]) {
  const orc = await carregarOrc(id);
  if (!orc) return;
  const [cliente, parceiros, perfil] = await Promise.all([lerCliente(orc.clienteId), listarParceiros(), lerPerfil()]);
  const recarregar = () => mostrarDetalhe([orc.id]);
  const mudar = async (sit) => { orc.situacao = sit; await salvarOrcamento(orc); recarregar(); };
  const corpo = [];

  const emObra = ['aprovado', 'andamento', 'concluido'].includes(orc.situacao);
  corpo.push(h('div', { class: 'cartao obra' },
    h('div', { class: 'obra-topo' }, h('h2', {}, cliente?.nome || 'Sem cliente'), seloSituacao(orc.situacao)),
    cliente?.endereco ? h('p', { class: 'pequeno' }, cliente.endereco) : null,
    h('p', { class: 'obra-total' }, h('strong', {}, brl(totalOrcamento(orc))), h('span', { class: 'pequeno' }, ' de mão de obra')),
    emObra ? tijolos(orc.etapas.filter(e => e.situacao === 'cobrada').length, orc.etapas.length) : null,
    botoesContato(cliente, perfil, { ficha: true })));

  const editar = botao('✏️', 'Mudar o orçamento', async () => {
    if (orc.situacao === 'aprovado' && !await confirmar('O cliente já aprovou. Mudar mesmo assim? Lembre de mandar o PDF novo para ele.', { sim: 'Sim, mudar' })) return;
    ir(`orc/${orc.id}/etapas`);
  });
  const reenviar = botao('📤', 'Enviar o PDF pelo WhatsApp', async () => { await enviarPDF(orc); recarregar(); });
  const apagarBtn = botao('🗑️', 'Apagar este orçamento', async () => {
    const fotos = (await listarFotos(orc.id)).length;
    if (await confirmar(`Apagar o orçamento Nº ${orc.numero}${cliente ? ' de ' + cliente.nome : ''}${fotos ? ` e ${fotos === 1 ? 'a foto dele' : `as ${fotos} fotos dele`}` : ''}? Não dá para desfazer.`, { sim: 'Sim, apagar', icoSim: '🗑️', perigo: true })) {
      await apagarOrcamento(orc.id); recado('Orçamento apagado'); ir('orcs');
    }
  }, 'btn-perigo');

  if (orc.situacao === 'rascunho') {
    corpo.push(botao('✏️', 'Continuar o orçamento', () => ir(`orc/${orc.id}/${orc.clienteId ? 'etapas' : 'cliente'}`), 'btn-principal'), apagarBtn);
  } else if (orc.situacao === 'enviado') {
    const seAprovar = await textoSeAprovar(orc);
    corpo.push(h('h3', {}, 'O cliente respondeu?'),
      seAprovar ? h('p', { class: 'pequeno' }, seAprovar) : null,
      h('div', { class: 'grade-opcoes' },
        botao('👍', 'Aprovou', () => mudar('aprovado'), 'btn-principal'),
        botao('❌', 'Não quis', async () => { if (await confirmar('Marcar que o cliente não quis o orçamento?', { sim: 'Sim, marcar' })) mudar('recusado'); })),
      await cartaoFotos(orc),
      h('h3', {}, 'Outras opções'), reenviar, editar, apagarBtn);
  } else if (orc.situacao === 'recusado') {
    corpo.push(botao('↩️', 'O cliente mudou de ideia', () => mudar('enviado')), await cartaoFotos(orc), apagarBtn);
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
            depoisDeReceber(rec); recarregar();
          }, 'btn-principal'),
          botao('📱', 'Cobrar a entrada com Pix', () => abrirPix({ pessoa: perfil, valor: orc.entrada.valor, id: `ORC${orc.numero}ENTRADA`, telefone: cliente?.telefone }))));
      } else {
        const rec = await lerRecebimento(orc.entrada.recebimentoId);
        corpo.push(h('p', { class: 'pequeno' }, rec?.situacao === 'recebido'
          ? `✔ Entrada de ${brl(orc.entrada.valor)} recebida em ${dataBR(rec.data)}.`
          : `Entrada de ${brl(orc.entrada.valor)}: está em "Dinheiro recebido", a receber.`));
      }
    }

    if (orc.situacao !== 'concluido') corpo.push(await cartaoAgenda(orc, recarregar));
    corpo.push(await linhaLucro(orc));

    corpo.push(h('h2', {}, 'Etapas'));
    orc.etapas.forEach((e, n) => {
      const parc = parceiros.find(p => p.id === e.parceiroId);
      const card = h('div', { class: 'cartao' },
        h('div', { class: 'linha-valor' }, h('strong', {}, `${n + 1}. ${e.nome}`), h('strong', {}, brl(valorEtapa(e, orc.deslocamentoModo)))),
        h('p', {}, selo(SITUACAO_ETAPA[e.situacao] || e.situacao, 'et-' + e.situacao),
          parc ? h('span', { class: 'pequeno' }, ` 🤝 ${parc.nome}: ${e.diasParceiro.length} ${e.diasParceiro.length === 1 ? 'dia marcado' : 'dias marcados'}`) : null),
        ...frasesExtras(e, brl).map(t => h('p', { class: 'pequeno' }, t)));
      if (e.situacao === 'aberta') {
        card.append(botao('💰', 'Etapa terminou: cobrar', () => ir(`cobrar/${orc.id}/${e.id}`), n === orc.etapas.findIndex(x => x.situacao === 'aberta') ? 'btn-principal' : ''));
        if (e.parceiroId) card.append(botao('📅', `Dias que ${parc?.nome || 'o parceiro'} trabalhou`, () => ir(`dias/${orc.id}/${e.id}`)));
      } else {
        card.append(h('p', { class: 'pequeno' }, `Cobrada em ${dataBR(diaDe(e.cobradaEm))}: você ${brl(e.divisao.parteResponsavel)}${e.divisao.parteParceiro ? `, parceiro ${brl(e.divisao.parteParceiro)}` : ''}.`));
        card.append(botao('💰', 'Ver a cobrança', () => ir(`cobrar/${orc.id}/${e.id}`), 'btn-pequeno'));
      }
      corpo.push(card);
    });
    corpo.push(...parteExtras(orc), await cartaoFotos(orc), h('h3', {}, 'Outras opções'), reenviar);
    if (orc.materiais?.length) {
      corpo.push(botao('🧺', 'Mandar a lista de material', () => abrirWhatsApp(cliente?.telefone, textoMateriais({ cliente, itens: orc.materiais, aproximado: orc.materiais.some(m => m.calc) }))));
    }
    if (podeEditar(orc)) corpo.push(editar);
    if (orc.situacao === 'aprovado' && podeEditar(orc) && !orc.entrada?.recebimentoId) {
      corpo.push(botao('↩️', 'Voltar para "esperando o cliente"', () => mudar('enviado')));
    }
  }

  montarTela({ titulo: `Orçamento Nº ${orc.numero}`, ajuda: 'orc-ver', corpo, voltar: { acao: () => ir('orcs') } });
}
