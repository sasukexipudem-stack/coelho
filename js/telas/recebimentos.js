// recebimentos.js — "Dinheiro recebido" (#/recebimentos): a receber, recebido no ano, "Recebi",
// e "Receber recibo do parceiro" (importa o .txt mandado pelo app do responsável pela obra).
// Só conta no limite do MEI o que está "recebido" (no dia em que recebeu).
import { h, botao, montarTela, confirmar, recado, ir, selo } from '../ui.js';
import { listarRecebimentos, salvarRecebimento, apagarRecebimento, novoRecebimento, FORMAS_PAGAMENTO } from '../dados.js';
import { brl, dataBR, hojeISO } from '../formato.js';
import { lerRecibo } from '../documentos.js';
import { lerArquivoTexto } from '../compartilhar.js';
import { perguntarRecebimento } from './orcamentos.js';

async function importarRecibo(arquivo) {
  let texto;
  try { texto = await lerArquivoTexto(arquivo); } catch { recado('Não consegui abrir esse arquivo. Tente de novo.', 4000); return false; }
  const r = lerRecibo(texto);
  if (!r) { recado('Esse arquivo não é um recibo de etapa. Escolha o arquivo "Recibo_etapa…" que o parceiro mandou.', 5000); return false; }
  const existentes = await listarRecebimentos();
  if (existentes.some(x => x.reciboId === r.reciboId)) { recado('Esse recibo já foi lançado antes.', 4000); return false; }
  const ok = await confirmar(
    `Recibo de ${r.responsavel.nome}: etapa "${r.etapa}" da obra de ${r.cliente.nome}. ${r.dias.length} ${r.dias.length === 1 ? 'dia' : 'dias'} × ${brl(r.diaria)} = ${brl(r.valor)}. Lançar em "a receber"?`,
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

export async function mostrar() {
  const lista = await listarRecebimentos();
  const ano = hojeISO().slice(0, 4);
  const aReceber = lista.filter(r => r.situacao === 'a-receber');
  const recebidos = lista.filter(r => r.situacao === 'recebido' && (r.data || '').startsWith(ano))
    .sort((a, b) => (b.data || '').localeCompare(a.data || ''));
  const recarregar = () => mostrar();

  const arquivo = h('input', { type: 'file', accept: '.txt,.json,text/plain,application/json', hidden: true });
  arquivo.addEventListener('change', async () => {
    const f = arquivo.files[0];
    arquivo.value = '';
    if (f && await importarRecibo(f)) recarregar();
  });

  const seloNota = (r) => r.notaEmitida
    ? selo(`🧾 Nota ${r.numeroNota || 'emitida'}`, 'nota-ok')
    : selo('🧾 Falta a nota', 'nota-falta');

  const cartaoAReceber = (r) => h('div', { class: 'cartao' },
    h('div', { class: 'linha-valor' }, h('span', {}, r.descricao), h('strong', {}, brl(r.valor))),
    r.origem === 'recibo-parceiro' ? h('p', { class: 'pequeno' }, '🤝 Veio do recibo do parceiro') : null,
    botao('✅', 'Recebi este dinheiro', async () => {
      const resp = await perguntarRecebimento(`Como recebeu ${brl(r.valor)}?`);
      if (!resp) return;
      r.situacao = 'recebido'; r.data = resp.data; r.forma = resp.forma;
      await salvarRecebimento(r);
      recado('✔ Recebido'); recarregar();
    }, 'btn-principal'),
    r.origem === 'recibo-parceiro'
      ? botao('🗑️', 'Apagar (o responsável pediu)', async () => {
        if (await confirmar(`Apagar "${r.descricao}" de ${brl(r.valor)}? Use só se o responsável pela obra pediu (ele vai mandar um recibo novo).`, { sim: 'Sim, apagar', icoSim: '🗑️', perigo: true })) {
          await apagarRecebimento(r.id); recarregar();
        }
      }, 'btn-perigo')
      : null);

  const cartaoRecebido = (r) => h('div', { class: 'cartao' },
    h('div', { class: 'linha-valor' }, h('span', {}, r.descricao), h('strong', {}, brl(r.valor))),
    h('p', { class: 'pequeno' }, `${dataBR(r.data)} · ${FORMAS_PAGAMENTO[r.forma] || ''} `, seloNota(r)),
    botao('↩️', 'Desfazer (ainda não recebi)', async () => {
      if (await confirmar(`Voltar "${r.descricao}" para "a receber"?`, { sim: 'Sim, voltar' })) {
        r.situacao = 'a-receber'; r.data = null; r.forma = null;
        await salvarRecebimento(r); recarregar();
      }
    }));

  const somaAReceber = aReceber.reduce((s, r) => s + r.valor, 0);
  const somaAno = recebidos.reduce((s, r) => s + r.valor, 0);

  montarTela({
    titulo: 'Dinheiro recebido',
    ajuda: 'recebimentos',
    corpo: [
      h('div', { class: 'cartao' },
        h('div', { class: 'linha-valor' }, h('span', { 'data-falar': '' }, `Recebido em ${ano}`), h('strong', { class: 'destaque' }, brl(somaAno))),
        h('div', { class: 'linha-valor' }, h('span', { 'data-falar': '' }, 'Falta receber'), h('strong', {}, brl(somaAReceber)))),
      h('h2', {}, '⏳ A receber'),
      aReceber.length ? null : h('p', { class: 'pequeno' }, 'Nada a receber agora. Quando cobrar uma etapa, ela aparece aqui.'),
      ...aReceber.map(cartaoAReceber),
      botao('📥', 'Receber recibo do parceiro', () => arquivo.click()),
      h('p', { class: 'pequeno' }, 'Quando você trabalha na obra de outra pessoa, ela manda um arquivo "Recibo_etapa…" pelo WhatsApp. Baixe o arquivo e escolha ele aqui.'),
      arquivo,
      h('h2', {}, `✅ Recebido em ${ano}`),
      recebidos.length ? null : h('p', { class: 'pequeno' }, 'Nada recebido este ano ainda.'),
      ...recebidos.map(cartaoRecebido)
    ],
    voltar: { acao: () => ir('inicio') }
  });
}
