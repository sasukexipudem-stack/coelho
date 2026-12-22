// clientes.js — a conta de cada cliente (funções puras, testadas em tests/clientes.test.js).
// "Pagou" e "deve" são só o que é de quem usa o app: a parte do parceiro o cliente paga direto a ele.

/** Nome para comparar: sem acento, sem maiúscula e sem espaço sobrando. */
export function chaveNome(s) {
  return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
}

/** Este recebimento é deste cliente? Obra: pelo orçamento. Serviço sem orçamento: pelo cliente escolhido ou pelo nome igual. */
function ehDoCliente(r, cliente, obras) {
  if (r.orcamentoId) return obras.has(r.orcamentoId);
  if (r.origem === 'recibo-parceiro') return false;           // cliente de outra pessoa
  if (r.clienteId) return r.clienteId === cliente.id;
  const nome = chaveNome(cliente.nome);
  return nome.length > 2 && chaveNome(r.tomador?.nome) === nome;
}

const EM_OBRA = ['aprovado', 'andamento'];
const soma = (l) => l.reduce((s, r) => s + (r.valor || 0), 0);

/**
 * Obras, quanto pagou e quanto falta pagar.
 * Devolve { obras, emObra, pagamentos (do mais novo), aReceber, entradas (obras com entrada combinada e não recebida), pagou, deve, ultimo }.
 */
export function contaDoCliente(cliente, orcs, recebimentos) {
  const obras = orcs.filter(o => o.clienteId === cliente.id);
  const ids = new Set(obras.map(o => o.id));
  const dele = recebimentos.filter(r => ehDoCliente(r, cliente, ids));
  const pagamentos = dele.filter(r => r.situacao === 'recebido').sort((a, b) => (b.data || '').localeCompare(a.data || ''));
  const aReceber = dele.filter(r => r.situacao === 'a-receber');
  const existe = new Set(dele.map(r => r.id));
  const entradas = obras.filter(o => EM_OBRA.includes(o.situacao) && o.entrada?.valor > 0 && !existe.has(o.entrada.recebimentoId));
  return {
    obras, emObra: obras.filter(o => EM_OBRA.includes(o.situacao)).length, pagamentos, aReceber, entradas,
    pagou: soma(pagamentos),
    deve: soma(aReceber) + entradas.reduce((s, o) => s + o.entrada.valor, 0),
    ultimo: [...obras.map(o => (o.alteradoEm || o.criadoEm || '').slice(0, 10)), ...pagamentos.map(r => r.data || '')].sort().at(-1) || ''
  };
}

/** Link que abre o telefone já com o número. '' se o número não está completo. */
export function linkTelefone(telefone) {
  const n = String(telefone || '').replace(/\D/g, '');
  return n.length === 10 || n.length === 11 ? `tel:+55${n}` : '';
}

/** Link do mapa com o endereço da obra. Põe a cidade de quem usa o app quando o endereço não diz nenhuma. */
export function linkMapa(endereco, cidade) {
  const e = String(endereco || '').trim();
  if (!e) return '';
  const [so] = chaveNome(cidade).split(/ *[-,/] */);
  const onde = so && !chaveNome(e).includes(so) ? `${e}, ${cidade.trim()}` : e;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(onde)}`;
}
