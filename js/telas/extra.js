// extra.js (tela) — serviço a mais que o cliente pediu: #/extra/<orcId>/novo e #/extra/<orcId>/<id>.
// Anotar, mandar para ele aprovar pelo WhatsApp e, com o sim, pôr na obra. As contas ficam em js/extra.js.
// Também exporta a lista que aparece no detalhe da obra.
import { h, botao, montarTela, campoTexto, campoDinheiro, campoContador, confirmar, perguntarOpcoes, recado, ir, selo, secao, lista, itemLista, depoisDaTela } from '../ui.js';
import { lerCliente, lerConfig, listarParceiros, salvarOrcamento, novaEtapa, regras } from '../dados.js';
import { novoId } from '../db.js';
import { SITUACOES_EXTRA, extrasDaObra, aprovarExtra, desfazerExtra, podeTerExtra } from '../extra.js';
import { custoDeslocamento, custoPorDia, totalOrcamento } from '../calculos.js';
import { textoExtra } from '../documentos.js';
import { abrirWhatsApp } from '../compartilhar.js';
import { brl, dataBR, diaDe } from '../formato.js';
import { carregarOrc } from './orcamento.js';

const dias = (n) => `${n} ${n === 1 ? 'dia' : 'dias'}`;
const agora = () => new Date().toISOString();

/** "O cliente aprovou": pergunta onde o serviço entra e quem faz, e põe na obra. */
async function aprovou(orc, x) {
  const abertas = orc.etapas.filter(e => e.situacao === 'aberta');
  let onde = 'nova';
  if (abertas.length) {
    onde = await perguntarOpcoes('Onde entra este serviço?', [
      ...abertas.map(e => ({ ico: '🧱', texto: `Junto com a etapa ${e.nome}`, valor: e.id })),
      { ico: '➕', texto: 'Numa etapa nova, cobrada separado', valor: 'nova' }
    ], [h('p', { class: 'pequeno' }, 'Junto: o cliente paga quando essa etapa acabar. Etapa nova: você cobra só este serviço, quando terminar.')]);
    if (!onde) return;
  }
  let nova = null;
  if (onde === 'nova') {
    const parceiros = await listarParceiros();
    const quem = !parceiros.length ? 'eu' : await perguntarOpcoes('Quem vai fazer?', [
      { ico: '🙋', texto: 'Só eu', valor: 'eu' }, ...parceiros.map(p => ({ ico: '👥', texto: `Eu e ${p.nome || 'o parceiro'}`, valor: p.id }))
    ], parceiros.length ? [h('p', { class: 'pequeno' }, 'Com o parceiro, os dias dele saem deste valor, como nas outras etapas.')] : []);
    if (!quem) return;
    nova = { ...novaEtapa(x.descricao.slice(0, 50)), equipe: quem === 'eu' ? 'eu' : 'juntos', parceiroId: quem === 'eu' ? null : quem };
  }
  const etapa = aprovarExtra(orc, x.id, { etapaId: onde, nova, idItem: novoId(), agora: agora() });
  await salvarOrcamento(orc);
  depoisDaTela(() => recado(nova ? '✔ Entrou na obra como etapa nova' : `✔ Entrou na etapa ${etapa.nome}`, 3000));
  ir('orc-ver/' + orc.id);
}

const linha = (rot, valor, classe = '') => h('div', { class: 'linha-valor' }, h('span', {}, rot), h('strong', { class: classe }, valor));

export async function mostrar([orcId, extraId = 'novo', mudar]) {
  const orc = await carregarOrc(orcId);
  if (!orc) return;
  if (!podeTerExtra(orc)) { ir('orc-ver/' + orc.id); return; }
  const novo = extraId === 'novo';
  const x = novo ? { id: novoId(), descricao: '', valor: 0, dias: 1, situacao: 'anotado', criadoEm: agora() } : (orc.extras || []).find(e => e.id === extraId);
  if (!x) { ir('orc-ver/' + orc.id); return; }
  const [cliente, config] = await Promise.all([lerCliente(orc.clienteId), lerConfig()]);
  const primeiroNome = (cliente?.nome || 'o cliente').split(' ')[0];
  const voltar = { acao: () => ir('orc-ver/' + orc.id) };
  const recarregar = () => mostrar([orc.id, x.id]);
  const guardar = async () => {
    orc.extras = [...(orc.extras || []).filter(e => e.id !== x.id), x];
    await salvarOrcamento(orc);
  };
  const mandar = async () => {
    abrirWhatsApp(cliente?.telefone, textoExtra({ cliente, orc, extra: x }));
    Object.assign(x, { situacao: 'enviado', enviadoEm: agora() });
    await guardar();
    if (novo || mudar) location.replace(`#/extra/${orc.id}/${x.id}`); else recarregar();
  };
  const apagar = botao('🗑️', 'Apagar este pedido', async () => {
    if (!await confirmar(`Apagar o pedido "${x.descricao}"?`, { sim: 'Sim, apagar', icoSim: '🗑️', perigo: true })) return;
    orc.extras = orc.extras.filter(e => e.id !== x.id);
    await salvarOrcamento(orc);
    depoisDaTela(() => recado('Pedido apagado'));
    voltar.acao();
  }, 'btn-perigo');

  // ---------- anotar ou mudar ----------
  if (novo || x.situacao === 'anotado' || (mudar && x.situacao !== 'aprovado')) {   // aprovado já está na obra: voltar a esta tela não pode somar de novo
    const minimoDia = (config.diaria || 0) + custoPorDia(config.custos, regras(), config.diasPorMes) + custoDeslocamento(config.transporte, orc.km || 0, 1);
    const erroEl = h('p', { class: 'erro', role: 'alert' });
    const conta = h('div');
    const desenhar = () => {
      const minimo = minimoDia * x.dias;
      conta.replaceChildren(...[
        config.diaria && x.dias ? h('p', { class: x.valor && x.valor < minimo ? 'erro' : 'pequeno' },
          `${x.valor && x.valor < minimo ? '⚠️ Está abaixo do seu mínimo. ' : ''}Para ${dias(x.dias)}, o seu mínimo é ${brl(minimo)}: diária, gastos do dia e transporte.`) : null,
        x.valor ? h('div', { class: 'cartao' },
          linha('Total da obra hoje', brl(totalOrcamento(orc))), linha('Serviço a mais', '+ ' + brl(x.valor)), linha('A obra passa para', brl(totalOrcamento(orc) + x.valor), 'destaque')) : null
      ].filter(Boolean));
    };
    const pronto = () => {
      x.descricao = x.descricao.trim();
      erroEl.textContent = x.descricao.length < 3 ? 'Escreva o que o cliente pediu.' : !x.valor ? 'Coloque o valor deste serviço.' : '';
      if (erroEl.textContent) erroEl.scrollIntoView({ block: 'center', behavior: 'smooth' });
      return !erroEl.textContent;
    };
    desenhar();
    const oQue = campoTexto({ rotulo: `O que ${primeiroNome} pediu a mais?`, valor: x.descricao, placeholder: 'Ex.: Rebocar o muro da frente', aoMudar: (v) => { x.descricao = v; } });
    montarTela({
      titulo: 'Serviço a mais',
      ajuda: 'extra',
      corpo: [
        h('p', { class: 'instrucao' }, `Combine por escrito antes de fazer. ${primeiroNome} vê o valor novo da obra e responde.`),
        oQue,
        campoDinheiro({ rotulo: 'Quanto vai cobrar?', valor: x.valor, aoMudar: (v) => { x.valor = v; desenhar(); } }),
        campoContador({ rotulo: 'Quantos dias a mais?', dica: '0 se cabe nos dias que já tinha.', valor: x.dias, min: 0, max: 90, aoMudar: (v) => { x.dias = v; desenhar(); } }),
        conta,
        erroEl,
        botao('👍', 'Já aprovou, falamos na obra', async () => { if (pronto()) { await guardar(); await aprovou(orc, x); } }),
        botao('💾', 'Só anotar e mandar depois', async () => { if (pronto()) { x.situacao = 'anotado'; await guardar(); voltar.acao(); } }),
        novo ? null : apagar
      ],
      voltar,
      proximo: { ico: '📤', texto: `Mandar para ${primeiroNome} aprovar`, acao: async () => { if (pronto()) await mandar(); } }
    });
    if (novo) oQue.input.focus();
    return;
  }

  // ---------- já mandado, aprovado ou recusado ----------
  const v = extrasDaObra(orc).find(e => e.id === x.id);
  if (!v) { ir('orc-ver/' + orc.id); return; }
  const s = SITUACOES_EXTRA[v.situacao];
  const cartao = h('div', { class: 'cartao' },
    h('p', { style: 'margin-top:0' }, selo(`${s.ico} ${s.nome}`, { enviado: 'sit-enviado', aprovado: 'sit-aprovado', recusado: 'sit-recusado' }[v.situacao])),
    h('h2', { style: 'margin:8px 0' }, v.descricao),
    linha('Valor', brl(v.valor), 'destaque'),
    linha('Dias a mais', v.dias ? dias(v.dias) : 'nenhum'),
    v.enviadoEm ? linha('Mandado em', dataBR(diaDe(v.enviadoEm))) : null,
    v.situacao === 'aprovado' ? linha('Entrou na etapa', v.etapaNome) : null);

  const partes = {
    enviado: () => [
      h('h3', {}, `${primeiroNome} respondeu?`),
      h('div', { class: 'grade-opcoes' },
        botao('👍', 'Aprovou', () => aprovou(orc, x), 'btn-principal'),
        botao('❌', 'Não quis', async () => { Object.assign(x, { situacao: 'recusado', respondidoEm: agora() }); await guardar(); recarregar(); })),
      h('p', { class: 'pequeno' }, 'Guarde a conversa do WhatsApp: ela mostra que o cliente aprovou.'),
      h('h3', {}, 'Outras opções'),
      botao('📤', 'Mandar de novo', mandar),
      botao('✏️', 'Mudar o valor ou os dias', () => ir(`extra/${orc.id}/${x.id}/mudar`)),
      apagar
    ],
    aprovado: () => v.cobrada
      ? [h('p', {}, '🔒 A etapa já foi cobrada, com este serviço junto.'), botao('💰', 'Ver a cobrança', () => ir(`cobrar/${orc.id}/${v.etapaId}`))]
      : [h('p', { class: 'pequeno' }, 'Ele é cobrado quando você tocar em "Etapa terminou: cobrar". Vai escrito na cobrança como serviço extra.'),
        botao('↩️', 'Tirar da obra', async () => {
          if (!await confirmar('Tirar este serviço da obra? O pedido volta para "esperando a resposta".', { sim: 'Sim, tirar', icoSim: '↩️' })) return;
          if (!desfazerExtra(orc, x.id)) return;
          await salvarOrcamento(orc);
          recado('Serviço tirado da obra');
          recarregar();
        })],
    recusado: () => [botao('↩️', 'O cliente mudou de ideia', async () => { x.situacao = 'enviado'; await guardar(); recarregar(); }), apagar]
  };
  montarTela({ titulo: 'Serviço a mais', ajuda: 'extra', corpo: [cartao, ...partes[v.situacao]()], voltar });
}

/** Parte "Serviço a mais" no detalhe da obra: os pedidos e o botão para anotar outro. */
export function parteExtras(orc) {
  const extras = extrasDaObra(orc);
  const SUB = { aprovado: (x) => x.etapaNome === x.descricao.slice(0, 50) ? 'Aprovado: etapa separada' : `Aprovado: entrou em ${x.etapaNome}` };
  return [
    extras.length ? secao('Serviço a mais') : null,
    extras.length ? lista(extras.map(x => itemLista({
      ico: SITUACOES_EXTRA[x.situacao].ico, tom: { enviado: 'atencao', anotado: 'atencao', aprovado: 'bom' }[x.situacao] || '', titulo: x.descricao,
      sub: SUB[x.situacao]?.(x) || SITUACOES_EXTRA[x.situacao].nome, valor: brl(x.valor), acao: () => ir(`extra/${orc.id}/${x.id}`)
    }))) : null,
    botao('➕', extras.length ? 'Pediu mais alguma coisa' : 'O cliente pediu algo a mais', () => ir(`extra/${orc.id}/novo`))
  ].filter(Boolean);
}
