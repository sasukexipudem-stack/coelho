// obrigacoes.js — prazos do MEI (funções puras, sem tela e sem banco). Testadas em tests/obrigacoes.test.js.
// Datas 'AAAA-MM-DD', meses 'AAAA-MM', dinheiro em centavos.
//
// Todo mês (mês D): pagar o DAS do mês anterior (competência D−1) até o dia 20 de D,
//                   e preencher o Relatório Mensal de D−1 até o dia 20 de D.
// Todo ano (ano A): DASN-SIMEI do ano A−1 até 31/05 de A.
// Só aparecem obrigações com prazo a partir do mês em que o app começou a ser usado (`desde`)
// e com competência a partir da abertura do MEI.

import { dasMensal } from './calculos.js';

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const nomeDoMes = (mes) => MESES[Number(mes.slice(5, 7)) - 1];

function diaUTC(iso) { const [a, m, d] = iso.split('-').map(Number); return Date.UTC(a, m - 1, d) / 86400000; }

/** Dias de `de` até `ate` (negativo = já passou). */
export function diasAte(de, ate) { return diaUTC(ate) - diaUTC(de); }

/** 'AAAA-MM' somando meses. */
export function somarMeses(mes, n) {
  const [a, m] = mes.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1 + n, 1)).toISOString().slice(0, 7);
}

/** Data a n dias de iso. */
export function somarDias(iso, n) {
  const [a, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, d + n)).toISOString().slice(0, 10);
}

/** Situação de uma obrigação no dia `hoje`. */
export function situacaoPrazo(prazo, hoje, feito, { urgenteDias = 5 } = {}) {
  if (feito) return 'feito';
  const faltam = diasAte(hoje, prazo);
  if (faltam < 0) return 'atrasado';
  if (faltam <= urgenteDias) return 'urgente';
  if (prazo.slice(0, 7) > hoje.slice(0, 7)) return 'futuro';
  return 'aberto';
}

/**
 * Lista das obrigações, da mais antiga para a mais nova.
 * { hoje, abertura ('AAAA-MM-DD' do MEI), desde ('AAAA-MM'), feitos (Set de ids), regrasDe(ano), recebidos(ano) → centavos }
 * Inclui o próximo DAS/relatório (situação 'futuro') para mostrar "o próximo vence em…".
 */
export function listarObrigacoes({ hoje, abertura, desde, feitos = new Set(), regrasDe, recebidosNoAno = () => 0 }) {
  if (!abertura) return [];
  const mesHoje = hoje.slice(0, 7);
  const mesAbertura = abertura.slice(0, 7);
  const inicio = desde && desde > somarMeses(mesHoje, -24) ? desde : somarMeses(mesHoje, -24);
  const lista = [];

  // mensais: vencem no dia 20 do mês D, referem-se ao mês D−1
  for (let d = inicio; d <= somarMeses(mesHoje, 1); d = somarMeses(d, 1)) {
    const comp = somarMeses(d, -1);
    if (comp < mesAbertura) continue;
    const regras = regrasDe(Number(comp.slice(0, 4)));
    const prazo = `${d}-${String(regras.das.vencimentoDia).padStart(2, '0')}`;
    const futuro = d > mesHoje;
    for (const tipo of ['das', 'relatorio']) {
      const id = `${tipo}-${comp}`;
      const s = situacaoPrazo(prazo, hoje, feitos.has(id));
      if (futuro && s !== 'futuro' && s !== 'urgente') continue;
      lista.push({
        id, tipo, ref: comp, prazo, situacao: s,
        titulo: tipo === 'das' ? `Pagar o DAS de ${nomeDoMes(comp)}` : `Relatório de ${nomeDoMes(comp)}`,
        valor: tipo === 'das' ? dasMensal(regras) : null
      });
    }
  }

  // anual: DASN-SIMEI do ano anterior até 31/05 (e a do ano atual como 'futuro', com o total até agora)
  const ano = Number(hoje.slice(0, 4));
  for (const a of [ano - 2, ano - 1, ano]) {
    if (String(a) < abertura.slice(0, 4)) continue;
    const [dia, mes] = regrasDe(a + 1).dasnPrazo.split('/');
    const prazo = `${a + 1}-${mes}-${dia}`;
    if (prazo < `${inicio}-01`) continue;
    const id = `dasn-${a}`;
    const s = situacaoPrazo(prazo, hoje, feitos.has(id), { urgenteDias: 15 });
    if (a !== ano - 1 && s === 'feito') continue;
    lista.push({ id, tipo: 'dasn', ref: String(a), prazo, situacao: s, titulo: `Declaração anual (DASN) de ${a}`, valor: recebidosNoAno(a) });
  }
  return lista.sort((x, y) => x.prazo.localeCompare(y.prazo) || x.tipo.localeCompare(y.tipo));
}

/** Pendentes que pedem atenção agora (atrasado ou urgente), na ordem de prazo. */
export function obrigacoesUrgentes(lista) {
  return lista.filter(o => o.situacao === 'atrasado' || o.situacao === 'urgente');
}

/**
 * Recebimentos que ainda pedem nota fiscal: já recebidos, sem nota e sem "não vou emitir".
 * A dispensa só vale no ano em que a nota para pessoa física não é obrigatória.
 */
export function notasPendentes(recebimentos, regrasDe) {
  return recebimentos.filter(r => r.situacao === 'recebido' && precisaNota(r, regrasDe))
    .sort((a, b) => (a.data || '').localeCompare(b.data || ''));
}

/**
 * Este dinheiro precisa de nota? Cliente pessoa física: só se ele pediu (`pedeNota`).
 * Em ano em que a nota para pessoa física é obrigatória (config `notaObrigatoriaPF`), sempre.
 */
export function precisaNota(r, regrasDe) {
  if (r.notaEmitida) return false;
  if (regrasDe(Number((r.data || hojeAno()).slice(0, 4))).notaObrigatoriaPF) return true;
  return !!r.pedeNota && !r.notaDispensada;
}
const hojeAno = () => String(new Date().getFullYear());

/** Agenda para o lembrete do celular: o que vence nos próximos `dias` (ou já venceu), com o dia de começar a avisar. */
export function agendaLembretes(lista, hoje, dias = 120) {
  return lista.filter(o => o.situacao !== 'feito' && diasAte(hoje, o.prazo) <= dias)
    .map(o => ({ id: o.id, titulo: o.titulo, prazo: o.prazo, avisarDe: somarDias(o.prazo, o.tipo === 'dasn' ? -15 : -3) }));
}

/** Descrição do serviço para a nota fiscal (curta, sem acento estranho). */
export function descricaoNota(r, { endereco, ref } = {}) {
  const partes = [(r.descricao || 'Serviço de pedreiro').replace(/\s*\(sem orçamento\)/i, '')];
  if (endereco) partes.push(`Local: ${endereco}`);
  if (ref) partes.push(ref);
  return `Serviços de pedreiro (mão de obra): ${partes.join('. ')}.`.replace(/\.\./g, '.');
}

/** Valor do jeito que o site pede: "1234,56" (sem R$ e sem ponto de milhar). */
export function valorParaSite(centavos) {
  return (centavos / 100).toFixed(2).replace('.', ',');
}
