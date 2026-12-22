// clientes.js (tela) — lista de clientes (#/clientes) e a ficha de um (#/cliente/<id> ou /novo): ligar, WhatsApp, mapa,
// quanto já pagou, quanto falta pagar, obras, pagamentos e os dados dele. As contas ficam em js/clientes.js.
// Também exporta os campos do cliente (usados no orçamento) e os botões de contato (usados no detalhe da obra).
import { h, botao, montarTela, campoTexto, confirmar, recado, ir, selo, secao, lista, itemLista, kpi, tijolos, abasObras } from '../ui.js';
import {
  listarClientes, lerCliente, salvarCliente, apagarCliente, novoCliente, listarOrcamentos, listarRecebimentos, lerPerfil,
  SITUACOES_ORCAMENTO, FORMAS_PAGAMENTO
} from '../dados.js';
import { contaDoCliente, chaveNome, linkTelefone, linkMapa } from '../clientes.js';
import { totalOrcamento } from '../calculos.js';
import { brl, dataBR, diaDe, mascaraTelefone, mascaraCPF } from '../formato.js';
import { novoPara } from './orcamento.js';
import { cartaoAReceber } from './recebimentos.js';

const conte = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

/** Campos do cliente. aoMudar() a cada mudança (quem chama grava). cpfSempre: mostra o CPF mesmo sem pedir nota. */
export function camposCliente(c, aoMudar, { cpfSempre = false } = {}) {
  const cpf = campoTexto({
    rotulo: 'CPF', dica: cpfSempre ? 'Opcional. Vai no recibo e na nota fiscal.' : 'Para a nota fiscal.', teclado: 'numeric', valor: mascaraCPF(c.cpf),
    aoMudar: (v, input) => { input.value = mascaraCPF(v); c.cpf = input.value; aoMudar(); }
  });
  cpf.hidden = !(cpfSempre || c.pedeNota);
  return [
    campoTexto({ rotulo: 'Nome', valor: c.nome, aoMudar: (v) => { c.nome = v; aoMudar(); } }),
    campoTexto({
      rotulo: 'Telefone (WhatsApp)', tipo: 'tel', teclado: 'tel', valor: c.telefone, placeholder: '(00) 00000-0000',
      aoMudar: (v, input) => { input.value = mascaraTelefone(v); c.telefone = input.value; aoMudar(); }
    }),
    campoTexto({ rotulo: 'Endereço da obra', valor: c.endereco, aoMudar: (v) => { c.endereco = v; aoMudar(); } }),
    h('label', { class: 'campo-check' },
      h('input', { type: 'checkbox', checked: !!c.pedeNota, onChange: (ev) => { c.pedeNota = ev.target.checked; cpf.hidden = !(cpfSempre || c.pedeNota); aoMudar(); } }),
      h('span', {}, '🧾 Este cliente quer nota fiscal', h('small', {}, 'Pessoa física só precisa se pedir. Os recebimentos dele já entram na lista de notas.'))),
    cpf
  ];
}

const link = (ico, texto, url, fora = false) => url
  ? h('a', { class: 'btn', href: url, ...(fora ? { target: '_blank', rel: 'noopener' } : {}) }, h('span', { class: 'ico', 'aria-hidden': 'true' }, ico), h('span', {}, texto))
  : null;

/** Ligar, WhatsApp e mapa (só o que dá para usar com os dados do cliente). ficha: põe também o botão que abre a ficha dele. */
export function botoesContato(c, perfil, { ficha = false } = {}) {
  if (!c) return null;
  const tel = linkTelefone(c.telefone);
  const botoes = [
    link('📞', 'Ligar', tel),
    link('💬', 'WhatsApp', tel && `https://wa.me/55${c.telefone.replace(/\D/g, '')}`, true),
    link('🗺️', 'Mapa', linkMapa(c.endereco, perfil?.cidade), true),
    ficha ? botao('👤', 'Cliente', () => ir('cliente/' + c.id)) : null
  ].filter(Boolean);
  return botoes.length ? h('div', { class: 'contato' }, ...botoes) : null;
}

// ---------- lista ----------

function resumo(conta) {
  const partes = [conta.obras.length ? conte(conta.obras.length, 'orçamento', 'orçamentos') : '', conta.emObra ? 'em obra agora' : '', conta.pagou ? `já pagou ${brl(conta.pagou)}` : ''];
  return partes.filter(Boolean).join(' · ') || 'Nenhum serviço ainda';
}

export async function mostrarLista() {
  const [clientes, orcs, recebimentos] = await Promise.all([listarClientes(), listarOrcamentos(), listarRecebimentos()]);
  const linhas = clientes.map(c => ({ c, conta: contaDoCliente(c, orcs, recebimentos) }));
  const area = h('div');
  const busca = campoTexto({ rotulo: '🔎 Procurar', placeholder: 'Nome, rua ou telefone', aoMudar: () => desenhar() });

  const linha = ({ c, conta }) => itemLista({
    ico: '👤', tom: conta.deve ? 'atencao' : conta.emObra ? 'marca' : '', titulo: c.nome || '(sem nome)', sub: resumo(conta),
    valor: conta.deve ? brl(conta.deve) : null, valorSub: 'falta pagar', classeValor: 'valor-atencao', acao: () => ir('cliente/' + c.id)
  });
  const desenhar = () => {
    const termo = chaveNome(busca.input.value), numeros = termo.replace(/\D/g, '');
    const achou = linhas.filter(({ c }) => !termo || chaveNome(`${c.nome} ${c.endereco}`).includes(termo) || (numeros.length > 2 && (c.telefone || '').replace(/\D/g, '').includes(numeros)));
    const devem = achou.filter(l => l.conta.deve).sort((a, b) => b.conta.deve - a.conta.deve), outros = achou.filter(l => !l.conta.deve);
    area.replaceChildren(...[
      devem.length ? secao(`Falta pagar (${devem.length})`) : null,
      devem.length ? lista(devem.map(linha)) : null,
      outros.length ? secao(devem.length ? `Os outros (${outros.length})` : `Clientes (${outros.length})`) : null,
      outros.length ? lista(outros.map(linha)) : null,
      achou.length ? null : lista([], termo ? 'Nenhum cliente com esse nome.' : 'Nenhum cliente ainda. Eles entram aqui quando você faz um orçamento.')
    ].filter(Boolean));
  };
  desenhar();

  montarTela({
    titulo: 'Clientes',
    ajuda: 'clientes',
    corpo: [
      abasObras('clientes'),
      botao('➕', 'Cliente novo', () => ir('cliente/novo'), 'btn-principal'),
      clientes.length > 6 ? busca : null,
      area
    ]
  });
}

// ---------- ficha ----------

async function mostrarNovo() {
  const c = novoCliente();
  const erroEl = h('p', { class: 'erro', role: 'alert' });
  montarTela({
    titulo: 'Cliente novo',
    ajuda: 'cliente',
    corpo: [h('div', { class: 'cartao' }, ...camposCliente(c, () => {}, { cpfSempre: true })), erroEl],
    voltar: { acao: () => ir('clientes') },
    proximo: {
      ico: '✔', texto: 'Guardar cliente', acao: async () => {
        c.nome = c.nome.trim();
        if (c.nome.length < 2) { erroEl.textContent = 'Escreva o nome do cliente.'; return; }
        await salvarCliente(c);
        location.replace(`#/cliente/${c.id}`);
      }
    }
  });
}

const MOSTRAR_PAGAMENTOS = 5;

export async function mostrar([id]) {
  if (id === 'novo') return mostrarNovo();
  const c = await lerCliente(id);
  if (!c) { recado('Esse cliente não existe mais.', 3000); ir('clientes'); return; }
  const [orcs, recebimentos, perfil] = await Promise.all([listarOrcamentos(), listarRecebimentos(), lerPerfil()]);
  const conta = contaDoCliente(c, orcs, recebimentos);
  const recarregar = () => mostrar([c.id]);

  // o topo acompanha o que é digitado embaixo
  const topo = h('div', { class: 'cartao obra' });
  const desenharTopo = () => topo.replaceChildren(...[
    h('div', { class: 'obra-topo' }, h('h2', {}, c.nome || '(sem nome)'), conta.emObra ? selo('🧱 Em obra', 'sit-andamento') : null),
    c.endereco ? h('p', { class: 'pequeno' }, c.endereco) : null,
    c.telefone ? h('p', { class: 'pequeno' }, c.telefone) : null,
    botoesContato(c, perfil) || h('p', { class: 'pequeno' }, 'Coloque o telefone e o endereço, embaixo, para ligar e abrir o mapa daqui.')
  ].filter(Boolean));
  desenharTopo();

  const linhaObra = (o) => {
    const s = SITUACOES_ORCAMENTO[o.situacao] || {};
    const emObra = ['aprovado', 'andamento'].includes(o.situacao);
    return itemLista({
      ico: s.ico, tom: { andamento: 'marca', aprovado: 'marca', concluido: 'bom', enviado: 'atencao' }[o.situacao],
      titulo: `Orçamento Nº ${o.numero}`, sub: `${s.nome} · ${dataBR(diaDe(o.criadoEm))}`,
      extra: emObra ? tijolos(o.etapas.filter(e => e.situacao === 'cobrada').length, o.etapas.length) : null,
      valor: brl(totalOrcamento(o)), acao: () => ir(o.situacao === 'rascunho' ? `orc/${o.id}/resumo` : 'orc-ver/' + o.id)
    });
  };
  const linhaPagamento = (r) => {
    const [ico, ...forma] = (FORMAS_PAGAMENTO[r.forma] || '💰').split(' ');
    return itemLista({ ico, titulo: r.descricao, sub: [dataBR(r.data), forma.join(' ')].filter(Boolean).join(' · '), valor: brl(r.valor), acao: () => ir('recebimento/' + r.id) });
  };
  const pagamentos = h('div');
  const desenharPagamentos = (todos) => pagamentos.replaceChildren(...[
    lista((todos ? conta.pagamentos : conta.pagamentos.slice(0, MOSTRAR_PAGAMENTOS)).map(linhaPagamento), 'Nenhum pagamento ainda.'),
    !todos && conta.pagamentos.length > MOSTRAR_PAGAMENTOS ? botao('📋', `Ver os ${conta.pagamentos.length} pagamentos`, () => desenharPagamentos(true)) : null
  ].filter(Boolean));
  desenharPagamentos(false);

  montarTela({
    titulo: 'Cliente',
    ajuda: 'cliente',
    corpo: [
      topo,
      h('div', { class: 'kpis' },
        kpi('Já pagou', brl(conta.pagou), { classe: conta.pagou ? 'bom' : '', sub: conta.pagamentos.length ? `em ${conte(conta.pagamentos.length, 'pagamento', 'pagamentos')}` : 'nada ainda' }),
        kpi('Falta pagar', brl(conta.deve), { classe: conta.deve ? 'atencao' : '', sub: conta.deve ? 'do que já foi cobrado' : 'está em dia' })),

      conta.deve ? secao('Falta pagar') : null,
      ...conta.entradas.map(o => lista([itemLista({ ico: '💵', tom: 'atencao', titulo: 'Entrada combinada', sub: `Orçamento Nº ${o.numero}`, valor: brl(o.entrada.valor), acao: () => ir('orc-ver/' + o.id) })])),
      ...conta.aReceber.map(r => cartaoAReceber(r, recarregar)),

      secao('Obras e orçamentos', { texto: '➕ Novo', acao: () => novoPara(c.id) }),
      lista(conta.obras.map(linhaObra), 'Nenhum orçamento para este cliente.'),

      secao('Pagamentos'),
      conta.pagamentos.length ? h('p', { class: 'pequeno' }, 'Toque num pagamento para mandar o recibo.') : null,
      pagamentos,

      h('details', { class: 'cartao', open: !c.telefone && !c.endereco },
        h('summary', {}, '✏️ Dados do cliente'),
        ...camposCliente(c, () => { salvarCliente(c); desenharTopo(); }, { cpfSempre: true })),
      conta.obras.length ? null : botao('🗑️', 'Apagar este cliente', async () => {
        if (!await confirmar(`Apagar ${c.nome || 'este cliente'}?${conta.pagamentos.length ? ' O que ele pagou continua em Recebidos.' : ''}`, { sim: 'Sim, apagar', icoSim: '🗑️', perigo: true })) return;
        await apagarCliente(c.id);
        recado('Cliente apagado');
        location.replace('#/clientes');
      }, 'btn-perigo')
    ],
    voltar: { acao: () => (history.length > 1 ? history.back() : ir('clientes')) }
  });
}
