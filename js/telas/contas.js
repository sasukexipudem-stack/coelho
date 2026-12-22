// contas.js (tela) — contas fixas do mês (aluguel, luz, água…): lista (#/contas) e uma conta (#/conta/<id> ou #/conta/nova).
// Pagar uma conta cria um lançamento com contaId (pagarConta); situacaoConta diz se a do mês está paga, atrasada ou aberta.
import { h, botao, montarTela, campoTexto, campoDinheiro, confirmar, recado, ir, escolha, segmento, itemLista, lista, perguntarOpcoes } from '../ui.js';
import { listarContas, lerConta, salvarConta, apagarConta, novaConta, salvarMovimento, novoMovimento, CATEGORIAS, categoria } from '../dados.js';
import { venceEm, mesDoPagamento } from '../gastar.js';
import { brl, hojeISO } from '../formato.js';

/** Situação de uma conta fixa no mês: paga (com o lançamento), atrasada ou aberta. */
export function situacaoConta(conta, mes, movimentos, hoje = hojeISO()) {
  const pago = movimentos.find(m => m.contaId === conta.id && mesDoPagamento(m) === mes);
  if (pago) return { situacao: 'paga', movimento: pago };
  const vence = venceEm(mes, conta.dia);
  return { situacao: vence < hoje ? 'atrasada' : 'aberta', vence };
}

/** Marca uma conta fixa como paga (cria o lançamento). Se já venceu, pergunta se pagou hoje ou no dia certo. Devolve true se gravou. */
export async function pagarConta(conta, mes) {
  const hoje = hojeISO(), vence = venceEm(mes, conta.dia), adiantada = mes > hoje.slice(0, 7);
  const campo = campoDinheiro({ rotulo: 'Valor pago', valor: conta.valor });
  const data = await perguntarOpcoes(`Pagou "${conta.nome}"?`, hoje.startsWith(mes) && vence < hoje
    ? [{ ico: '✔', texto: 'Paguei hoje', valor: hoje, classe: 'btn-principal' }, { ico: '📅', texto: `Paguei no dia ${Number(vence.slice(8))}`, valor: vence }]
    : [{ ico: '✔', texto: 'Sim, paguei', valor: hoje.startsWith(mes) || adiantada ? hoje : vence, classe: 'btn-principal' }], [campo]);
  if (!data) return false;
  await salvarMovimento(novoMovimento({ tipo: 'saida', conta: conta.conta || 'pf', categoria: conta.categoria, valor: campo.valor() || conta.valor, data, descricao: conta.nome, contaId: conta.id, ...(adiantada ? { contaMes: mes } : {}) }));
  recado('✔ Conta paga', 2000);
  return true;
}

export async function mostrarLista() {
  const contas = await listarContas();
  const ativas = contas.filter(c => c.ativa !== false);
  const total = (lado) => ativas.filter(c => (c.conta || 'pf') === lado).reduce((s, c) => s + c.valor, 0);
  montarTela({
    titulo: 'Contas fixas',
    ajuda: 'contas',
    corpo: [
      h('p', { class: 'instrucao' }, 'Contas que vêm todo mês. Coloque uma vez; o app mostra todo mês o que falta pagar.'),
      h('div', { class: 'kpis' },
        h('div', { class: 'kpi' }, h('small', {}, 'Da casa (PF)'), h('strong', {}, brl(total('pf')))),
        h('div', { class: 'kpi' }, h('small', {}, 'Da empresa (PJ)'), h('strong', {}, brl(total('pj'))))),
      lista(contas.map(c => itemLista({
        ico: categoria('saida', c.categoria).ico,
        titulo: c.nome || '(sem nome)',
        sub: `Dia ${c.dia} · ${c.conta === 'pj' ? 'Empresa' : 'Casa'}${c.essencial === false ? '' : ' · essencial'}${c.ativa === false ? ' · parada' : ''}`,
        valor: brl(c.valor),
        acao: () => ir('conta/' + c.id)
      })), 'Nenhuma conta ainda.'),
      botao('➕', 'Nova conta fixa', () => ir('conta/nova'), 'btn-principal'),
      h('p', { class: 'pequeno' }, 'Exemplos: aluguel, prestação da casa, luz, água, gás, internet, celular, escola, plano de saúde, DAS (empresa).')
    ],
    voltar: { acao: () => ir('financas') }
  });
}

export async function mostrar([id]) {
  const nova = id === 'nova';
  const c = nova ? novaConta() : await lerConta(id);
  if (!c) { ir('contas'); return; }
  if (c.essencial === undefined) c.essencial = categoria('saida', c.categoria).essencial !== false;
  const erroEl = h('p', { class: 'erro' });
  const salvar = async () => {
    if (!c.nome.trim()) { erroEl.textContent = 'Coloque o nome da conta.'; return; }
    if (!c.valor) { erroEl.textContent = 'Coloque o valor (se muda todo mês, coloque a média).'; return; }
    await salvarConta(c);
    recado('✔ Salvo', 1800);
    ir('contas');
  };
  montarTela({
    titulo: nova ? 'Nova conta fixa' : 'Conta fixa',
    ajuda: 'contas',
    corpo: [
      campoTexto({ rotulo: 'Nome', valor: c.nome, placeholder: 'Ex.: Aluguel', aoMudar: (v) => { c.nome = v; } }),
      campoDinheiro({ rotulo: 'Valor por mês', dica: 'Se muda todo mês (luz, água), coloque a média.', valor: c.valor, aoMudar: (v) => { c.valor = v; } }),
      campoTexto({ rotulo: 'Vence todo dia', valor: String(c.dia), teclado: 'numeric', aoMudar: (v) => { c.dia = Math.min(31, Math.max(1, parseInt(v, 10) || 1)); } }),
      h('p', { class: 'rotulo' }, 'Tipo'),
      escolha(CATEGORIAS.saida.filter(x => x.id !== 'dividas').map(x => ({ valor: x.id, texto: x.nome, ico: x.ico })), c.categoria, (v) => {
        c.categoria = v; const cat = categoria('saida', v); c.conta = cat.conta; c.essencial = cat.essencial !== false;
      }),
      h('p', { class: 'rotulo' }, 'Paga com qual conta?'),
      segmento([{ valor: 'pf', texto: '🏠 Pessoal (PF)' }, { valor: 'pj', texto: '🏢 Empresa (PJ)' }], c.conta || 'pf', (v) => { c.conta = v; }),
      h('p', { class: 'rotulo' }, 'É essencial? (não dá para ficar sem)'),
      segmento([{ valor: true, texto: 'Sim' }, { valor: false, texto: 'Não, dá para cortar' }], c.essencial !== false, (v) => { c.essencial = v; }),
      nova ? null : h('p', { class: 'rotulo' }, 'Ainda paga?'),
      nova ? null : segmento([{ valor: true, texto: 'Sim' }, { valor: false, texto: 'Parei de pagar' }], c.ativa !== false, (v) => { c.ativa = v; }),
      erroEl,
      nova ? null : botao('🗑️', 'Apagar conta', async () => {
        if (!await confirmar(`Apagar "${c.nome}"? Os pagamentos já lançados continuam.`, { sim: 'Sim, apagar', icoSim: '🗑️', perigo: true })) return;
        await apagarConta(c.id); ir('contas');
      }, 'btn-perigo')
    ],
    voltar: { acao: () => ir('contas') },
    proximo: { ico: '✔', texto: 'Salvar', acao: salvar }
  });
}
