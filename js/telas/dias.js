// dias.js — calendário para marcar os dias em que o parceiro trabalhou numa etapa. Sem digitação.
// Rota: #/dias/<orcId>/<etapaId>[/<AAAA-MM>]
import { h, botao, montarTela, confirmar, recado, ir } from '../ui.js';
import { salvarOrcamento, lerParceiro } from '../dados.js';
import { brl, hojeISO, nomeMes, dataBR } from '../formato.js';
import { carregarOrc } from './orcamento.js';

const SEMANA = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
const SEMANA_NOME = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

function iso(a, m, d) { return `${a}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`; }

export async function mostrar([orcId, etapaId, mesParam]) {
  const orc = await carregarOrc(orcId);
  if (!orc) return;
  const etapa = orc.etapas.find(e => e.id === etapaId);
  if (!etapa) { ir('orc-ver/' + orc.id); return; }
  const parceiro = await lerParceiro(etapa.parceiroId);
  const nome = parceiro?.nome || 'O parceiro';
  const hoje = hojeISO();
  const [ano, mes] = (mesParam || hoje.slice(0, 7)).split('-').map(Number);
  const travada = etapa.situacao !== 'aberta';
  const marcados = new Set(etapa.diasParceiro);
  // dias já marcados em outras etapas deste orçamento (para avisar se marcar duas vezes)
  const emOutras = new Set(orc.etapas.filter(e => e !== etapa).flatMap(e => e.diasParceiro));

  const resumo = h('div', { class: 'aviso bom' });
  const atualizarResumo = () => {
    const n = marcados.size;
    resumo.replaceChildren(...[h('p', {},
      `${n} ${n === 1 ? 'dia marcado' : 'dias marcados'}`,
      parceiro?.diaria ? ` × ${brl(parceiro.diaria)} = ` : '', parceiro?.diaria ? h('strong', {}, brl(n * parceiro.diaria)) : '')].filter(Boolean));
  };

  const gravar = async () => {
    etapa.diasParceiro = [...marcados].sort();
    if (orc.situacao === 'aprovado') orc.situacao = 'andamento';
    await salvarOrcamento(orc);
    atualizarResumo();
  };

  const alternar = async (dia) => {
    if (travada) return false;
    if (!marcados.has(dia) && emOutras.has(dia)) {
      const ok = await confirmar(`Esse dia (${dataBR(dia)}) já está marcado em outra etapa desta obra. Marcar aqui também?`, { sim: 'Sim, marcar' });
      if (!ok) return false;
    }
    if (marcados.has(dia)) marcados.delete(dia); else marcados.add(dia);
    await gravar();
    return true;
  };

  // botão grande "trabalhou hoje"
  const btnHoje = h('button', { type: 'button', class: 'btn btn-hoje' });
  const desenharHoje = () => {
    const sim = marcados.has(hoje);
    btnHoje.className = 'btn btn-hoje' + (sim ? ' marcado' : '');
    btnHoje.replaceChildren(...[h('span', { class: 'ico' }, sim ? '✅' : '👷'),
      h('span', {}, sim ? `${nome} trabalhou hoje (marcado). Tocar para desmarcar.` : `${nome} trabalhou hoje`)].filter(Boolean));
  };
  btnHoje.addEventListener('click', async () => { if (await alternar(hoje)) { desenharHoje(); desenharGrade(); recado(marcados.has(hoje) ? '✔ Hoje marcado' : 'Hoje desmarcado'); } });

  // calendário do mês
  const grade = h('div', { class: 'calendario', role: 'grid' });
  const desenharGrade = () => {
    const primeiro = new Date(ano, mes - 1, 1).getDay();
    const diasNoMes = new Date(ano, mes, 0).getDate();
    const celulas = SEMANA.map(s => h('div', { class: 'cal-semana', 'aria-hidden': 'true' }, s));
    for (let i = 0; i < primeiro; i++) celulas.push(h('div'));
    for (let d = 1; d <= diasNoMes; d++) {
      const dia = iso(ano, mes, d);
      const futuro = dia > hoje;
      const marcado = marcados.has(dia);
      const sem = SEMANA_NOME[new Date(ano, mes - 1, d).getDay()];
      celulas.push(h('button', {
        type: 'button',
        class: 'dia' + (marcado ? ' marcado' : '') + (emOutras.has(dia) && !marcado ? ' outra' : '') + (dia === hoje ? ' hoje' : ''),
        disabled: futuro || travada,
        'aria-pressed': String(marcado),
        'aria-label': `${sem}, ${d} de ${nomeMes(mes)}${marcado ? ', marcado' : ''}`,
        onClick: async () => { if (await alternar(dia)) { desenharGrade(); desenharHoje(); } }
      }, String(d)));
    }
    grade.replaceChildren(...[...celulas].filter(Boolean));
  };

  const mesAnt = mes === 1 ? iso(ano - 1, 12, 1).slice(0, 7) : iso(ano, mes - 1, 1).slice(0, 7);
  const mesProx = mes === 12 ? iso(ano + 1, 1, 1).slice(0, 7) : iso(ano, mes + 1, 1).slice(0, 7);
  const base = `dias/${orc.id}/${etapa.id}/`;

  atualizarResumo(); desenharHoje(); desenharGrade();
  montarTela({
    titulo: 'Dias do parceiro',
    ajuda: 'dias',
    corpo: [
      h('h2', {}, `${nome} — ${etapa.nome}`),
      travada
        ? h('div', { class: 'aviso' }, h('p', {}, 'Esta etapa já foi cobrada. Para mudar os dias, abra a cobrança e toque em "Destravar".'))
        : h('p', { class: 'instrucao' }, `Toque nos dias em que ${nome} trabalhou nesta etapa.`),
      travada ? null : btnHoje,
      resumo,
      h('div', { class: 'cal-mes' },
        botao('◀', 'Mês antes', () => ir(base + mesAnt), 'btn-pequeno'),
        h('strong', {}, `${nomeMes(mes)} ${ano}`),
        mesProx <= hoje.slice(0, 7) ? botao('▶', 'Mês depois', () => ir(base + mesProx), 'btn-pequeno') : h('span')),
      grade,
      h('p', { class: 'pequeno' }, h('i', { class: 'legenda' }), ' marcado nesta etapa · contorno = marcado em outra etapa')
    ],
    voltar: { acao: () => ir('orc-ver/' + orc.id) },
    proximo: travada ? null : { ico: '💰', texto: 'Ir para cobrar', classe: '', acao: () => ir(`cobrar/${orc.id}/${etapa.id}`) }
  });
}
