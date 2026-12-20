// contas.js (tela) — contas fixas do mês (aluguel, luz, água…): lista (#/contas) e uma conta (#/conta/<id> ou #/conta/nova).
// Pagar uma conta cria um lançamento com contaId (ver financas.js: pagarConta, situacaoConta).
import { h, botao, montarTela, campoTexto, campoDinheiro, confirmar, recado, ir, escolha, segmento, itemLista, lista } from '../ui.js';
import { listarContas, lerConta, salvarConta, apagarConta, novaConta, CATEGORIAS, categoria } from '../dados.js';
import { brl } from '../formato.js';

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
