// app.js — liga tudo: service worker, rotas (#/nome/parametro), botões do topo, primeiro uso.
import { pedirPersistencia } from './db.js';
import { lerMeta, salvarMeta } from './dados.js';
import { mostrarAjuda, ouvirTela, ir, fecharJanela } from './ui.js';
import * as inicio from './telas/inicio.js';
import * as assistente from './telas/assistente.js';
import * as configuracoes from './telas/configuracoes.js';
import * as precos from './telas/precos.js';
import * as emBreve from './telas/em-breve.js';

// Para uma tela nova: crie js/telas/<nome>.js com export async function mostrar(parametros),
// importe aqui, ponha em ROTAS e acrescente o arquivo em sw.js (ARQUIVOS).
const ROTAS = {
  inicio: inicio.mostrar,
  assistente: assistente.mostrar,
  config: configuracoes.mostrar,
  precos: precos.mostrarPrecos,
  custos: precos.mostrarCustos,
  ferramentas: precos.mostrarFerramentas,
  transporte: precos.mostrarTransporte,
  'em-breve': emBreve.mostrar
};

async function navegar() {
  fecharJanela();
  const [nome, ...parametros] = (location.hash.replace(/^#\/?/, '') || 'inicio').split('/');
  const meta = await lerMeta('assistente');
  if (!meta.concluido && nome !== 'assistente') { ir('assistente/' + (meta.passo || 'nome')); return; }
  const tela = ROTAS[nome] || ROTAS.inicio;
  try {
    await tela(parametros.map(decodeURIComponent));
  } catch (e) {
    console.error(e);
    document.getElementById('app').replaceChildren(
      Object.assign(document.createElement('p'), {
        className: 'aviso ruim',
        textContent: 'Algo não funcionou nesta tela. Feche o app e abra de novo. Se continuar, avise quem instalou o app.'
      }));
  }
}

function prepararAtualizacao() {
  if (!('serviceWorker' in navigator)) return;
  navigator.serviceWorker.register('sw.js').then((reg) => {
    const avisar = (sw) => {
      document.getElementById('aviso-atualizar').hidden = false;
      document.getElementById('btn-atualizar').onclick = () => sw.postMessage('atualizar');
    };
    if (reg.waiting && navigator.serviceWorker.controller) avisar(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const novo = reg.installing;
      novo.addEventListener('statechange', () => {
        if (novo.state === 'installed' && navigator.serviceWorker.controller) avisar(novo);
      });
    });
    // procura versão nova sempre que o app volta para a tela
    document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
  }).catch(() => {});
  let recarregou = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (recarregou) return;
    recarregou = true;
    location.reload();
  });
}

async function iniciar() {
  document.getElementById('btn-ajuda').addEventListener('click', () => mostrarAjuda());
  document.getElementById('btn-ouvir').addEventListener('click', ouvirTela);
  window.addEventListener('hashchange', navegar);
  prepararAtualizacao();

  const persist = await lerMeta('persistencia');
  if (!persist.ok) {
    const ok = await pedirPersistencia().catch(() => false);
    await salvarMeta('persistencia', { ok, pedidoEm: new Date().toISOString() });
  }
  await navegar();
}

iniciar();
