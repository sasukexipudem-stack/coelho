// agenda.js (tela) — qual obra em cada dia: #/agenda[/<AAAA-MM>].
// A pessoa só marca o dia em que a obra começa; o resto o app calcula (js/agenda.js).
// Também exporta as peças usadas no detalhe do orçamento e na tela inicial.
import { h, botao, montarTela, campoTexto, campoData, recado, ir, secao, lista, itemLista, kpi, navMes, abrirFolha, fecharJanela, confirmar, perguntarOpcoes, abasObras } from '../ui.js';
import { listarOrcamentos, salvarOrcamento, lerOrcamento, listarClientes, listarParceiros, lerAgenda, salvarAgenda } from '../dados.js';
import { montarAgenda, proximaVaga, situacaoDoDia, diaDaSemana, duracaoObra, duracaoEtapa, agendaObra } from '../agenda.js';
import { somarDias } from '../obrigacoes.js';
import { novoId } from '../db.js';
import { hojeISO, nomeMes } from '../formato.js';

const SEMANA = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
const DIA_CURTO = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const DIA_LONGO = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
// só para separar as obras (verde, amarelo e vermelho são de situação). As 4 (css/app.css, claro e escuro) se distinguem também no daltonismo, e cada obra leva uma letra
const CORES = ['var(--obra-1)', 'var(--obra-2)', 'var(--obra-3)', 'var(--obra-4)'];
const SEMANA_LIVRE = 5;

/** "sex 08/01" */
export function diaCurto(dia) { return `${DIA_CURTO[diaDaSemana(dia)]} ${dia.slice(8, 10)}/${dia.slice(5, 7)}`; }
const diaLongo = (dia) => `${DIA_LONGO[diaDaSemana(dia)]}, ${Number(dia.slice(8, 10))} de ${nomeMes(Number(dia.slice(5, 7))).toLowerCase()}`;
const dias = (n) => `${n} ${n === 1 ? 'dia' : 'dias'}`;
const faixa = (de, ate) => de === ate ? diaCurto(de) : `${diaCurto(de)} a ${diaCurto(ate)}`;

/** A obra já tem etapa cobrada ou dia do parceiro marcado? Então a pergunta é quando começou. */
const jaComecou = (orc) => orc.etapas.some(e => e.situacao === 'cobrada' || e.diasParceiro?.length);

/** Aviso de que a vaga pode estar errada: tem obra aprovada que ainda não está no calendário. '' se todas estão. */
function semContar(ag) {
  const n = ag.semData.length;
  return !n ? '' : n === 1 ? ` Atenção: a obra de ${ag.nome(ag.semData[0])} está sem dia marcado e não entrou nessa conta.` : ` Atenção: ${n} obras estão sem dia marcado e não entraram nessa conta.`;
}

/** Tudo da agenda já montado, mais `nome(orc)`, `vaga(n)` e `diasMeus(orcId)`. sem = id de um orçamento para deixar de fora. */
export async function carregarAgenda({ hoje = hojeISO(), sem = null } = {}) {
  const [todos, clientes, parceiros, regras] = await Promise.all([listarOrcamentos(), listarClientes(), listarParceiros(), lerAgenda()]);
  const orcs = todos.filter(o => o.id !== sem);
  const agenda = montarAgenda(orcs, { hoje, regras, compromissos: regras.compromissos });
  return {
    ...agenda, hoje, regras, orcs, parceiros,
    nome: (orc) => clientes.find(c => c.id === orc.clienteId)?.nome || `Orçamento Nº ${orc.numero}`,
    vaga: (n) => proximaVaga({ ocupado: agenda.ocupado, regras, desde: somarDias(hoje, 1), n }),
    diasMeus: (id) => new Set(agenda.obras.find(o => o.orc.id === id)?.etapas.flatMap(e => e.meus)).size
  };
}

/** Linhas do que tem num dia (obras e compromissos). */
export function linhasDoDia(ag, dia, aoCompromisso) {
  const d = ag.porDia.get(dia) || { obras: [], compromissos: [] };
  return [
    ...d.obras.map(({ orc, etapa, eu }) => {
      const parc = ag.parceiros.find(p => p.id === etapa.parceiroId);
      const previstos = duracaoEtapa(orc.etapas.find(e => e.id === etapa.id));
      const n = etapa.dias.indexOf(dia) + 1;
      return itemLista({
        ico: '🧱', tom: 'marca', titulo: ag.nome(orc),
        sub: `${etapa.nome} · ${n > previstos && !etapa.cobrada ? `passou ${dias(n - previstos)} do previsto` : `dia ${n} de ${Math.max(previstos, etapa.cobrada ? etapa.dias.length : 0)}`}${eu ? '' : ` · só ${parc?.nome || 'o parceiro'}`}`,
        acao: () => { fecharJanela(); ir('orc-ver/' + orc.id); }
      });
    }),
    ...d.compromissos.map(c => itemLista({ ico: '📍', titulo: c.texto, sub: c.diaTodo ? 'Dia todo' : c.hora || 'Sem hora marcada', acao: aoCompromisso ? () => aoCompromisso(c) : undefined }))
  ];
}

// ---------- marcar quando a obra começa ----------

/** Folha para escolher o dia em que a obra começa. aoGuardar() depois de salvar. */
export async function marcarInicio(orcId, aoGuardar) {
  const orc = await lerOrcamento(orcId);
  const ag = await carregarAgenda({ sem: orcId });
  const n = duracaoObra(orc);
  const comecou = jaComecou(orc);
  const vaga = comecou ? null : ag.vaga(n);
  let data = orc.inicio || (comecou ? orc.etapas.flatMap(e => e.diasParceiro || []).sort()[0] || ag.hoje : vaga || somarDias(ag.hoje, 1));
  const previsao = h('p', { class: 'instrucao', role: 'status' });
  const prever = () => {
    if (!data) { previsao.replaceChildren('Escolha um dia.'); return; }
    const nova = { ...orc, inicio: data };
    const a = agendaObra(nova, { hoje: ag.hoje, regras: ag.regras });
    const junto = montarAgenda([...ag.orcs, nova], { hoje: ag.hoje, regras: ag.regras, compromissos: ag.regras.compromissos });
    const bate = junto.conflitos.filter(c => c.orcs.some(o => o.id === orc.id));
    const total = bate.reduce((s, c) => s + c.dias, 0);
    const com = [...new Set(bate.flatMap(c => [...c.orcs.filter(o => o.id !== orc.id).map(ag.nome), ...c.compromissos.map(x => x.texto)]))];
    previsao.replaceChildren(`${orc.etapas.some(e => e.situacao === 'cobrada') ? 'Termina' : `São ${dias(n)} de trabalho: termina`} por volta de ${diaCurto(a.fim)}.`,
      ...(total ? [h('strong', { class: 'valor-neg' }, ` Bate com ${com.join(' e ')} em ${dias(total)}.`)] : []));
  };
  const campo = campoData({ rotulo: comecou ? 'Dia em que começou' : 'Dia em que começa', valor: data, aoMudar: (v) => { data = v; prever(); } });
  const guardar = async (valor, msg) => {
    const atual = await lerOrcamento(orc.id);
    atual.inicio = valor;
    await salvarOrcamento(atual);
    fecharJanela(); recado(msg, 2500); aoGuardar();
  };
  prever();
  abrirFolha(`Quando ${comecou ? 'começou' : 'começa'} a obra de ${ag.nome(orc)}?`, [
    campo,
    vaga ? botao('📅', `Usar a primeira vaga: ${diaCurto(vaga)}`, () => { data = vaga; campo.input.value = vaga; prever(); }) : null,
    vaga && ag.semData.length ? h('p', { class: 'pequeno' }, semContar(ag).trim()) : null,
    previsao,
    botao('✔', 'Guardar', () => { if (data) guardar(data, `✔ Marcado: ${diaCurto(data)}`); }, 'btn-principal'),
    orc.inicio ? botao('🗑️', 'Tirar da agenda', () => guardar(null, 'Obra tirada da agenda')) : null
  ].filter(Boolean));
}

/** Cartão da agenda no detalhe do orçamento aprovado. */
export async function cartaoAgenda(orc, recarregar) {
  if (!orc.inicio) {
    const ag = await carregarAgenda({ sem: orc.id });
    const vaga = ag.vaga(duracaoObra(orc));
    return h('div', { class: 'aviso' },
      h('p', {}, jaComecou(orc) ? 'Quando começou esta obra? Com o dia marcado, ela entra na agenda.'
        : `Quando começa esta obra?${vaga ? ` A primeira vaga para ${dias(duracaoObra(orc))} seguidos é ${diaCurto(vaga)}.${semContar(ag)}` : ''}`),
      botao('📅', 'Marcar o dia', () => marcarInicio(orc.id, recarregar)));
  }
  const ag = await carregarAgenda();
  const a = ag.obras.find(o => o.orc.id === orc.id);
  const bate = ag.conflitos.some(c => c.orcs.some(o => o.id === orc.id));
  return h('div', { class: 'cartao' },
    h('div', { class: 'linha-valor' }, h('span', {}, a.inicio > ag.hoje ? 'Começa' : 'Começou'), h('strong', {}, diaCurto(a.inicio))),
    h('div', { class: 'linha-valor' }, h('span', {}, 'Termina por volta de'), h('strong', {}, diaCurto(a.fim))),
    a.passou ? h('p', { class: 'valor-atencao' }, `A etapa aberta passou ${dias(a.passou)} do previsto.`) : null,
    bate ? h('p', { class: 'valor-neg' }, 'Tem dia batendo com outra obra. Veja na agenda.') : null,
    h('div', { class: 'linha-acoes' },
      botao('📅', 'Mudar o dia', () => marcarInicio(orc.id, recarregar), 'btn-pequeno'),
      botao('🗓️', 'Ver a agenda', () => ir('agenda'), 'btn-pequeno')));
}

/** Frase para o orçamento que espera resposta: quando dá para começar. '' se não achar vaga. */
export async function textoSeAprovar(orc) {
  const ag = await carregarAgenda({ sem: orc.id });
  const vaga = ag.vaga(duracaoObra(orc));
  return vaga ? `Se ele aprovar, dá para começar em ${diaCurto(vaga)}.${semContar(ag)}` : '';
}

// ---------- dias parados e compromissos ----------

/** Por que não trabalha no dia (recebe a resposta de situacaoDoDia). */
const porQueParado = (s) => s.folga ? `Dia parado: ${s.motivo.toLowerCase()}.` : `${s.motivo}: dia de descanso.`;

/** Marca que não trabalhou no dia (as obras andam um dia). Devolve true se marcou. */
export async function marcarFolga(dia) {
  const passou = dia <= hojeISO();
  const motivo = await perguntarOpcoes(passou ? 'Por que não trabalhou? As obras andam um dia para a frente.' : 'Por que não vai trabalhar? As obras andam um dia para a frente.', [
    { ico: '🌧️', texto: 'Chuva', valor: 'Chuva' }, { ico: '📦', texto: 'Faltou material', valor: 'Faltou material' },
    { ico: '🩺', texto: 'Doente ou médico', valor: 'Saúde' }, { ico: '🏠', texto: 'Outro motivo', valor: passou ? 'Não trabalhou' : 'Folga' }]);
  if (!motivo) return false;
  const a = await lerAgenda();
  await salvarAgenda({ folgas: [...a.folgas.filter(f => f.dia !== dia), { dia, motivo }], extras: a.extras.filter(d => d !== dia) });
  recado('✔ Marcado. As datas andaram.', 2500);
  return true;
}

function editarCompromisso(c, aoGuardar) {
  const novo = !c.id;
  const x = { hora: '', texto: '', diaTodo: false, ...c };
  const erro = h('p', { class: 'erro' });
  const gravar = async (lista, msg) => { await salvarAgenda({ compromissos: lista }); fecharJanela(); recado(msg, 2000); aoGuardar(); };
  abrirFolha(novo ? 'Anotar compromisso' : 'Compromisso', [
    campoTexto({ rotulo: 'O que é?', placeholder: 'Ex.: medir a obra do seu João', valor: x.texto, aoMudar: (v) => { x.texto = v; } }),
    campoData({ rotulo: 'Dia', valor: x.dia, aoMudar: (v) => { x.dia = v; } }),
    campoTexto({ rotulo: 'Hora (opcional)', tipo: 'time', valor: x.hora, aoMudar: (v) => { x.hora = v; } }),
    h('label', { class: 'campo-check' },
      h('input', { type: 'checkbox', checked: x.diaTodo, onChange: (ev) => { x.diaTodo = ev.target.checked; } }),
      h('span', {}, 'Ocupa o dia todo', h('small', {}, 'O app não conta esse dia como vaga.'))),
    erro,
    botao('✔', 'Guardar', async () => {
      x.texto = x.texto.trim();
      if (!x.texto || !x.dia) { erro.textContent = x.dia ? 'Escreva o que é.' : 'Escolha o dia.'; return; }
      const l = (await lerAgenda()).compromissos.filter(y => y.id !== x.id);
      gravar([...l, { ...x, id: x.id || novoId() }], '✔ Anotado');
    }, 'btn-principal'),
    novo ? null : botao('🗑️', 'Apagar', async () => {
      if (await confirmar(`Apagar "${x.texto}"?`, { sim: 'Sim, apagar', icoSim: '🗑️', perigo: true })) gravar((await lerAgenda()).compromissos.filter(y => y.id !== x.id), 'Apagado');
    }, 'btn-perigo')
  ].filter(Boolean));
}

// ---------- avisos ----------

/** O que precisa de atenção na agenda (datas batendo, etapa que passou do previsto, obra sem dia). Usado também na tela inicial. */
export function avisosDaAgenda(ag, recarregar) {
  return [
    ...ag.conflitos.map(c => {
      const quem = c.quem === 'eu' ? '' : ` (${ag.parceiros.find(p => p.id === c.quem)?.nome || 'parceiro'})`;
      return itemLista({
        ico: '⚠️', tom: 'ruim', titulo: `Datas batendo${quem}: ${faixa(c.de, c.ate)}`, sub: [...c.orcs.map(ag.nome), ...c.compromissos.map(x => x.texto)].join(' e '),
        acao: () => abrirFolha('O que muda de dia?', [lista([
          ...c.orcs.map(o => itemLista({ ico: '🧱', titulo: ag.nome(o), sub: `${o.inicio > ag.hoje ? 'Começa' : 'Começou'} ${diaCurto(o.inicio)}`, acao: () => marcarInicio(o.id, recarregar) })),
          ...c.compromissos.map(x => itemLista({ ico: '📍', titulo: x.texto, sub: diaCurto(x.dia), acao: () => editarCompromisso(x, recarregar) }))
        ])])
      });
    }),
    ...ag.obras.filter(o => o.passou).map(o => {
      const e = o.etapas.find(x => x.passou);
      return itemLista({ ico: '⏰', tom: 'atencao', titulo: `${e.nome} passou ${dias(e.passou)} do previsto`, sub: `${ag.nome(o.orc)}. Já acabou? Toque para cobrar.`, acao: () => ir(`cobrar/${o.orc.id}/${e.id}`) });
    }),
    ...ag.semData.map(o => itemLista({
      ico: '📅', tom: 'atencao', titulo: `${ag.nome(o)}: falta marcar o dia`, sub: jaComecou(o) ? 'Obra andando: marque quando começou' : `Obra aprovada, ${dias(duracaoObra(o))} de trabalho`, acao: () => marcarInicio(o.id, recarregar)
    }))
  ];
}

// ---------- a tela ----------

export async function mostrar([mesParam]) {
  const hoje = hojeISO();
  const mes = /^\d{4}-\d{2}$/.test(mesParam || '') ? mesParam : hoje.slice(0, 7);
  const ag = await carregarAgenda({ hoje });
  const recarregar = () => mostrar([mes]);
  const { regras } = ag;
  const cor = new Map(ag.obras.map((o, i) => [o.orc.id, { cor: CORES[i % CORES.length], letra: String.fromCharCode(65 + i % 26) }]));
  const conflito = (dia) => ag.conflitos.some(c => c.de <= dia && dia <= c.ate && situacaoDoDia(dia, regras).trabalha);

  const mudarRegra = async (valores) => { await salvarAgenda(valores); fecharJanela(); recarregar(); };
  const abrirDia = (dia) => {
    const s = situacaoDoDia(dia, regras);
    const linhas = linhasDoDia(ag, dia, (c) => editarCompromisso(c, recarregar));
    const extra = regras.extras.includes(dia);
    abrirFolha(diaLongo(dia), [
      s.trabalha ? null : h('p', { class: 'instrucao' }, porQueParado(s)),
      linhas.length || s.trabalha ? lista(linhas, 'Nada marcado neste dia.') : null,
      s.folga ? botao('↩️', dia <= hoje ? 'Trabalhei, sim' : 'Vou trabalhar, sim', () => mudarRegra({ folgas: regras.folgas.filter(f => f.dia !== dia) }))
        : !s.trabalha ? botao('👷', dia < hoje ? 'Trabalhei nesse dia' : 'Vou trabalhar nesse dia', () => mudarRegra({ extras: [...regras.extras, dia] }))
          : extra ? botao('↩️', 'Voltar a ser descanso', () => mudarRegra({ extras: regras.extras.filter(d => d !== dia) }))
            : botao('🚫', dia <= hoje ? 'Não trabalhei nesse dia' : 'Não vou trabalhar nesse dia', async () => { if (await marcarFolga(dia)) recarregar(); }),
      botao('📍', 'Anotar compromisso', () => editarCompromisso({ dia }, recarregar))
    ].filter(Boolean));
  };

  // calendário
  const [ano, m] = mes.split('-').map(Number);
  const noMes = Array.from({ length: new Date(ano, m, 0).getDate() }, (_, i) => `${mes}-${String(i + 1).padStart(2, '0')}`);
  const grade = h('div', { class: 'calendario cal-agenda' },
    ...SEMANA.map(s => h('div', { class: 'cal-semana', 'aria-hidden': 'true' }, s)),
    ...Array.from({ length: diaDaSemana(noMes[0]) }, () => h('div')),
    ...noMes.map(dia => {
      const s = situacaoDoDia(dia, regras);
      const d = ag.porDia.get(dia) || { obras: [], compromissos: [] };
      const bate = conflito(dia);
      const dito = [...d.obras.map(o => `obra de ${ag.nome(o.orc)}`), ...d.compromissos.map(c => c.texto), bate ? 'datas batendo' : '', s.trabalha ? '' : s.motivo].filter(Boolean).join(', ');
      return h('button', {
        type: 'button', 'aria-label': `${diaLongo(dia)}${dito ? ': ' + dito : ''}`, onClick: () => abrirDia(dia),
        class: ['dia', !s.trabalha && (s.folga ? 'folga' : 'descanso'), dia < hoje && 'passado', bate && 'bate', dia === hoje && 'hoje'].filter(Boolean).join(' ')
      }, h('span', {}, String(Number(dia.slice(8, 10)))),
      h('span', { class: 'marcas' },
        ...d.obras.slice(0, 2).map(o => h('i', { class: 'marca-obra' + (o.eu ? '' : ' so-parceiro'), style: `--cor:${cor.get(o.orc.id).cor};font-style:normal` }, d.obras.length > 2 && o === d.obras[1] ? '+' : cor.get(o.orc.id).letra)),
        d.compromissos.length ? h('i', { class: 'marca-nota' }) : null));
    }));

  const avisos = avisosDaAgenda(ag, recarregar);

  const uteis = noMes.filter(d => situacaoDoDia(d, regras).trabalha);
  const vaga = ag.vaga(SEMANA_LIVRE);
  const linhasHoje = linhasDoDia(ag, hoje, (c) => editarCompromisso(c, recarregar));
  const sHoje = situacaoDoDia(hoje, regras);
  const doMes = ag.obras.filter(o => o.etapas.some(e => e.dias.some(d => d.startsWith(mes))));
  const proximos = regras.compromissos.filter(c => c.dia >= hoje).sort((a, b) => (a.dia + (a.hora || '')).localeCompare(b.dia + (b.hora || '')));
  const linhaObra = (o) => {
    const el = itemLista({ ico: cor.get(o.orc.id).letra, titulo: ag.nome(o.orc), sub: faixa(o.inicio, o.fim), acao: () => ir('orc-ver/' + o.orc.id) });
    const ico = el.querySelector('.ico');
    ico.classList.add('cor-obra'); ico.style.setProperty('--cor', cor.get(o.orc.id).cor);
    return el;
  };

  montarTela({
    titulo: 'Agenda',
    ajuda: 'agenda',
    corpo: [
      abasObras('agenda'),
      secao(`Hoje, ${diaCurto(hoje)}`),
      lista(linhasHoje, sHoje.trabalha ? 'Nenhuma obra marcada para hoje.' : porQueParado(sHoje)),
      sHoje.folga ? botao('↩️', 'Trabalhei hoje, sim', () => mudarRegra({ folgas: regras.folgas.filter(f => f.dia !== hoje) }), 'btn-pequeno') : null,
      sHoje.trabalha && linhasHoje.length ? botao('🌧️', 'Hoje não deu para trabalhar', async () => { if (await marcarFolga(hoje)) recarregar(); }, 'btn-pequeno') : null,
      avisos.length ? secao(`Precisa de atenção (${avisos.length})`) : null,
      avisos.length ? lista(avisos) : null,
      h('div', { class: 'kpis' },
        kpi('Semana livre a partir de', vaga ? diaCurto(vaga) : 'sem vaga', { sub: ag.semData.length ? `sem contar ${ag.semData.length === 1 ? 'a obra' : `${ag.semData.length} obras`} sem dia` : `${SEMANA_LIVRE} dias seguidos` }),
        kpi(`Ocupado em ${nomeMes(m).toLowerCase()}`, `${uteis.filter(d => ag.ocupado.has(d)).length} de ${uteis.length}`, { sub: 'dias de trabalho' })),
      navMes(mes, (x) => ir('agenda/' + x)),
      grade,
      h('p', { class: 'pequeno legenda-agenda' },
        ag.conflitos.length ? h('span', {}, h('i', { class: 'quadrinho' }), 'datas batendo') : null,
        h('span', {}, h('i', { class: 'quadrinho folga' }), 'dia parado'),
        proximos.length ? h('span', {}, h('i', { class: 'marca-nota' }), 'compromisso') : null,
        h('span', {}, 'Toque num dia para mudar.')),
      doMes.length ? secao('Obras do mês') : null,
      doMes.length ? lista(doMes.map(linhaObra)) : null,
      secao('Compromissos', { texto: 'Anotar', acao: () => editarCompromisso({ dia: hoje }, recarregar) }),
      lista(proximos.slice(0, 8).map(c => itemLista({ ico: '📍', titulo: c.texto, sub: `${diaCurto(c.dia)} · ${c.diaTodo ? 'dia todo' : c.hora || 'sem hora'}`, acao: () => editarCompromisso(c, recarregar) })),
        'Anote aqui visita para medir, entrega de material, médico…'),
      h('label', { class: 'campo-check' },
        h('input', { type: 'checkbox', checked: regras.sabado, onChange: async (ev) => { await salvarAgenda({ sabado: ev.target.checked }); recarregar(); } }),
        h('span', {}, 'Trabalho no sábado', h('small', {}, 'Domingo e feriado nacional são descanso. Dá para mudar tocando no dia.')))
    ]
  });
}
