// recebimentos.js — "Dinheiro recebido" (#/recebimentos[/<ano>]): a receber, recebido por mês,
// "Recebi" (tudo ou só uma parte), "Desfazer", serviço sem orçamento, relatório do mês,
// e "Receber recibo do parceiro" (importa o .txt mandado pelo app do responsável pela obra).
// Só conta no limite do MEI o que está "recebido" (no dia em que recebeu).
import { h, botao, montarTela, confirmar, recado, ir, selo, campoDinheiro, perguntarOpcoes, itemLista, lista as caixaLista, secao, kpi, abasDinheiro } from '../ui.js';
import { listarRecebimentos, salvarRecebimento, apagarRecebimento, novoRecebimento, FORMAS_PAGAMENTO, regras, lerPerfil, listarOrcamentos, listarClientes } from '../dados.js';
import { precisaNota } from '../obrigacoes.js';
import { separarParcela, recebidoPorMes } from '../calculos.js';
import { brl, dataBR, hojeISO, nomeMes } from '../formato.js';
import { lerRecibo } from '../documentos.js';
import { lerArquivoTexto } from '../compartilhar.js';
import { perguntarRecebimento } from './orcamentos.js';
import { abrirPix } from './pix.js';

async function importarRecibo(arquivo) {
  let texto;
  try { texto = await lerArquivoTexto(arquivo); } catch { recado('Não consegui abrir esse arquivo. Tente de novo.', 4000); return false; }
  const r = lerRecibo(texto);
  if (!r) { recado('Esse arquivo não é um recibo de etapa. Escolha o arquivo "Recibo_etapa…" que o parceiro mandou.', 5000); return false; }
  const existentes = await listarRecebimentos();
  if (existentes.some(x => x.reciboId === r.reciboId)) { recado('Esse recibo já foi lançado antes.', 4000); return false; }
  const ok = await confirmar(
    `Recibo de ${r.responsavel.nome}: etapa "${r.etapa}" da obra de ${r.cliente.nome}. ${r.dias.length} ${r.dias.length === 1 ? 'dia' : 'dias'} × ${brl(r.diaria)}${r.ajudante ? ` + ajudante ${brl(r.ajudante)}` : ''} = ${brl(r.valor)}. Lançar em "a receber"?`,
    { sim: 'Sim, lançar' });
  if (!ok) return false;
  await salvarRecebimento(novoRecebimento({
    descricao: `Etapa ${r.etapa} — obra de ${r.cliente.nome} (com ${r.responsavel.nome})`,
    valor: r.valor,
    tomador: { nome: r.cliente.nome, cpf: r.cliente.cpf },
    origem: 'recibo-parceiro', reciboId: r.reciboId,
    detalhe: { dias: r.dias, diaria: r.diaria, responsavel: r.responsavel, orcamentoNumero: r.orcamentoNumero }
  }));
  recado('✔ Recibo lançado em "a receber"', 3000);
  return true;
}

/** "Recebi": pergunta se foi tudo ou uma parte, depois forma e data. Devolve true se gravou. */
export async function marcarRecebido(r) {
  const quanto = await perguntarOpcoes(`O cliente pagou os ${brl(r.valor)} todos?`, [
    { ico: '✅', texto: 'Sim, recebi tudo', valor: 'tudo', classe: 'btn-principal' },
    { ico: '➗', texto: 'Recebi só uma parte', valor: 'parte' }
  ]);
  if (!quanto) return false;
  let parcela = null;
  if (quanto === 'parte') {
    const campo = campoDinheiro({ rotulo: 'Quanto recebeu agora?', dica: `Falta receber ${brl(r.valor)} ao todo.` });
    const ok = await perguntarOpcoes('Recebeu só uma parte', [{ ico: '✔', texto: 'Continuar', valor: true, classe: 'btn-principal' }], [campo]);
    if (!ok) return false;
    parcela = separarParcela(r.valor, campo.valor());
    if (!parcela) {
      recado(campo.valor() >= r.valor ? 'Esse valor é o total. Escolha "recebi tudo".' : 'Coloque quanto recebeu.', 4000);
      return false;
    }
  }
  const resp = await perguntarRecebimento(`Como recebeu ${brl(parcela ? parcela.recebido : r.valor)}?`);
  if (!resp) return false;
  if (parcela) {
    // a parte recebida vira um recebimento novo; o que falta continua a receber
    const { id, criadoEm, ...resto } = r;
    await salvarRecebimento(novoRecebimento({ ...resto, valor: parcela.recebido, situacao: 'recebido', data: resp.data, forma: resp.forma, parcial: true, reciboId: null }));
    r.valor = parcela.resta;
  } else {
    Object.assign(r, { situacao: 'recebido', data: resp.data, forma: resp.forma });
  }
  await salvarRecebimento(r);
  recado(parcela ? `✔ Recebido ${brl(parcela.recebido)}. Falta ${brl(parcela.resta)}.` : '✔ Recebido', 3000);
  return true;
}

/** "Desfazer": volta para a receber; se a etapa ainda tem um resto a receber, junta com ele. */
export async function desfazer(r, lista) {
  if (!await confirmar(`Voltar "${r.descricao}" (${brl(r.valor)}) para "a receber"?`, { sim: 'Sim, voltar' })) return false;
  const irmao = r.orcamentoId && r.etapaId && lista.find(x => x !== r && x.situacao === 'a-receber' && x.orcamentoId === r.orcamentoId && x.etapaId === r.etapaId);
  if (irmao) {
    irmao.valor += r.valor;
    await salvarRecebimento(irmao);
    await apagarRecebimento(r.id);
  } else {
    Object.assign(r, { situacao: 'a-receber', data: null, forma: null });
    await salvarRecebimento(r);
  }
  return true;
}

/** Mostra o QR Code e o código Pix de um valor a receber. */
async function cobrarComPix(r) {
  const [perfil, orcs, clientes] = await Promise.all([lerPerfil(), listarOrcamentos(), listarClientes()]);
  const orc = orcs.find(o => o.id === r.orcamentoId);
  abrirPix({ pessoa: perfil, valor: r.valor, id: orc ? `ORC${orc.numero}` : '', telefone: clientes.find(c => c.id === orc?.clienteId)?.telefone });
}

export async function mostrar([anoParam]) {
  const lista = await listarRecebimentos();
  const anoAtual = Number(hojeISO().slice(0, 4));
  const ano = Number(anoParam) || anoAtual;
  const aReceber = lista.filter(r => r.situacao === 'a-receber');
  const recebidos = lista.filter(r => r.situacao === 'recebido' && (r.data || '').startsWith(String(ano)))
    .sort((a, b) => (b.data || '').localeCompare(a.data || ''));
  const recarregar = () => mostrar([anoParam]);

  const arquivo = h('input', { type: 'file', accept: '.txt,.json,text/plain,application/json', hidden: true });
  arquivo.addEventListener('change', async () => {
    const f = arquivo.files[0];
    arquivo.value = '';
    if (f && await importarRecibo(f)) recarregar();
  });

  const seloNota = (r) => r.notaEmitida
    ? selo(`🧾 Nota ${r.numeroNota || 'emitida'}`, 'nota-ok')
    : precisaNota(r, regras) ? selo('🧾 Falta a nota', 'nota-falta') : null;

  const cartaoAReceber = (r) => h('div', { class: 'cartao' },
    h('div', { class: 'linha-valor' }, h('span', {}, r.descricao), h('strong', {}, brl(r.valor))),
    r.origem === 'recibo-parceiro' ? h('p', { class: 'pequeno' }, '🤝 Veio do recibo do parceiro') : null,
    h('div', { class: 'linha-acoes' },
      botao('✔', 'Recebi', async () => { if (await marcarRecebido(r)) recarregar(); }, 'btn-principal'),
      botao('💵', 'Cobrar com Pix', () => cobrarComPix(r))),
    r.origem === 'recibo-parceiro'
      ? botao('🗑️', 'Apagar (o responsável pediu)', async () => {
        if (await confirmar(`Apagar "${r.descricao}" de ${brl(r.valor)}? Use só se o responsável pela obra pediu (ele vai mandar um recibo novo).`, { sim: 'Sim, apagar', icoSim: '🗑️', perigo: true })) {
          await apagarRecebimento(r.id); recarregar();
        }
      }, 'btn-perigo')
      : null);

  // uma linha por recebimento; mudar, desfazer e nota ficam dentro dele
  const linhaRecebido = (r) => {
    const [ico, ...forma] = (FORMAS_PAGAMENTO[r.forma] || '💰').split(' ');
    return itemLista({
      ico, titulo: r.descricao, sub: [dataBR(r.data), forma.join(' ')].filter(Boolean).join(' · '),
      extra: seloNota(r), valor: brl(r.valor), acao: () => ir('recebimento/' + r.id)
    });
  };

  // recebidos agrupados por mês, com o total de cada mês
  const porMes = recebidoPorMes(lista, ano);
  const blocosMes = [];
  for (let m = 12; m >= 1; m--) {
    const doMes = recebidos.filter(r => Number(r.data.slice(5, 7)) === m);
    if (!doMes.length) continue;
    const nome = nomeMes(m);
    blocosMes.push(h('div', { class: 'linha-valor mes-titulo' },
      h('strong', {}, nome.charAt(0).toUpperCase() + nome.slice(1)), h('strong', {}, brl(porMes[m - 1]))),
      caixaLista(doMes.map(linhaRecebido)));
  }

  const somaAReceber = aReceber.reduce((s, r) => s + r.valor, 0);
  const somaAno = porMes.reduce((s, v) => s + v, 0);
  // abre no mês passado (é o relatório que precisa ser feito agora)
  const mesPassado = new Date(Date.UTC(anoAtual, Number(hojeISO().slice(5, 7)) - 2, 1)).toISOString().slice(0, 7);
  const mesRelatorio = ano === anoAtual ? mesPassado : `${ano}-12`;

  montarTela({
    titulo: 'Dinheiro',
    ajuda: 'recebimentos',
    corpo: [
      abasDinheiro('recebimentos'),
      h('div', { class: 'kpis' }, kpi('Falta receber', brl(somaAReceber)), kpi(`Recebido em ${ano}`, brl(somaAno), { classe: 'bom' })),
      secao('A receber'),
      aReceber.length ? null : h('p', { class: 'pequeno' }, 'Nada a receber agora. Quando cobrar uma etapa, ela aparece aqui.'),
      ...aReceber.map(cartaoAReceber),
      h('div', { class: 'escolhas' },
        botao('➕', 'Recebi de um serviço sem orçamento', () => ir('recebimento/novo')),
        botao('📊', 'Relatório do mês', () => ir('relatorio/' + mesRelatorio)),
        botao('📥', 'Receber recibo do parceiro', () => arquivo.click())),
      h('p', { class: 'pequeno' }, 'Recibo do parceiro: quando você trabalha na obra de outra pessoa, ela manda um arquivo "Recibo_etapa…" pelo WhatsApp. Baixe o arquivo e escolha ele aqui.'),
      arquivo,
      h('div', { class: 'cal-mes' },
        botao('◀', String(ano - 1), () => ir('recebimentos/' + (ano - 1)), 'btn-pequeno'),
        h('h2', {}, `Recebido em ${ano}`),
        ano < anoAtual ? botao('▶', String(ano + 1), () => ir('recebimentos/' + (ano + 1)), 'btn-pequeno') : h('span')),
      recebidos.length
        ? h('p', { class: 'pequeno' }, 'Toque num recebimento para ver, mudar, desfazer ou cuidar da nota fiscal.')
        : h('p', { class: 'pequeno' }, `Nada recebido em ${ano}.`),
      ...blocosMes
    ],
    voltar: { acao: () => ir('inicio') }
  });
}
