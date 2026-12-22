// recibo.js — recibo de pagamento para o cliente ("Recebi de…"): monta o PDF e abre o "Compartilhar".
// Também a folha que aparece logo depois de marcar um dinheiro como recebido (mandar o recibo e separar o DAS e a reserva).
// Não confundir com o recibo da etapa para o parceiro (documentos.js: reciboEtapa), que é um arquivo para o app dele.
import { h, botao, campoTexto, perguntarOpcoes, recado, abrirFolha, depoisDaTela } from '../ui.js';
import { lerPerfil, lerOrcamento, lerCliente, listarRecebimentos, salvarRecebimento } from '../dados.js';
import { brl, mascaraCPF } from '../formato.js';
import { pdfRecibo } from '../documentos.js';
import { compartilharArquivo } from '../compartilhar.js';
import { blocoSeparar } from './reserva.js';

/** Quem pagou: o que está no recebimento vale mais; o que falta vem do cadastro do cliente. */
async function quemPagou(r, orc) {
  const c = await lerCliente(orc?.clienteId || r.clienteId);
  return { nome: r.tomador?.nome || c?.nome || '', cpf: r.tomador?.cpf || c?.cpf || '', endereco: c?.endereco || '', telefone: c?.telefone || '' };
}

/** Manda o recibo de um dinheiro já recebido. Devolve true se mandou ou salvou. */
export async function mandarRecibo(r) {
  const [perfil, orc, todos] = await Promise.all([lerPerfil(), r.orcamentoId ? lerOrcamento(r.orcamentoId) : null, listarRecebimentos()]);
  const cliente = await quemPagou(r, orc);
  if (!cliente.nome.trim()) {
    // serviço sem orçamento e sem nome: o recibo precisa dizer quem pagou
    const nome = campoTexto({ rotulo: 'Nome de quem pagou' });
    const cpf = campoTexto({ rotulo: 'CPF (opcional)', teclado: 'numeric', aoMudar: (v, input) => { input.value = mascaraCPF(v); } });
    const ok = await perguntarOpcoes('Para quem é o recibo?', [{ ico: '📄', texto: 'Fazer o recibo', valor: true, classe: 'btn-principal' }], [nome, cpf]);
    if (!ok) return false;
    if (nome.input.value.trim().length < 2) { recado('Coloque o nome de quem pagou.', 3000); return false; }
    r.tomador = { nome: nome.input.value.trim(), cpf: cpf.input.value };
    Object.assign(cliente, r.tomador);
    await salvarRecebimento(r);
  }
  const daEtapa = todos.filter(x => x.id !== r.id && r.etapaId && x.orcamentoId === r.orcamentoId && x.etapaId === r.etapaId);
  const { blob, nome } = pdfRecibo({
    perfil, cliente, r, orc,
    falta: daEtapa.filter(x => x.situacao === 'a-receber').reduce((s, x) => s + x.valor, 0),
    restante: daEtapa.some(x => x.situacao === 'recebido')
  });
  const como = await compartilharArquivo(blob, nome);
  if (como === 'baixado') recado('📄 Recibo salvo na pasta Downloads', 3000);
  return como !== 'cancelado';
}

/** Folha "Recebido": abre sozinha depois que a próxima tela for desenhada. resta: o que o cliente ainda deve, quando pagou só uma parte. */
export function depoisDeReceber(r, resta = 0) {
  depoisDaTela(async () => {
    const quem = r.tomador?.nome || '';
    const separar = await blocoSeparar(r);
    abrirFolha(`✅ Recebido: ${brl(r.valor)}`, [
      h('p', { class: 'pequeno' }, [quem, r.descricao].filter(Boolean).join(' · ')),
      resta ? h('p', { class: 'valor-atencao' }, `Ainda falta receber ${brl(resta)}.`) : null,
      botao('📄', quem ? `Mandar recibo para ${quem.split(' ')[0]}` : 'Mandar recibo', () => mandarRecibo(r), 'btn-principal'),
      separar
    ]);
  });
}
