// mais.js — botão "+" do menu de baixo: abre uma folha com o que mais se lança no dia a dia.
// Também usado pelos atalhos da tela inicial (receber).
import { itemLista, lista, abrirFolha, fecharJanela, ir } from '../ui.js';
import { listarRecebimentos, listarOrcamentos, listarClientes } from '../dados.js';
import { brl } from '../formato.js';
import { marcarRecebido } from './recebimentos.js';

/** Vai para a rota; se já está nela, desenha de novo. */
function irOuRecarregar(rota) {
  if (location.hash === '#/' + rota) window.dispatchEvent(new Event('hashchange'));
  else ir(rota);
}

const seguir = (acao) => () => { fecharJanela(); acao(); };

/** "Recebi dinheiro": escolhe a cobrança que o cliente pagou, ou lança um serviço sem orçamento. */
export async function receber() {
  const aReceber = (await listarRecebimentos()).filter(r => r.situacao === 'a-receber');
  if (!aReceber.length) { ir('recebimento/novo'); return; }
  abrirFolha('Qual dinheiro você recebeu?', [
    lista([
      ...aReceber.map(r => itemLista({
        ico: '💰', titulo: r.tomador?.nome || r.descricao, sub: r.tomador?.nome ? r.descricao : '', valor: brl(r.valor),
        acao: seguir(async () => { if (await marcarRecebido(r)) irOuRecarregar('recebimentos'); })
      })),
      itemLista({ ico: '➕', titulo: 'De um serviço sem orçamento', sub: 'Servicinho rápido, fora desta lista', acao: seguir(() => ir('recebimento/novo')) })
    ])
  ]);
}

/** Etapas abertas, de obra aprovada, em que tem parceiro (dá para marcar os dias). */
async function etapasComParceiro() {
  const [orcs, clientes] = await Promise.all([listarOrcamentos(), listarClientes()]);
  return orcs.filter(o => ['aprovado', 'andamento'].includes(o.situacao)).flatMap(o => o.etapas
    .filter(e => e.situacao === 'aberta' && e.parceiroId && e.equipe !== 'eu')
    .map(e => ({ rota: `dias/${o.id}/${e.id}`, etapa: e.nome, cliente: clientes.find(c => c.id === o.clienteId)?.nome || `Orçamento Nº ${o.numero}` })));
}

export async function abrirMais() {
  const etapas = await etapasComParceiro();
  const marcarDia = () => {
    if (etapas.length === 1) { ir(etapas[0].rota); return; }
    abrirFolha('Em qual obra ele trabalhou?', [
      lista(etapas.map(e => itemLista({ ico: '🧱', titulo: e.cliente, sub: e.etapa, acao: seguir(() => ir(e.rota)) })))
    ]);
  };
  abrirFolha('O que você quer lançar?', [
    lista([
      itemLista({ ico: '📝', titulo: 'Novo orçamento', sub: 'Preço de uma obra para um cliente', acao: seguir(() => ir('novo-orcamento')) }),
      itemLista({ ico: '💰', titulo: 'Recebi dinheiro', sub: 'O cliente pagou', acao: seguir(receber) }),
      itemLista({ ico: '➖', titulo: 'Gastei', sub: 'Mercado, gasolina, material, conta', acao: seguir(() => ir('movimento/novo/saida')) }),
      itemLista({ ico: '🧮', titulo: 'Calcular material', sub: 'Quanto comprar de cimento, areia, bloco, piso', acao: seguir(() => ir('material')) }),
      etapas.length ? itemLista({ ico: '📅', titulo: 'Dia do parceiro', sub: 'Marcar o dia em que ele trabalhou', acao: seguir(marcarDia) }) : null
    ].filter(Boolean))
  ]);
}
