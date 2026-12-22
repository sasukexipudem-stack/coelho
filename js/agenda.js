// agenda.js — em que dia cada obra acontece (funções puras, testadas em tests/agenda.test.js).
// A pessoa só diz quando a obra começa (orc.inicio). O app põe as etapas uma depois da outra, pulando
// domingo, feriado, sábado (se não trabalha) e os dias marcados como "não trabalhei".
// Etapa cobrada termina no dia da cobrança; etapa aberta que passou do previsto se estica até hoje e empurra as outras.
import { diasDaEquipe } from './calculos.js';
import { somarDias, diasAte } from './obrigacoes.js';
import { diaDe } from './formato.js';

export const SITUACOES_NA_AGENDA = ['aprovado', 'andamento', 'concluido'];

// ---------- dias de trabalho ----------

/** Domingo de Páscoa do ano (Meeus/Jones/Butcher). */
export function pascoa(ano) {
  const a = ano % 19, b = Math.floor(ano / 100), c = ano % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mes = Math.floor((h + l - 7 * m + 114) / 31), dia = (h + l - 7 * m + 114) % 31 + 1;
  return `${ano}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
}

const FIXOS = { '01-01': 'Ano Novo', '04-21': 'Tiradentes', '05-01': 'Dia do Trabalho', '09-07': 'Independência', '10-12': 'Nossa Senhora Aparecida',
  '11-02': 'Finados', '11-15': 'Proclamação da República', '11-20': 'Consciência Negra', '12-25': 'Natal' };

/** Nome do feriado nacional do dia, ou ''. */
export function feriado(dia) {
  return FIXOS[dia.slice(5)] || (dia === somarDias(pascoa(Number(dia.slice(0, 4))), -2) ? 'Sexta-feira Santa' : '');
}

export function diaDaSemana(dia) { const [a, m, d] = dia.split('-').map(Number); return new Date(Date.UTC(a, m - 1, d)).getUTCDay(); }

/**
 * Trabalha nesse dia? regras: { sabado, folgas: [{ dia, motivo }], extras: ['AAAA-MM-DD'] }.
 * extras = dia de descanso em que a pessoa decidiu trabalhar. Devolve { trabalha, motivo } (motivo só quando não trabalha).
 */
export function situacaoDoDia(dia, regras = {}) {
  const folga = (regras.folgas || []).find(f => f.dia === dia);
  if (folga) return { trabalha: false, motivo: folga.motivo || 'Não trabalhou', folga: true };
  if ((regras.extras || []).includes(dia)) return { trabalha: true, motivo: '' };
  const f = feriado(dia);
  if (f) return { trabalha: false, motivo: f };
  const s = diaDaSemana(dia);
  if (s === 0) return { trabalha: false, motivo: 'Domingo' };
  if (s === 6 && !regras.sabado) return { trabalha: false, motivo: 'Sábado' };
  return { trabalha: true, motivo: '' };
}

const LIMITE = 1500; // dias que o app olha para a frente antes de desistir

/** Os n primeiros dias de trabalho a partir de `inicio` (contando ele). */
export function diasDeTrabalho(inicio, n, regras) {
  const l = [];
  for (let d = inicio, i = 0; l.length < n && i < LIMITE; d = somarDias(d, 1), i++) if (situacaoDoDia(d, regras).trabalha) l.push(d);
  return l;
}

/** Dias de trabalho de `de` até `ate` (os dois contam). */
export function diasEntre(de, ate, regras) {
  const l = [];
  for (let d = de, i = 0; d <= ate && i < LIMITE; d = somarDias(d, 1), i++) if (situacaoDoDia(d, regras).trabalha) l.push(d);
  return l;
}

// ---------- uma obra ----------

/** Quantos dias a etapa ocupa: o maior entre os dias dela e os de quem trabalha (mínimo 1). */
export function duracaoEtapa(etapa) {
  const d = diasDaEquipe(etapa);
  return Math.max(1, Math.ceil(Math.max(etapa.diasEstimados || 0, d.diasEu, d.diasParceiro, d.diasAjudante)));
}

export function duracaoObra(orc) { return (orc.etapas || []).reduce((s, e) => s + duracaoEtapa(e), 0); }

/**
 * Datas de uma obra. Devolve { inicio, fim, passou, etapas: [{ id, nome, dias, meus, doParceiro, parceiroId, inicio, fim, cobrada, passou }] }.
 * meus = dias em que o dono do celular está nela. passou = dias de trabalho além do previsto (etapa aberta).
 * Sem orc.inicio devolve null.
 */
export function agendaObra(orc, { hoje, regras = {} }) {
  if (!orc.inicio) return null;
  let de = orc.inicio, achouAberta = false;
  const etapas = (orc.etapas || []).map(e => {
    const previstos = duracaoEtapa(e);
    const cobrada = e.situacao === 'cobrada';
    let dias, passou = 0;
    if (cobrada) {
      const fim = diaDe(e.cobradaEm);
      dias = fim >= de ? diasEntre(de, fim, regras) : [];
      if (fim >= de) de = somarDias(fim, 1);
    } else {
      dias = diasDeTrabalho(de, previstos, regras);
      if (!achouAberta && dias.length && dias.at(-1) < hoje) {
        const ate = diasEntre(de, hoje, regras);
        passou = ate.length - dias.length;
        dias = ate;
        de = somarDias(hoje, 1);
      } else if (dias.length) de = somarDias(dias.at(-1), 1);
      achouAberta = true;
    }
    // quem não fica a etapa toda: conta os primeiros dias
    const quem = diasDaEquipe(e);
    const parte = (n) => !n ? [] : Math.ceil(n) >= previstos ? dias : dias.slice(0, Math.ceil(n));
    return { id: e.id, nome: e.nome, dias, meus: parte(quem.diasEu), doParceiro: parte(quem.diasParceiro), parceiroId: quem.diasParceiro ? e.parceiroId : null,
      inicio: dias[0] || null, fim: dias.at(-1) || null, cobrada, passou };
  });
  const todos = etapas.flatMap(e => e.dias);
  return { inicio: todos[0] || orc.inicio, fim: todos.at(-1) || orc.inicio, passou: etapas.reduce((s, e) => s + e.passou, 0), etapas };
}

// ---------- todas juntas ----------

/**
 * Junta as obras e os compromissos.
 * porDia: Map(dia → { obras: [{ orc, etapa, eu }], compromissos }) · obras: [{ orc, ...agendaObra }] por data de início
 * semData: obras aprovadas sem dia para começar (as que já andam vêm primeiro) · ocupado: Set dos dias em que a pessoa já tem serviço
 * conflitos (de hoje em diante): [{ de, ate, quem: 'eu' | parceiroId, orcs: [orc], compromissos }]
 */
export function montarAgenda(orcs, { hoje, regras = {}, compromissos = [] }) {
  const naAgenda = orcs.filter(o => SITUACOES_NA_AGENDA.includes(o.situacao));
  const obras = naAgenda.filter(o => o.inicio).map(orc => ({ orc, ...agendaObra(orc, { hoje, regras }) })).sort((a, b) => a.inicio.localeCompare(b.inicio));
  const semData = naAgenda.filter(o => !o.inicio && o.situacao !== 'concluido').sort((a, b) => (b.situacao === 'andamento') - (a.situacao === 'andamento'));
  const porDia = new Map();
  const doDia = (d) => { if (!porDia.has(d)) porDia.set(d, { obras: [], compromissos: [] }); return porDia.get(d); };
  const pessoas = new Map(); // 'dia|quem' → Set de orc
  const ocupado = new Set();
  const marcar = (dia, quem, orc) => { const k = `${dia}|${quem}`; if (!pessoas.has(k)) pessoas.set(k, new Set()); pessoas.get(k).add(orc); };
  for (const { orc, etapas } of obras) for (const etapa of etapas) {
    const meus = new Set(etapa.meus);
    for (const d of etapa.dias) doDia(d).obras.push({ orc, etapa, eu: meus.has(d) });
    for (const d of etapa.meus) { marcar(d, 'eu', orc); ocupado.add(d); }
    if (etapa.parceiroId) for (const d of etapa.doParceiro) marcar(d, etapa.parceiroId, orc);
  }
  for (const c of [...compromissos].sort((a, b) => (a.hora || '').localeCompare(b.hora || ''))) {
    doDia(c.dia).compromissos.push(c);
    if (c.diaTodo) ocupado.add(c.dia);
  }
  const conflitos = [];
  for (const k of [...pessoas.keys()].sort()) {
    const [dia, quem] = k.split('|');
    const lista = [...pessoas.get(k)];
    const diaTodo = quem === 'eu' ? doDia(dia).compromissos.filter(c => c.diaTodo) : [];
    if (dia < hoje || lista.length + diaTodo.length < 2) continue;
    const ids = [...lista.map(o => o.id), ...diaTodo.map(c => c.id)].sort().join();
    const ultimo = conflitos.findLast(c => c.quem === quem && c.ids === ids);
    if (ultimo && diasAte(ultimo.ate, dia) <= 4) { ultimo.ate = dia; ultimo.dias++; } else conflitos.push({ de: dia, ate: dia, dias: 1, quem, ids, orcs: lista, compromissos: diaTodo });
  }
  return { obras, semData, porDia, ocupado, conflitos };
}

/** Primeiro dia, a partir de `desde`, em que há n dias de trabalho seguidos sem serviço. null se não achar. */
export function proximaVaga({ ocupado, regras = {}, desde, n = 1 }) {
  let inicio = null, livres = 0;
  for (let d = desde, i = 0; i < LIMITE; d = somarDias(d, 1), i++) {
    if (!situacaoDoDia(d, regras).trabalha) continue;
    if (ocupado.has(d)) { inicio = null; livres = 0; continue; }
    inicio ??= d;
    if (++livres >= n) return inicio;
  }
  return null;
}
