// app.js — liga tudo: service worker, rotas (#/nome/parametro), botões do topo, primeiro uso.
import { pedirPersistencia } from './db.js';
import { lerMeta, salvarMeta } from './dados.js';
import { mostrarAjuda, voltarTopo, ir, fecharJanela, fecharAoTocarFora } from './ui.js';
import { icone } from './icones.js';
import { abrirMais } from './telas/mais.js';
import * as inicio from './telas/inicio.js';
import * as assistente from './telas/assistente.js';
import * as configuracoes from './telas/configuracoes.js';
import * as precos from './telas/precos.js';
import * as emBreve from './telas/em-breve.js';
import * as parceiro from './telas/parceiro.js';
import * as orcamento from './telas/orcamento.js';
import * as etapa from './telas/etapa.js';
import * as orcamentos from './telas/orcamentos.js';
import * as dias from './telas/dias.js';
import * as cobrar from './telas/cobrar.js';
import * as recebimentos from './telas/recebimentos.js';
import * as recebimento from './telas/recebimento.js';
import * as relatorio from './telas/relatorio.js';
import * as obrigacoes from './telas/obrigacoes.js';
import * as nota from './telas/nota.js';
import * as guias from './telas/guias.js';
import * as backup from './telas/backup.js';
import * as financas from './telas/financas.js';
import * as contas from './telas/contas.js';
import * as dividas from './telas/dividas.js';
import * as impostos from './telas/impostos.js';
import * as virarME from './telas/virar-me.js';
import * as aprender from './telas/aprender.js';
import * as material from './telas/material.js';
import * as agenda from './telas/agenda.js';
import * as lucro from './telas/lucro.js';
import * as clientes from './telas/clientes.js';
import * as fotos from './telas/fotos.js';
import * as extra from './telas/extra.js';
import * as gastar from './telas/gastar.js';
import * as reserva from './telas/reserva.js';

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
  parceiro: parceiro.mostrar,
  'novo-orcamento': orcamento.novo,
  orc: orcamento.mostrar,           // #/orc/<id>/<passo>
  etapa: etapa.mostrar,             // #/etapa/<orcId>/<etapaId>/<passo>[/<itemId>]
  orcs: orcamentos.mostrarLista,
  'orc-ver': orcamentos.mostrarDetalhe, // #/orc-ver/<id>
  dias: dias.mostrar,               // #/dias/<orcId>/<etapaId>[/<AAAA-MM>]
  cobrar: cobrar.mostrar,           // #/cobrar/<orcId>/<etapaId>
  recebimentos: recebimentos.mostrar,   // #/recebimentos[/<ano>]
  recebimento: recebimento.mostrar,     // #/recebimento/<id> ou /novo
  relatorio: relatorio.mostrar,         // #/relatorio/<AAAA-MM>
  obrigacoes: obrigacoes.mostrar,
  notas: nota.mostrarLista,
  nota: nota.mostrar,                   // #/nota/<recebimentoId>
  das: guias.mostrarDAS,                // #/das/<AAAA-MM competência>
  dasn: guias.mostrarDASN,              // #/dasn/<ano>
  backup: backup.mostrar,
  financas: financas.mostrar,           // #/financas[/<AAAA-MM>]
  movimentos: financas.mostrarMovimentos, // #/movimentos/<AAAA-MM>[/<pf|pj|todos|cat-(categoria)>]
  movimento: financas.mostrarMovimento, // #/movimento/<id> ou /novo/<saida|entrada|retirada>[/<orcId>]
  retirada: financas.mostrarRetirada,
  gastar: gastar.mostrar,               // quanto posso gastar hoje
  reserva: reserva.mostrar,             // reserva dos meses fracos e DAS separado
  contas: contas.mostrarLista,
  conta: contas.mostrar,                // #/conta/<id> ou /nova
  dividas: dividas.mostrarLista,
  divida: dividas.mostrar,              // #/divida/<id> ou /nova
  impostos: impostos.mostrar,
  ir: impostos.mostrarIR,               // #/ir[/<ano>]
  'virar-me': virarME.mostrar,          // #/virar-me — passou do limite do MEI
  autonomo: impostos.mostrarAutonomo,   // #/autonomo[/<ano>] — sem MEI
  aprender: aprender.mostrar,           // #/aprender[/<tema>]
  agenda: agenda.mostrar,               // #/agenda[/<AAAA-MM>]
  lucro: lucro.mostrar,                 // #/lucro[/<orcId>] — quanto cada obra rende por dia
  material: material.mostrar,           // #/material[/<orcId>] — calculadora de material
  clientes: clientes.mostrarLista,
  cliente: clientes.mostrar,            // #/cliente/<id> ou /novo
  fotos: fotos.mostrar,                 // #/fotos/<orcId>
  extra: extra.mostrar,                 // #/extra/<orcId>/novo ou /<id>[/mudar]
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
    document.getElementById('rodape').replaceChildren();
    document.body.classList.remove('com-rodape');
    document.getElementById('titulo').textContent = 'Ops';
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
  document.querySelectorAll('[data-ico]').forEach(el => el.prepend(icone(el.dataset.ico)));
  fecharAoTocarFora();
  document.getElementById('btn-mais').addEventListener('click', abrirMais);
  document.getElementById('btn-ajuda').addEventListener('click', () => mostrarAjuda());
  document.getElementById('btn-voltar').addEventListener('click', voltarTopo);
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
