// recebimento.js — ver/mudar um recebimento (#/recebimento/<id>) ou lançar um serviço sem orçamento (#/recebimento/novo).
// Campos: o que foi feito, valor, dia, forma, cliente (tomador) e nota fiscal (emitida + número).
// Valor só muda nos lançados à mão: os que vieram de etapa ou de recibo seguem a cobrança.
import { h, botao, montarTela, campoTexto, campoDinheiro, confirmar, recado, ir } from '../ui.js';
import { lerRecebimento, listarRecebimentos, salvarRecebimento, apagarRecebimento, novoRecebimento, listarClientes, FORMAS_PAGAMENTO, regras } from '../dados.js';
import { brl, hojeISO, mascaraCPF } from '../formato.js';
import { precisaNota } from '../obrigacoes.js';
import { chaveNome } from '../clientes.js';
import { desfazer } from './recebimentos.js';
import { mandarRecibo, depoisDeReceber } from './recibo.js';

export async function mostrar([id]) {
  const novo = id === 'novo';
  const r = novo
    ? novoRecebimento({ situacao: 'recebido', data: hojeISO(), forma: 'pix', descricao: '' })
    : await lerRecebimento(id);
  if (!r) { recado('Esse recebimento não existe mais.', 3000); ir('recebimentos'); return; }
  const manual = !r.orcamentoId && r.origem !== 'recibo-parceiro';
  const erroEl = h('p', { class: 'erro', role: 'alert' });
  const mostrarErro = (msg) => { erroEl.textContent = msg; erroEl.scrollIntoView({ block: 'center', behavior: 'smooth' }); };
  const clientes = manual ? (await listarClientes()).filter(c => c.nome) : [];

  const data = campoTexto({ rotulo: 'Dia que recebeu', tipo: 'date', valor: r.data || '', aoMudar: (v) => { r.data = v; } });
  data.input.max = hojeISO();

  const formas = h('div', { class: 'grade-opcoes' });
  const desenharFormas = () => formas.replaceChildren(...[...Object.entries(FORMAS_PAGAMENTO).map(([v, t]) =>
    botao(r.forma === v ? '✅' : t.split(' ')[0], t.split(' ').slice(1).join(' '), () => { r.forma = v; desenharFormas(); }, r.forma === v ? 'btn-principal' : ''))].filter(Boolean));
  desenharFormas();

  const nota = h('div');
  const desenharNota = () => nota.replaceChildren(...[
    h('p', { class: 'pequeno' }, 'Cliente pessoa física (CPF) só precisa de nota se pedir. Empresa (CNPJ): sempre.'),
    h('div', { class: 'segmento' },
      h('button', { type: 'button', 'aria-pressed': String(!r.pedeNota && !r.notaEmitida), onClick: () => { r.pedeNota = false; r.notaEmitida = false; desenharNota(); } }, '🙅 Não pediu nota'),
      h('button', { type: 'button', 'aria-pressed': String(!!r.pedeNota || !!r.notaEmitida), onClick: () => { r.pedeNota = true; r.notaDispensada = false; desenharNota(); } }, '🧾 Pediu nota')),
    !(r.pedeNota || r.notaEmitida) ? null : h('div', { class: 'escolhas' },
      botao(r.notaEmitida ? '✅' : '🧾', 'Sim, já emiti', () => { r.notaEmitida = true; desenharNota(); nota.querySelector('input')?.focus(); }, r.notaEmitida ? 'btn-principal' : ''),
      botao(!r.notaEmitida ? '✅' : '⏳', 'Ainda não emiti', () => { r.notaEmitida = false; desenharNota(); }, !r.notaEmitida ? 'btn-principal' : '')),
    r.notaEmitida ? campoTexto({ rotulo: 'Número da nota', teclado: 'numeric', valor: r.numeroNota, aoMudar: (v) => { r.numeroNota = v.trim(); } }) : null].filter(Boolean));
  desenharNota();

  const validar = () => {
    if ((r.descricao || '').trim().length < 2) return 'Escreva o que foi feito.';
    if (!(r.valor > 0)) return 'Coloque o valor recebido.';
    if (r.situacao === 'recebido' && !r.data) return 'Coloque o dia que recebeu.';
    if (r.data && r.data > hojeISO()) return 'O dia não pode ser no futuro.';
    return null;
  };
  const salvar = async () => {
    const erro = validar();
    if (erro) { mostrarErro(erro); return; }
    r.descricao = r.descricao.trim();
    const c = r.clienteId && clientes.find(x => x.id === r.clienteId && chaveNome(x.nome) === chaveNome(r.tomador.nome));
    if (c) r.tomador.nome = c.nome;   // do jeito que está no cadastro
    await salvarRecebimento(r);
    if (novo) depoisDeReceber(r);
    else recado('✔ Guardado');
    ir('recebimentos');
  };

  // quem pagou: se é um cliente cadastrado, o pagamento aparece na ficha dele
  const cpf = campoTexto({
    rotulo: 'CPF do cliente', dica: 'Opcional.', teclado: 'numeric', valor: mascaraCPF(r.tomador?.cpf || ''),
    aoMudar: (v, input) => { input.value = mascaraCPF(v); r.tomador = { ...r.tomador, cpf: input.value }; }
  });
  const nome = campoTexto({
    rotulo: 'Nome do cliente', valor: r.tomador?.nome || '',
    aoMudar: (v) => {
      r.tomador = { ...r.tomador, nome: v };
      if (!manual) return;
      const c = clientes.find(x => chaveNome(x.nome) === chaveNome(v));
      if (c) r.clienteId = c.id; else delete r.clienteId;
      if (c?.cpf && !r.tomador.cpf) { r.tomador.cpf = c.cpf; cpf.input.value = c.cpf; }
    }
  });
  if (clientes.length) nome.input.setAttribute('list', 'nomes-clientes');

  // volta para "a receber" a partir do que está gravado (ignora o que foi digitado e não salvo)
  const desfazerBtn = !novo && r.situacao === 'recebido'
    ? botao('↩️', 'Desfazer: voltar para "a receber"', async () => {
      const lista = await listarRecebimentos();
      const gravado = lista.find(x => x.id === r.id);
      if (gravado && await desfazer(gravado, lista)) { recado('✔ Voltou para "a receber"'); ir('recebimentos'); }
    })
    : null;

  const apagarBtn = !novo && (manual || r.origem === 'recibo-parceiro')
    ? botao('🗑️', 'Apagar este recebimento', async () => {
      if (await confirmar(`Apagar "${r.descricao}" de ${brl(r.valor)}? Ele sai do limite do MEI e do relatório.`, { sim: 'Sim, apagar', icoSim: '🗑️', perigo: true })) {
        await apagarRecebimento(r.id); recado('Recebimento apagado'); ir('recebimentos');
      }
    }, 'btn-perigo')
    : null;

  montarTela({
    titulo: novo ? 'Serviço sem orçamento' : 'Recebimento',
    ajuda: 'recebimento',
    corpo: [
      h('h2', {}, novo ? 'Recebi de um serviço sem orçamento' : (r.situacao === 'recebido' ? 'Dinheiro recebido' : 'Dinheiro a receber')),
      !novo && r.situacao === 'recebido' ? botao('📄', 'Mandar recibo para o cliente', () => { const erro = validar(); if (erro) mostrarErro(erro); else mandarRecibo(r); }) : null,
      novo ? h('p', { class: 'instrucao' }, 'Para servicinho rápido que você não fez orçamento no app. Entra no limite do MEI e no relatório do mês.') : null,
      campoTexto({ rotulo: 'O que foi feito', valor: r.descricao, placeholder: 'Ex.: Conserto de calçada', aoMudar: (v) => { r.descricao = v; } }),
      manual
        ? campoDinheiro({ rotulo: 'Valor recebido', valor: r.valor, aoMudar: (v) => { r.valor = v; } })
        : h('div', { class: 'cartao' }, h('div', { class: 'linha-valor' }, h('span', {}, 'Valor'), h('strong', { class: 'destaque' }, brl(r.valor))),
          h('p', { class: 'pequeno' }, r.origem === 'recibo-parceiro' ? 'Valor do recibo do parceiro.' : 'Valor da cobrança da etapa. Para mudar, use "Desfazer" e destrave a etapa.')),
      r.situacao === 'recebido' ? data : null,
      r.situacao === 'recebido' ? h('p', { class: 'rotulo' }, 'Como recebeu') : null,
      r.situacao === 'recebido' ? formas : null,
      h('h3', {}, '👤 Cliente (para o recibo e a nota fiscal)'),
      nome,
      clientes.length ? h('datalist', { id: 'nomes-clientes' }, ...clientes.map(c => h('option', { value: c.nome }))) : null,
      cpf,
      h('h3', {}, '🧾 Nota fiscal'),
      nota,
      erroEl,
      !novo && r.situacao === 'recebido' && !r.notaEmitida && (r.pedeNota || precisaNota(r, regras)) ? botao('🧾', 'Ver como emitir a nota', () => ir('nota/' + r.id)) : null,
      desfazerBtn,
      apagarBtn
    ],
    voltar: { acao: () => (novo ? ir('recebimentos') : salvar()) },
    proximo: { ico: '✔', texto: novo ? 'Lançar' : 'Pronto', acao: salvar }
  });
}
