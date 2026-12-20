// lembretes.js — junta perfil, recebimentos e o que já foi feito para montar as obrigações,
// grava a agenda para o lembrete do celular (sw.js lê) e liga/desliga o lembrete.
import { lerPerfil, listarRecebimentos, listarFeitos, obrigacoesDesde, lerMeta, salvarMeta, regras } from './dados.js';
import { listarObrigacoes, notasPendentes, agendaLembretes, somarDias } from './obrigacoes.js';
import { recebidoPorMes } from './calculos.js';
import { hojeISO } from './formato.js';

/** Tudo o que as telas precisam: { perfil, lista, notas, recebimentos, desde, hoje }. Atualiza a agenda do lembrete. */
export async function carregarObrigacoes() {
  const hoje = hojeISO();
  const [perfil, recebimentos, feitos, desde] = await Promise.all([lerPerfil(), listarRecebimentos(), listarFeitos(), obrigacoesDesde()]);
  const abertura = perfil.temMEI ? perfil.dataAbertura : '';
  const ctx = {
    abertura, desde, feitos, regrasDe: regras,
    recebidosNoAno: (a) => recebidoPorMes(recebimentos, a).reduce((s, v) => s + v, 0)
  };
  const lista = listarObrigacoes({ ...ctx, hoje });
  const notas = notasPendentes(recebimentos, regras);
  // agenda dos próximos ~3 meses, para o celular avisar mesmo se o app ficar fechado um tempo
  const agenda = new Map();
  for (const n of [0, 31, 62, 93]) {
    const dia = somarDias(hoje, n);
    for (const a of agendaLembretes(listarObrigacoes({ ...ctx, hoje: dia }), dia)) if (!agenda.has(a.id)) agenda.set(a.id, a);
  }
  await salvarMeta('lembretes', { agenda: [...agenda.values()].sort((x, y) => x.prazo.localeCompare(y.prazo)), atualizadoEm: hoje });
  return { perfil, lista, notas, recebimentos, desde, hoje };
}

/** O que este celular consegue: 'sem-aviso' | 'negado' | 'pode-pedir' | 'ligado' | 'so-com-app-aberto'. */
export async function estadoLembretes() {
  if (!('Notification' in window) || !('serviceWorker' in navigator)) return 'sem-aviso';
  if (Notification.permission === 'denied') return 'negado';
  const meta = await lerMeta('lembretes');
  if (Notification.permission !== 'granted' || !meta.ativo) return 'pode-pedir';
  return meta.periodico ? 'ligado' : 'so-com-app-aberto';
}

/** Pede licença para avisar e liga a verificação periódica (precisa do app instalado no Chrome). */
export async function ligarLembretes() {
  if (!('Notification' in window) || !('serviceWorker' in navigator)) return 'sem-aviso';
  const p = await Notification.requestPermission();
  if (p !== 'granted') return p === 'denied' ? 'negado' : 'pode-pedir';
  const reg = await navigator.serviceWorker.ready;
  let periodico = false;
  try {
    if ('periodicSync' in reg) {
      const st = await navigator.permissions.query({ name: 'periodic-background-sync' }).catch(() => ({ state: 'denied' }));
      if (st.state === 'granted') {
        await reg.periodicSync.register('lembretes', { minInterval: 12 * 60 * 60 * 1000 });
        periodico = true;
      }
    }
  } catch { periodico = false; }
  await salvarMeta('lembretes', { ativo: true, periodico });
  await reg.showNotification('Lembretes ligados ✔', {
    body: 'O app avisa quando o DAS, o relatório ou a declaração estiverem perto de vencer.',
    icon: 'icons/icon-192.png', tag: 'teste'
  });
  return periodico ? 'ligado' : 'so-com-app-aberto';
}

export async function desligarLembretes() {
  await salvarMeta('lembretes', { ativo: false });
  try { const reg = await navigator.serviceWorker.ready; await reg.periodicSync?.unregister('lembretes'); } catch { /* nada */ }
}
