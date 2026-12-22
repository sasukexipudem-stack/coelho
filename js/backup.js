// backup.js — cópia de segurança completa do banco (funções puras, com teste em tests/backup.test.js).
// O arquivo é .txt com JSON dentro (o Chrome não compartilha .json pelo WhatsApp).
// A parte que lê/grava o banco fica em js/telas/backup.js e js/db.js (substituirTudo).

export const TIPO_BACKUP = 'coelho-backup';
export const VERSAO_BACKUP = 1;

/** Metas que o exemplo troca: são guardadas antes de carregar e voltam ao tirar (exemplo.js). */
export const METAS_DO_EXEMPLO = ['financas', 'agenda', 'reserva', 'saldo', 'historicoDividas'];

/** Coisas do próprio celular que não vão no backup (permissão de aviso, proteção, data do último backup e da cópia das fotos). */
export const META_DO_CELULAR = ['persistencia', 'lembretes', 'backup', 'copiaFotos', 'exemplo'];

/**
 * Tira o exemplo de uma cópia do banco: some com os registros `exemplo: true`
 * e põe de volta o perfil, preços e metas guardados antes do exemplo.
 * stores = { perfil: [...], config: [...], meta: [...], ... } (não muda o original).
 */
export function semExemplo(stores) {
  const out = {};
  for (const [nome, lista] of Object.entries(stores)) {
    out[nome] = (lista || []).filter(x => !x.exemplo && !(nome === 'recebimentos' && String(x.reciboId || '').startsWith('exemplo-')));
  }
  const ex = (stores.meta || []).find(m => m.id === 'exemplo');
  if (!ex?.carregado) return out;
  const trocar = (store, id, valor) => {
    out[store] = (out[store] || []).filter(x => x.id !== id);
    if (valor) out[store].push({ ...valor, id });
  };
  if (ex.perfil) trocar('perfil', 'principal', ex.perfil);
  if (ex.config) trocar('config', 'principal', ex.config);
  if (ex.assistente) trocar('meta', 'assistente', ex.assistente);
  trocar('meta', 'obrigacoes', ex.obrigacoes?.desde ? ex.obrigacoes : null);
  for (const m of METAS_DO_EXEMPLO) trocar('meta', m, ex[m] && Object.keys(ex[m]).length > 1 ? ex[m] : null);
  return out;
}

/** Monta o objeto do backup. stores = conteúdo de cada store do banco. */
/** dia = data local do celular (AAAA-MM-DD); criadoEm é a hora exata (UTC). */
export function montarBackup(stores, { agora = new Date().toISOString(), dia = agora.slice(0, 10), app = '' } = {}) {
  const limpo = semExemplo(stores);
  limpo.meta = (limpo.meta || []).filter(m => !META_DO_CELULAR.includes(m.id));
  return { tipo: TIPO_BACKUP, versao: VERSAO_BACKUP, criadoEm: agora, dia, app, stores: limpo };
}

/** Nome do arquivo: Backup_Coelho_2026-12-19.txt */
export function nomeBackup(agora = new Date().toISOString()) {
  return `Backup_Coelho_${agora.slice(0, 10)}.txt`;
}

/**
 * Confere um arquivo de backup. Devolve { ok: true, backup } ou { ok: false, motivo }.
 * motivo: 'nao-e-backup' | 'recibo' | 'versao-nova' | 'estragado'
 */
export function lerBackup(texto, storesValidos) {
  let b;
  try { b = JSON.parse(texto); } catch { return { ok: false, motivo: 'nao-e-backup' }; }
  if (!b || typeof b !== 'object') return { ok: false, motivo: 'nao-e-backup' };
  if (b.tipo === 'coelho-recibo-etapa') return { ok: false, motivo: 'recibo' };
  if (b.tipo !== TIPO_BACKUP) return { ok: false, motivo: 'nao-e-backup' };
  if (!Number.isInteger(b.versao) || b.versao > VERSAO_BACKUP) return { ok: false, motivo: 'versao-nova' };
  if (!b.stores || typeof b.stores !== 'object') return { ok: false, motivo: 'estragado' };
  const stores = {};
  for (const nome of storesValidos) {
    const lista = b.stores[nome] ?? [];
    if (!Array.isArray(lista) || lista.some(x => !x || typeof x !== 'object' || (typeof x.id !== 'string' && typeof x.id !== 'number'))) {
      return { ok: false, motivo: 'estragado' };
    }
    stores[nome] = nome === 'meta' ? lista.filter(m => !META_DO_CELULAR.includes(m.id)) : lista;
  }
  const dia = /^\d{4}-\d{2}-\d{2}$/.test(b.dia || '') ? b.dia : String(b.criadoEm || '').slice(0, 10);
  return { ok: true, backup: { ...b, dia, stores } };
}

/** Números para mostrar antes de restaurar. */
export function resumoBackup(stores) {
  const perfil = (stores.perfil || [])[0] || {};
  return {
    nome: perfil.nome || '',
    orcamentos: (stores.orcamentos || []).length,
    clientes: (stores.clientes || []).length,
    recebimentos: (stores.recebimentos || []).length
  };
}

/** Dias desde o último backup (null se nunca fez). Datas AAAA-MM-DD. */
export function diasSemBackup(ultimo, hoje) {
  if (!ultimo) return null;
  const [a, b] = [ultimo, hoje].map(d => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)));
  return Math.round((b - a) / 86400000);
}

/** Mostra o lembrete de backup? Só quando já tem algo de verdade para perder. */
export function precisaLembrarBackup({ ultimo, hoje, temDados, limiteDias = 7 }) {
  if (!temDados) return false;
  const d = diasSemBackup(ultimo, hoje);
  return d === null || d > limiteDias;
}
