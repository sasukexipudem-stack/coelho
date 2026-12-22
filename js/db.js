// db.js — wrapper simples de IndexedDB. Cada store guarda objetos com a chave 'id'.
// Para criar um store novo: acrescente o nome em STORES e suba VERSAO (o onupgradeneeded cria o que faltar).

// As fotos das obras ficam em 'fotos', fora de STORES: pesam e por isso não entram no backup normal (têm uma cópia separada).

const NOME = 'coelho';
const VERSAO = 4;
export const STORES = ['perfil', 'config', 'clientes', 'orcamentos', 'recebimentos', 'checklist', 'meta', 'parceiros', 'movimentos', 'contas', 'dividas'];

let conexao = null;

function abrir() {
  if (conexao) return conexao;
  conexao = new Promise((ok, erro) => {
    const req = indexedDB.open(NOME, VERSAO);
    req.onupgradeneeded = () => {
      const db = req.result;
      for (const s of STORES) {
        if (!db.objectStoreNames.contains(s)) db.createObjectStore(s, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('fotos')) db.createObjectStore('fotos', { keyPath: 'id' }).createIndex('orcamentoId', 'orcamentoId');
    };
    req.onsuccess = () => {
      const db = req.result;
      // outra aba/versão do app quer atualizar o banco: solta esta conexão para não travar
      db.onversionchange = () => { db.close(); conexao = null; };
      ok(db);
    };
    req.onerror = () => erro(req.error);
  });
  return conexao;
}

function pedido(req) {
  return new Promise((ok, erro) => {
    req.onsuccess = () => ok(req.result);
    req.onerror = () => erro(req.error);
  });
}

async function loja(store, modo) {
  const db = await abrir();
  return db.transaction(store, modo).objectStore(store);
}

export async function ler(store, id) { return pedido((await loja(store, 'readonly')).get(id)); }
export async function todos(store) { return pedido((await loja(store, 'readonly')).getAll()); }
/** Só os registros em que o campo do índice tem esse valor. */
export async function porIndice(store, indice, valor) { return pedido((await loja(store, 'readonly')).index(indice).getAll(valor)); }
export async function gravar(store, obj) { return pedido((await loja(store, 'readwrite')).put(obj)); }
export async function apagar(store, id) { return pedido((await loja(store, 'readwrite')).delete(id)); }
export async function limpar(store) { return pedido((await loja(store, 'readwrite')).clear()); }

/** Copia todos os stores: { nome: [registros] }. */
export async function lerTudo() {
  const out = {};
  for (const s of STORES) out[s] = await todos(s);
  return out;
}

/**
 * Troca o banco inteiro pelo conteúdo dado, numa transação só (se der erro no meio, nada muda).
 * guardar(store, registro) → true para manter um registro deste celular (ex.: meta 'persistencia').
 */
export async function substituirTudo(stores, guardar = () => false) {
  const db = await abrir();
  const antes = await lerTudo();
  return new Promise((ok, erro) => {
    const tx = db.transaction(STORES, 'readwrite');
    tx.oncomplete = () => ok();
    tx.onerror = () => erro(tx.error);
    tx.onabort = () => erro(tx.error || new Error('cancelado'));
    for (const s of STORES) {
      const loja = tx.objectStore(s);
      loja.clear();
      for (const x of antes[s]) if (guardar(s, x)) loja.put(x);
      for (const x of stores[s] || []) loja.put(x);
    }
  });
}

/** Pede ao Chrome para não apagar os dados sozinho (quando falta espaço). Devolve true se ficou garantido. */
export async function pedirPersistencia() {
  if (!navigator.storage || !navigator.storage.persist) return false;
  if (await navigator.storage.persisted()) return true;
  return navigator.storage.persist();
}

/** Novo id único. */
export function novoId() {
  return crypto.randomUUID ? crypto.randomUUID()
    : Date.now().toString(36) + Math.random().toString(36).slice(2);
}
