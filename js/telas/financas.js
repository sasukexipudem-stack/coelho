// financas.js (tela) — controle financeiro: painel do mês (#/financas[/<AAAA-MM>]), lançamentos (#/movimentos/<mês>),
// um lançamento (#/movimento/<id> ou #/movimento/novo/<saida|entrada|retirada>[/<orcId>], já ligado a uma obra) e o "salário" PJ → PF (#/retirada).
// As contas ficam em js/financas.js; contas fixas em contas.js; dívidas em dividas.js.
import { h, botao, montarTela, campoTexto, campoDinheiro, campoData, confirmar, recado, ir, escolha, segmento, itemLista, lista, secao, kpi, navMes, perguntarOpcoes, abasDinheiro } from '../ui.js';
import {
  listarRecebimentos, listarMovimentos, lerMovimento, salvarMovimento, apagarMovimento, novoMovimento,
  listarContas, listarDividas, lerDivida, salvarDivida, listarOrcamentos, listarClientes, lerMeta, salvarMeta, CATEGORIAS, categoria, regras
} from '../dados.js';
import { resumoMes, planoDoMes, sugestaoRetirada, ordenarDividas, jurosDoMes, mediaDiaADia } from '../financas.js';
import { dasMensal } from '../calculos.js';
import { brl, dataBR, hojeISO } from '../formato.js';

const NOME_CONTA = { pj: 'Empresa (PJ)', pf: 'Pessoal (PF)' };

function somarMes(mes, n) {
  const [a, m] = mes.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1 + n, 1)).toISOString().slice(0, 7);
}

/** Situação de uma conta fixa no mês: paga (com o lançamento), atrasada ou aberta. */
export function situacaoConta(conta, mes, movimentos, hoje = hojeISO()) {
  const pago = movimentos.find(m => m.contaId === conta.id && (m.data || '').startsWith(mes));
  if (pago) return { situacao: 'paga', movimento: pago };
  const vence = `${mes}-${String(Math.min(conta.dia || 1, 28)).padStart(2, '0')}`;
  return { situacao: vence < hoje ? 'atrasada' : 'aberta', vence };
}

/** Marca uma conta fixa como paga (cria o lançamento). */
export async function pagarConta(conta, mes) {
  const hoje = hojeISO();
  const data = hoje.startsWith(mes) ? hoje : `${mes}-${String(Math.min(conta.dia || 1, 28)).padStart(2, '0')}`;
  const campo = campoDinheiro({ rotulo: 'Valor pago', valor: conta.valor });
  const ok = await perguntarOpcoes(`Pagou "${conta.nome}"?`, [{ ico: '✔', texto: 'Sim, paguei', valor: true, classe: 'btn-principal' }], [campo]);
  if (!ok) return false;
  await salvarMovimento(novoMovimento({ tipo: 'saida', conta: conta.conta || 'pf', categoria: conta.categoria, valor: campo.valor() || conta.valor, data, descricao: conta.nome, contaId: conta.id }));
  recado('✔ Conta paga', 2000);
  return true;
}

// ---------- painel ----------

export async function mostrar([mesParam]) {
  const hoje = hojeISO();
  const mes = /^\d{4}-\d{2}$/.test(mesParam || '') ? mesParam : hoje.slice(0, 7);
  const [recebimentos, movimentos, contas, dividas, meta] = await Promise.all([listarRecebimentos(), listarMovimentos(), listarContas(), listarDividas(), lerMeta('financas')]);
  const r = resumoMes({ mes, recebimentos, movimentos });
  const ativas = contas.filter(c => c.ativa !== false);
  const devendo = dividas.filter(d => d.saldo > 0);
  const rendaPF = Math.max(r.pf.entrou, meta.salario || 0);
  // dia a dia: média dos 3 meses antes deste; sem histórico, o que já gastou neste mês
  const diaADia = mediaDiaADia(movimentos, [1, 2, 3].map(n => somarMes(mes, -n))) || mediaDiaADia(movimentos, [mes]);
  const plano = planoDoMes({ rendaPF, contas: ativas, dividas: devendo, diaADia });
  const recarregar = () => mostrar([mes]);

  // conselho do plano
  const maisCara = ordenarDividas(devendo, 'avalanche')[0];
  let conselho;
  if (!rendaPF) conselho = 'Defina quanto você passa por mês da empresa para você (seu "salário"). Assim dá para planejar as contas.';
  else if (plano.sobra < 0) conselho = `Está faltando ${brl(-plano.sobra)}. Corte o que não é essencial e, se não der, procure quem você deve ANTES de atrasar: negociar antes sai mais barato.`;
  else if (maisCara) conselho = `Sobra ${brl(plano.sobra)}. Guarde um pouco para emergência e use o resto para adiantar a dívida mais cara: ${maisCara.credor || 'sem nome'} (${String(maisCara.jurosMes).replace('.', ',')}% ao mês).`;
  else conselho = `Sobra ${brl(plano.sobra)}. Guarde uma parte todo mês até juntar uns 3 meses de contas da casa (reserva de emergência).`;

  const sitConta = ativas.map(c => ({ c, ...situacaoConta(c, mes, movimentos, hoje) }));
  const abertas = sitConta.filter(x => x.situacao !== 'paga');
  const cats = Object.entries(r.porCategoria).sort((a, b) => b[1] - a[1]);
  const maiorCat = cats[0]?.[1] || 1;
  const doMes = movimentos.filter(m => (m.data || '').startsWith(mes));

  montarTela({
    titulo: 'Dinheiro',
    ajuda: 'financas',
    corpo: [
      abasDinheiro('financas'),
      navMes(mes, (m) => ir('financas/' + m)),
      h('div', { class: 'atalhos' },
        botao('➖', 'Gasto', () => ir('movimento/novo/saida'), 'btn-principal'),
        botao('➕', 'Entrada', () => ir('movimento/novo/entrada')),
        botao('↪️', 'Empresa → você', () => ir('movimento/novo/retirada'))),

      h('div', { class: 'painel duas' },
        h('div', { class: 'cartao' },
          h('h3', {}, '🏢 Conta da empresa (PJ)'),
          h('div', { class: 'linha-valor' }, h('span', {}, 'Recebeu dos clientes'), h('strong', { class: 'valor-pos' }, brl(r.pj.entrou))),
          h('div', { class: 'linha-valor' }, h('span', {}, 'Gastos da empresa (DAS, obra)'), h('strong', {}, brl(r.pj.saiu))),
          h('div', { class: 'linha-valor' }, h('span', {}, 'Passou para você'), h('strong', {}, brl(r.pj.retirado))),
          h('div', { class: 'linha-valor' }, h('span', {}, 'Ficou na empresa'), h('strong', { class: r.pj.sobra < 0 ? 'valor-neg' : '' }, brl(r.pj.sobra)))),
        h('div', { class: 'cartao' },
          h('h3', {}, '🏠 Sua conta (PF)'),
          h('div', { class: 'linha-valor' }, h('span', {}, 'Entrou'), h('strong', { class: 'valor-pos' }, brl(r.pf.entrou))),
          h('div', { class: 'linha-valor' }, h('span', {}, 'Gastou'), h('strong', {}, brl(r.pf.saiu))),
          h('div', { class: 'linha-valor' }, h('span', {}, r.pf.sobra < 0 ? 'Faltou' : 'Sobrou'), h('strong', { class: r.pf.sobra < 0 ? 'valor-neg' : 'valor-pos' }, brl(Math.abs(r.pf.sobra)))))),

      secao('📋 Plano do mês', { texto: 'Meu salário', acao: () => ir('retirada') }),
      h('div', { class: 'cartao' },
        h('div', { class: 'linha-valor' }, h('span', {}, meta.salario ? 'Seu salário (empresa → você)' : 'Entrou na sua conta'), h('strong', {}, brl(rendaPF))),
        h('div', { class: 'linha-valor' }, h('span', {}, 'Contas essenciais'), h('strong', {}, '− ' + brl(plano.essenciais))),
        plano.outrasContas ? h('div', { class: 'linha-valor' }, h('span', {}, 'Outras contas fixas'), h('strong', {}, '− ' + brl(plano.outrasContas))) : null,
        h('div', { class: 'linha-valor' }, h('span', {}, 'Parcelas de dívidas'), h('strong', {}, '− ' + brl(plano.parcelas))),
        h('div', { class: 'linha-valor' }, h('span', {}, 'Dia a dia (mercado, farmácia…) — média'), h('strong', {}, '− ' + brl(plano.diaADia))),
        h('div', { class: 'linha-valor' }, h('strong', {}, plano.sobra < 0 ? 'Falta' : 'Sobra'), h('strong', { class: 'destaque ' + (plano.sobra < 0 ? 'valor-neg' : 'valor-pos') }, brl(Math.abs(plano.sobra)))),
        h('div', { class: 'aviso ' + (plano.sobra < 0 ? 'ruim' : 'info') }, h('p', {}, conselho))),

      secao(`🗓️ Contas do mês${abertas.length ? ` (${abertas.length} para pagar)` : ''}`, { texto: 'Editar contas', acao: () => ir('contas') }),
      lista(sitConta.map(({ c, situacao, vence, movimento }) => itemLista({
        ico: situacao === 'paga' ? '✅' : situacao === 'atrasada' ? '⚠️' : categoria('saida', c.categoria).ico,
        titulo: c.nome,
        sub: situacao === 'paga' ? `Paga em ${dataBR(movimento.data)}` : situacao === 'atrasada' ? `Venceu dia ${c.dia} — toque se já pagou` : `Vence dia ${c.dia} — toque quando pagar`,
        tom: { paga: 'bom', atrasada: 'ruim' }[situacao],
        valor: brl(situacao === 'paga' ? movimento.valor : c.valor),
        classeValor: situacao === 'atrasada' ? 'valor-neg' : '',
        acao: situacao === 'paga' ? () => ir('movimento/' + movimento.id) : async () => { if (await pagarConta(c, mes)) recarregar(); }
      })), 'Coloque aqui aluguel, luz, água, internet… O app lembra todo mês.'),

      secao('💳 Dívidas', { texto: devendo.length ? 'Ver plano' : 'Colocar dívida', acao: () => ir('dividas') }),
      devendo.length
        ? h('div', { class: 'kpis' },
          kpi('Deve ao todo', brl(devendo.reduce((s, d) => s + d.saldo, 0)), { classe: 'ruim', acao: () => ir('dividas') }),
          kpi('Parcelas/mês', brl(plano.parcelas), { acao: () => ir('dividas') }),
          kpi('Juros/mês', brl(devendo.reduce((s, d) => s + jurosDoMes(d.saldo, d.jurosMes), 0)), { sub: 'o que a dívida cresce', acao: () => ir('dividas') }))
        : lista([], 'Nenhuma dívida cadastrada. Se tiver alguma, coloque: o app monta um plano para sair dela.'),

      cats.length ? secao('📊 Para onde foi o dinheiro') : null,
      cats.length ? h('div', { class: 'cartao' }, ...cats.map(([id, v]) => {
        const c = categoria('saida', id);
        return h('div', { style: 'margin:6px 0' },
          h('div', { class: 'linha-valor', style: 'border:0;padding:0' }, h('span', {}, `${c.ico} ${c.nome}`), h('strong', {}, brl(v))),
          h('div', { class: 'barra-cat', style: `width:${Math.max(2, Math.round(v / maiorCat * 100))}%` }));
      })) : null,

      secao('🧾 Lançamentos do mês', { texto: 'Ver todos', acao: () => ir('movimentos/' + mes) }),
      lista(doMes.slice(0, 6).map(itemMovimento), 'Nenhum lançamento neste mês.'),

      h('div', { class: 'cartao' },
        h('h3', {}, '📚 Aprenda a organizar o dinheiro'),
        h('p', { class: 'pequeno' }, 'Como separar o dinheiro da empresa do seu, quanto tirar por mês, como sair das dívidas.'),
        botao('📚', 'Abrir o guia', () => ir('aprender'), 'btn-pequeno'))
    ]
  });
}

export function itemMovimento(m) {
  const c = m.tipo === 'retirada' ? { ico: '↪️', nome: 'Empresa → você' } : categoria(m.tipo, m.categoria);
  const sinal = m.tipo === 'entrada' ? '+ ' : m.tipo === 'retirada' ? '' : '− ';
  return itemLista({
    ico: c.ico,
    titulo: m.descricao || c.nome,
    sub: `${dataBR(m.data)} · ${m.tipo === 'retirada' ? 'PJ → PF' : NOME_CONTA[m.conta]}`,
    valor: sinal + brl(m.valor),
    classeValor: m.tipo === 'entrada' ? 'valor-pos' : m.tipo === 'saida' ? 'valor-neg' : '',
    acao: () => ir('movimento/' + m.id)
  });
}

// ---------- todos os lançamentos do mês ----------

export async function mostrarMovimentos([mesParam, filtroParam]) {
  const mes = /^\d{4}-\d{2}$/.test(mesParam || '') ? mesParam : hojeISO().slice(0, 7);
  const filtro = filtroParam || 'todos';
  const [movimentos, recebimentos] = await Promise.all([listarMovimentos(), listarRecebimentos()]);
  const itens = [
    ...movimentos.filter(m => (m.data || '').startsWith(mes)).map(m => ({ data: m.data, lado: m.tipo === 'retirada' ? 'ambos' : m.conta, el: itemMovimento(m) })),
    ...recebimentos.filter(r => r.situacao === 'recebido' && (r.data || '').startsWith(mes)).map(r => ({
      data: r.data, lado: 'pj',
      el: itemLista({ ico: '💰', titulo: r.descricao, sub: `${dataBR(r.data)} · Cliente → PJ`, valor: '+ ' + brl(r.valor), classeValor: 'valor-pos', acao: () => ir('recebimento/' + r.id) })
    }))
  ].filter(x => filtro === 'todos' || x.lado === filtro || x.lado === 'ambos').sort((a, b) => b.data.localeCompare(a.data));

  montarTela({
    titulo: 'Lançamentos',
    ajuda: 'financas',
    corpo: [
      navMes(mes, (m) => ir(`movimentos/${m}/${filtro}`)),
      segmento([{ valor: 'todos', texto: 'Tudo' }, { valor: 'pf', texto: 'Pessoal (PF)' }, { valor: 'pj', texto: 'Empresa (PJ)' }], filtro, (v) => ir(`movimentos/${mes}/${v}`)),
      lista(itens.map(x => x.el), 'Nenhum lançamento neste mês.'),
      h('div', { class: 'atalhos' },
        botao('➖', 'Gasto', () => ir('movimento/novo/saida')),
        botao('➕', 'Entrada', () => ir('movimento/novo/entrada')))
    ],
    voltar: { acao: () => ir('financas/' + mes) }
  });
}

// ---------- um lançamento ----------

/** Categorias de gasto que costumam ser da obra (transporte e outros, mesmo pagos da conta pessoal). */
const CATS_DE_OBRA = ['material', 'ajudante', 'combustivel', 'ferramentas', 'transporte', 'outros'];
/** Gasto que pode ser de uma obra: esses e tudo o mais que sai da empresa, menos o DAS. */
const podeSerDeObra = (m) => m.tipo === 'saida' && m.categoria !== 'das' && (m.conta === 'pj' || CATS_DE_OBRA.includes(m.categoria));

/** Obras para escolher no gasto: as que estão andando e as 4 últimas terminadas (e a que já estava escolhida). */
async function obrasParaGasto(escolhida) {
  const [orcs, clientes] = await Promise.all([listarOrcamentos(), listarClientes()]);
  const nome = (o) => clientes.find(c => c.id === o.clienteId)?.nome || `Orçamento Nº ${o.numero}`;
  const quando = (o) => o.etapas.map(e => e.cobradaEm || '').sort().at(-1) || '';
  const terminadas = orcs.filter(o => o.situacao === 'concluido').sort((a, b) => quando(b).localeCompare(quando(a)));
  const l = [...orcs.filter(o => ['andamento', 'aprovado'].includes(o.situacao)), ...terminadas.slice(0, 4)];
  const atual = escolhida && !l.some(o => o.id === escolhida) && orcs.find(o => o.id === escolhida);
  return (atual ? [...l, atual] : l).map(o => ({ valor: o.id, texto: nome(o) }));
}

export async function mostrarMovimento([id, tipoNovo, orcId]) {
  const novo = id === 'novo';
  const m = novo ? novoMovimento({ tipo: ['saida', 'entrada', 'retirada'].includes(tipoNovo) ? tipoNovo : 'saida' }) : await lerMovimento(id);
  if (!m) { ir('financas'); return; }
  if (novo && m.tipo === 'saida') m.categoria = 'mercado';
  const daObra = novo && !!orcId;   // aberto pela obra: só mostra o que é de obra
  if (daObra) Object.assign(m, { categoria: 'material', conta: 'pj', orcamentoId: orcId });
  const obras = await obrasParaGasto(m.orcamentoId);
  if (!obras.some(o => o.valor === m.orcamentoId)) delete m.orcamentoId;   // o orçamento foi apagado
  const dividas = (await listarDividas()).filter(d => d.saldo > 0 || d.id === m.dividaId);
  const caixa = h('div');
  const erroEl = h('p', { class: 'erro' });

  const desenhar = () => {
    const cats = m.tipo === 'retirada' ? [] : daObra ? CATS_DE_OBRA.map(c => categoria('saida', c)) : CATEGORIAS[m.tipo];
    caixa.replaceChildren(...[
      daObra ? null : segmento([{ valor: 'saida', texto: '➖ Gasto' }, { valor: 'entrada', texto: '➕ Entrada' }, { valor: 'retirada', texto: '↪️ PJ → PF' }], m.tipo, (v) => {
        m.tipo = v; m.categoria = v === 'saida' ? 'mercado' : v === 'entrada' ? 'bico' : ''; m.conta = 'pf'; desenhar();
      }),
      m.tipo === 'retirada'
        ? h('div', { class: 'aviso info' }, h('p', {}, 'É o dinheiro que você passa da conta da empresa (PJ) para a sua conta (PF). É o seu "salário". Para o MEI, isso não paga imposto (até o limite do lucro isento).'))
        : null,
      campoDinheiro({ rotulo: 'Valor', valor: m.valor, aoMudar: (v) => { m.valor = v; } }),
      cats.length ? h('p', { class: 'rotulo' }, m.tipo === 'saida' ? 'Com o quê?' : 'De onde veio?') : null,
      cats.length ? escolha(cats.map(c => ({ valor: c.id, texto: c.nome, ico: c.ico })), m.categoria, (v) => {
        m.categoria = v; if (!daObra) m.conta = categoria(m.tipo, v).conta; desenhar();
      }) : null,
      m.tipo !== 'retirada' ? h('p', { class: 'rotulo' }, m.tipo === 'entrada' ? 'Entrou em qual conta?' : 'Saiu de qual conta?') : null,
      m.tipo !== 'retirada' ? segmento([{ valor: 'pf', texto: '🏠 Pessoal (PF)' }, { valor: 'pj', texto: '🏢 Empresa (PJ)' }], m.conta, (v) => { m.conta = v; desenhar(); }) : null,
      m.tipo === 'entrada' && m.conta === 'pj'
        ? h('p', { class: 'pequeno' }, 'Dinheiro de cliente se lança em Recebidos (assim conta no limite do MEI e no relatório). Aqui é só para outras entradas da empresa.')
        : null,
      m.tipo === 'saida' && m.categoria === 'dividas' && dividas.length
        ? h('div', {}, h('p', { class: 'rotulo' }, 'Qual dívida?'),
          escolha([{ valor: '', texto: 'Nenhuma' }, ...dividas.map(d => ({ valor: d.id, texto: d.credor || 'sem nome' }))], m.dividaId || '', (v) => { m.dividaId = v || undefined; }),
          novo ? h('p', { class: 'pequeno' }, 'O valor pago sai do saldo da dívida.') : null)
        : null,
      podeSerDeObra(m) && obras.length
        ? h('div', {}, h('p', { class: 'rotulo' }, 'É de qual obra?'),
          escolha([...obras, { valor: '', texto: 'Nenhuma' }], m.orcamentoId || '', (v) => { m.orcamentoId = v || undefined; }),
          h('p', { class: 'pequeno' }, 'O app desconta do que a obra rende.'))
        : null,
      campoData({ rotulo: 'Data', valor: m.data, aoMudar: (v) => { m.data = v; } }),
      campoTexto({ rotulo: 'Descrição (opcional)', valor: m.descricao, aoMudar: (v) => { m.descricao = v; } }),
      erroEl,
      novo ? null : botao('🗑️', 'Apagar lançamento', async () => {
        if (!await confirmar('Apagar este lançamento?', { sim: 'Sim, apagar', icoSim: '🗑️', perigo: true })) return;
        await apagarMovimento(m.id); recado('Apagado', 2000); history.back();
      }, 'btn-perigo')].filter(Boolean));
  };
  desenhar();

  const salvar = async () => {
    if (!m.valor) { erroEl.textContent = 'Coloque o valor.'; return; }
    if (!m.data) { erroEl.textContent = 'Coloque a data.'; return; }
    if (m.tipo === 'retirada') { m.conta = 'pf'; m.categoria = 'retirada'; }
    if (!podeSerDeObra(m)) delete m.orcamentoId;
    if (novo && m.dividaId) {
      const d = await lerDivida(m.dividaId);
      if (d) { d.saldo = Math.max(0, d.saldo - m.valor); await salvarDivida(d); }
    }
    await salvarMovimento(m);
    recado('✔ Salvo', 1800);
    history.length > 1 ? history.back() : ir('financas');
  };

  montarTela({
    titulo: daObra ? 'Gasto da obra' : novo ? (m.tipo === 'entrada' ? 'Nova entrada' : m.tipo === 'retirada' ? 'Empresa → você' : 'Novo gasto') : 'Lançamento',
    ajuda: 'movimento',
    corpo: [caixa],
    voltar: { acao: () => history.back() },
    proximo: { ico: '✔', texto: 'Salvar', acao: salvar }
  });
}

// ---------- salário (PJ → PF) ----------

export async function mostrarRetirada() {
  const hoje = hojeISO();
  const [recebimentos, movimentos, meta] = await Promise.all([listarRecebimentos(), listarMovimentos(), lerMeta('financas')]);
  // últimos 6 meses fechados
  const meses = Array.from({ length: 6 }, (_, i) => somarMes(hoje.slice(0, 7), -(i + 1)));
  const recebidoPorMes = meses.map(m => resumoMes({ mes: m, recebimentos, movimentos }).pj.entrou);
  const gastosPJ = meses.slice(0, 3).map(m => movimentos.filter(x => x.conta === 'pj' && x.tipo === 'saida' && x.categoria !== 'das' && (x.data || '').startsWith(m)).reduce((s, x) => s + x.valor, 0));
  const gastosPJMes = Math.round(gastosPJ.reduce((s, v) => s + v, 0) / 3);
  const das = dasMensal(regras());
  const sug = sugestaoRetirada({ recebidoPorMes, gastosPJMes, das });
  let salario = meta.salario || sug.valor;
  let dia = meta.diaSalario || 5;

  montarTela({
    titulo: 'Meu salário',
    ajuda: 'retirada',
    corpo: [
      h('p', { class: 'instrucao' }, 'O jeito mais fácil de não se perder: todo mês, no mesmo dia, passe um valor fixo da conta da empresa para a sua conta. O resto fica na empresa para o DAS, os gastos da obra e os meses fracos.'),
      h('div', { class: 'cartao' },
        h('h3', {}, 'Como o app chegou na sugestão'),
        h('div', { class: 'linha-valor' }, h('span', {}, 'Média recebida (últimos 6 meses com trabalho)'), h('strong', {}, brl(sug.media))),
        h('div', { class: 'linha-valor' }, h('span', {}, 'DAS'), h('strong', {}, '− ' + brl(das))),
        h('div', { class: 'linha-valor' }, h('span', {}, 'Gastos da empresa (média)'), h('strong', {}, '− ' + brl(gastosPJMes))),
        h('div', { class: 'linha-valor' }, h('span', {}, 'Reserva para mês fraco (15%)'), h('strong', {}, '− ' + brl(sug.reservaMes || 0))),
        h('div', { class: 'linha-valor' }, h('strong', {}, 'Salário sugerido'), h('strong', { class: 'destaque valor-pos' }, brl(sug.valor))),
        sug.poucosDados ? h('p', { class: 'pequeno' }, 'Ainda tem poucos meses lançados. A sugestão melhora com o tempo.') : null),
      h('div', { class: 'cartao' },
        h('h3', {}, 'Seu salário'),
        campoDinheiro({ rotulo: 'Quanto passar por mês', valor: salario, dica: 'Pode ser menos que a sugestão. Mais que isso, falta dinheiro na empresa.', aoMudar: (v) => { salario = v; } }),
        campoTexto({ rotulo: 'Em que dia do mês', valor: String(dia), teclado: 'numeric', aoMudar: (v) => { dia = Math.min(28, Math.max(1, parseInt(v, 10) || 5)); } }),
        botao('💾', 'Guardar meu salário', async () => { await salvarMeta('financas', { salario, diaSalario: dia }); recado('✔ Salário guardado', 2000); ir('financas'); }, 'btn-principal'),
        botao('↪️', 'Já passei o deste mês', async () => {
          await salvarMeta('financas', { salario, diaSalario: dia });
          await salvarMovimento(novoMovimento({ tipo: 'retirada', conta: 'pf', categoria: 'retirada', valor: salario, descricao: 'Salário do mês' }));
          recado('✔ Lançado', 2000); ir('financas');
        })),
      h('details', { class: 'cartao' },
        h('summary', {}, '🤔 Por que não usar o dinheiro direto da conta da empresa?'),
        h('p', {}, 'Porque misturando você não sabe se a obra deu lucro, gasta o dinheiro do DAS sem perceber e, nos meses sem serviço, fica sem nada.'),
        h('p', {}, 'Com salário fixo, a conta da casa fica previsível e o que sobra na empresa vira a reserva dos meses fracos.'))
    ],
    voltar: { acao: () => ir('financas') }
  });
}
