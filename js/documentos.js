// documentos.js — monta o PDF do orçamento, o PDF e a mensagem de cobrança da etapa e o recibo para o parceiro.
// Nada de divisão interna no PDF do orçamento: só etapas, serviços com quantidade e valores das etapas.
import { DocPDF, LARGURA, MARGEM } from './pdf.js';
import { brl, dataBR, hojeISO } from './formato.js';
import { valorEtapa, totalOrcamento } from './calculos.js';

const fmtNum = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 });

/** "Orcamento_Joao_da_Silva_2027-03-05.pdf" (sem acento nem espaço). */
export function nomeArquivo(prefixo, cliente, data, ext = 'pdf') {
  const limpo = String(cliente || 'cliente').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'cliente';
  return `${prefixo}_${limpo}_${data}.${ext}`;
}

/** Texto de um item para o cliente (sem preço unitário). */
export function textoItem(item) {
  if (item.tipo === 'm2') return `${item.descricao || 'Serviço'}: ${fmtNum.format(item.quantidade || 0)} ${item.unidade || 'm²'}`;
  if (item.tipo === 'diaria') return `${item.descricao || 'Diárias'}: ${item.quantidade} ${item.quantidade === 1 ? 'dia' : 'dias'}`;
  return item.descricao || 'Serviço por preço fechado';
}

function somarDias(iso, dias) {
  const [a, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(a, m - 1, d + dias));
  return dt.toISOString().slice(0, 10);
}

/** Cabeçalho com logo, nome, CNPJ, telefone e cidade; título à direita. Deixa doc.y embaixo da linha. */
function cabecalho(doc, perfil, titulo, linhasDireita) {
  const topo = MARGEM;
  let xTexto = MARGEM;
  const logo = perfil.logo ? doc.imagemJPEG(perfil.logo, MARGEM, topo, 70, 70) : null;
  if (logo) xTexto = MARGEM + logo.largura + 12;
  let y = topo + 16;
  doc.texto(xTexto, y, perfil.nome || '', { tam: 15, negrito: true });
  y += 15;
  if (perfil.cnpj) { doc.texto(xTexto, y, `CNPJ: ${perfil.cnpj}`, { tam: 10 }); y += 13; }
  const contato = [perfil.telefone && `Tel./WhatsApp: ${perfil.telefone}`, perfil.cidade].filter(Boolean).join('  ·  ');
  if (contato) { doc.texto(xTexto, y, contato, { tam: 10 }); y += 13; }

  const xd = LARGURA - MARGEM;
  let yd = topo + 16;
  doc.texto(xd, yd, titulo, { tam: 15, negrito: true, alinhar: 'dir' });
  yd += 15;
  for (const l of linhasDireita) { doc.texto(xd, yd, l, { tam: 10, alinhar: 'dir' }); yd += 13; }

  doc.y = Math.max(y, yd, logo ? topo + logo.altura + 6 : 0) + 4;
  doc.linha(MARGEM, doc.y, LARGURA - MARGEM, doc.y, { esp: 1.2 });
  doc.y += 6;
}

function titulo(doc, s) {
  doc.espaco(34);
  doc.y += 14;
  doc.paragrafo(s, { tam: 12, negrito: true });
  doc.y += 2;
}

function blocoCliente(doc, cliente, rotulo = 'Cliente') {
  doc.y += 6;
  doc.paragrafo(rotulo, { tam: 9, negrito: true, cinza: 0.4 });
  doc.paragrafo(cliente?.nome || '', { tam: 12, negrito: true });
  if (cliente?.endereco) doc.paragrafo(`Endereço da obra: ${cliente.endereco}`, { tam: 10 });
  const c = [cliente?.telefone && `Telefone: ${cliente.telefone}`, cliente?.cpf && `CPF: ${cliente.cpf}`].filter(Boolean).join('   ');
  if (c) doc.paragrafo(c, { tam: 10 });
}

/** PDF do orçamento. Devolve { blob, nome }. */
export function pdfOrcamento({ perfil, cliente, orc }) {
  const doc = new DocPDF();
  const data = (orc.enviadoEm || orc.criadoEm || new Date().toISOString()).slice(0, 10);
  cabecalho(doc, perfil, 'ORÇAMENTO', [`Nº ${orc.numero}`, `Data: ${dataBR(data)}`]);
  blocoCliente(doc, cliente);

  titulo(doc, 'Serviços (mão de obra)');
  const larg = LARGURA - 2 * MARGEM;
  orc.etapas.forEach((e, i) => {
    doc.espaco(44);
    doc.retangulo(MARGEM, doc.y, larg, 20);
    doc.texto(MARGEM + 8, doc.y + 14, `Etapa ${i + 1}: ${e.nome}`, { tam: 11, negrito: true });
    doc.texto(LARGURA - MARGEM - 8, doc.y + 14, brl(valorEtapa(e, orc.deslocamentoModo)), { tam: 11, negrito: true, alinhar: 'dir' });
    doc.y += 22;
    for (const it of e.itens) doc.paragrafo('•  ' + textoItem(it), { x: MARGEM + 10, largura: larg - 20, tam: 10.5 });
    if (orc.deslocamentoModo === 'linha' && e.deslocamento) {
      doc.espaco(15);
      doc.y += 14.2;
      doc.texto(MARGEM + 10, doc.y - 3, '•  Deslocamento até a obra', { tam: 10.5 });
      doc.texto(LARGURA - MARGEM - 8, doc.y - 3, brl(e.deslocamento), { tam: 10.5, alinhar: 'dir' });
    }
    doc.y += 6;
  });

  doc.espaco(34);
  doc.y += 4;
  doc.retangulo(MARGEM, doc.y, larg, 26, { cinza: 0.82 });
  doc.texto(MARGEM + 8, doc.y + 18, 'Total da mão de obra', { tam: 13, negrito: true });
  doc.texto(LARGURA - MARGEM - 8, doc.y + 18, brl(totalOrcamento(orc)), { tam: 13, negrito: true, alinhar: 'dir' });
  doc.y += 30;

  titulo(doc, 'Pagamento');
  if (orc.entrada?.valor) {
    doc.paragrafo(`Entrada de ${brl(orc.entrada.valor)} antes de começar a obra.`, { tam: 10.5 });
    doc.paragrafo('O restante é pago ao fim de cada etapa, por Pix. O valor da entrada é descontado aos poucos, em cada etapa.', { tam: 10.5 });
  } else {
    doc.paragrafo('Pagamento ao fim de cada etapa, por Pix.', { tam: 10.5 });
  }

  if (orc.materiais.length) {
    titulo(doc, 'Material (o cliente compra direto na loja)');
    doc.paragrafo('Lista de compras. O material NÃO está incluído no valor acima.', { tam: 10, cinza: 0.35 });
    for (const m of orc.materiais) {
      doc.paragrafo('•  ' + [m.quantidade, m.nome].filter(Boolean).join(' de '), { x: MARGEM + 10, largura: larg - 20, tam: 10.5 });
    }
  }

  if (orc.observacoes?.trim()) {
    titulo(doc, 'Observações');
    doc.paragrafo(orc.observacoes.trim(), { tam: 10.5 });
  }

  doc.y += 10;
  doc.paragrafo(`Este orçamento vale por ${orc.validadeDias} dias, até ${dataBR(somarDias(data, orc.validadeDias))}.`, { tam: 10.5, negrito: true });

  // assinaturas
  doc.espaco(80);
  doc.y += 60;
  const meia = (larg - 30) / 2;
  doc.linha(MARGEM, doc.y, MARGEM + meia, doc.y);
  doc.linha(LARGURA - MARGEM - meia, doc.y, LARGURA - MARGEM, doc.y);
  doc.texto(MARGEM + meia / 2, doc.y + 13, `Cliente: ${cliente?.nome || ''}`, { tam: 9.5, alinhar: 'centro' });
  doc.texto(LARGURA - MARGEM - meia / 2, doc.y + 13, `Responsável: ${perfil.nome || ''}`, { tam: 9.5, alinhar: 'centro' });

  return { blob: doc.gerar(), nome: nomeArquivo('Orcamento', cliente?.nome, data) };
}

/** Linhas de pagamento da cobrança: [{ valor, nome, cnpj, pix }] — só quem tem valor a receber. */
function pagamentos({ perfil, parceiro, divisao }) {
  const l = [];
  if (divisao.parteResponsavel > 0) l.push({ valor: divisao.parteResponsavel, nome: perfil.nome, cnpj: perfil.cnpj, pix: perfil.pix });
  if (divisao.parteParceiro > 0 && parceiro) l.push({ valor: divisao.parteParceiro, nome: parceiro.nome, cnpj: parceiro.cnpj, pix: parceiro.pix });
  return l;
}

/** Mensagem de WhatsApp da cobrança da etapa (negrito com *). */
export function textoCobranca({ perfil, parceiro, cliente, etapa, divisao }) {
  const pg = pagamentos({ perfil, parceiro, divisao });
  const linhas = [
    `Olá${cliente?.nome ? ', ' + cliente.nome.split(' ')[0] : ''}!`,
    `A etapa *${etapa.nome}* da obra foi concluída. ✅`,
    ''
  ];
  if (divisao.descontoEntrada) linhas.push(`Já descontado ${brl(divisao.descontoEntrada)} da entrada.`);
  linhas.push(pg.length > 1 ? `Pagamento (${brl(divisao.aCobrar)}), em dois Pix:` : `Pagamento: ${brl(divisao.aCobrar)}`);
  for (const p of pg) linhas.push(`• *${brl(p.valor)}* para ${p.nome} (Pix: ${p.pix || 'pedir a chave'})`);
  linhas.push('', pg.length > 1 ? 'Cada um emitirá sua nota fiscal.' : 'A nota fiscal será emitida.', 'Obrigado!');
  return linhas.join('\n');
}

/** PDF curto da cobrança da etapa. Devolve { blob, nome }. */
export function pdfCobranca({ perfil, parceiro, cliente, orc, etapa, divisao }) {
  const doc = new DocPDF();
  const data = (etapa.cobradaEm || hojeISO()).slice(0, 10);
  cabecalho(doc, perfil, 'COBRANÇA', [`Orçamento Nº ${orc.numero}`, `Data: ${dataBR(data)}`]);
  blocoCliente(doc, cliente);

  titulo(doc, `Etapa concluída: ${etapa.nome}`);
  const larg = LARGURA - 2 * MARGEM;
  const linhaValor = (rot, v, negrito = false) => {
    doc.espaco(18);
    doc.y += 17;
    doc.texto(MARGEM, doc.y - 4, rot, { tam: 11, negrito });
    doc.texto(LARGURA - MARGEM, doc.y - 4, v, { tam: 11, negrito, alinhar: 'dir' });
    doc.linha(MARGEM, doc.y, LARGURA - MARGEM, doc.y, { esp: 0.4, cinza: 0.7 });
  };
  linhaValor('Valor da etapa', brl(divisao.valorEtapa));
  if (divisao.descontoEntrada) linhaValor('Já pago na entrada', '− ' + brl(divisao.descontoEntrada));
  linhaValor('A pagar agora', brl(divisao.aCobrar), true);

  const pg = pagamentos({ perfil, parceiro, divisao });
  titulo(doc, pg.length > 1 ? 'Como pagar: dois Pix' : 'Como pagar');
  for (const p of pg) {
    doc.espaco(66);
    doc.y += 4;
    doc.retangulo(MARGEM, doc.y, larg, 58);
    doc.texto(MARGEM + 10, doc.y + 18, `${brl(p.valor)} para ${p.nome}`, { tam: 12.5, negrito: true });
    if (p.cnpj) doc.texto(MARGEM + 10, doc.y + 34, `CNPJ: ${p.cnpj}`, { tam: 10 });
    doc.texto(MARGEM + 10, doc.y + 49, `Chave Pix: ${p.pix || '(pedir a chave)'}`, { tam: 10.5, negrito: true });
    doc.y += 62;
  }
  doc.y += 8;
  doc.paragrafo(pg.length > 1 ? 'Cada um emitirá sua nota fiscal do valor que recebeu.' : 'A nota fiscal será emitida.', { tam: 10.5 });

  return { blob: doc.gerar(), nome: nomeArquivo('Cobranca', cliente?.nome, data) };
}

/**
 * Recibo da etapa para o app do parceiro (arquivo .txt com JSON dentro: o Chrome não compartilha .json).
 * No celular do parceiro vira um recebimento "a receber" com a nota dele pendente.
 */
export function reciboEtapa({ perfil, parceiro, cliente, orc, etapa, divisao }) {
  const recibo = {
    tipo: 'coelho-recibo-etapa',
    versao: 1,
    reciboId: `${etapa.id}@${etapa.cobradaEm}`,
    emitidoEm: new Date().toISOString(),
    responsavel: { nome: perfil.nome, cnpj: perfil.cnpj, telefone: perfil.telefone },
    parceiro: { nome: parceiro.nome, cnpj: parceiro.cnpj },
    cliente: { nome: cliente?.nome || '', cpf: cliente?.cpf || '', telefone: cliente?.telefone || '', endereco: cliente?.endereco || '' },
    orcamentoNumero: orc.numero,
    etapa: etapa.nome,
    dias: [...etapa.diasParceiro].sort(),
    diaria: divisao.diariaParceiro,
    valor: divisao.parteParceiro,
    cobradaEm: etapa.cobradaEm
  };
  const texto = JSON.stringify(recibo, null, 1);
  const data = (etapa.cobradaEm || hojeISO()).slice(0, 10);
  return {
    recibo,
    blob: new Blob([texto], { type: 'text/plain' }),
    nome: nomeArquivo('Recibo_etapa', cliente?.nome, data, 'txt')
  };
}

/** Confere se um texto é um recibo de etapa válido. Devolve o objeto ou null. */
export function lerRecibo(texto) {
  try {
    const r = JSON.parse(texto);
    if (r && r.tipo === 'coelho-recibo-etapa' && r.reciboId && Number.isInteger(r.valor) && r.valor > 0) return r;
  } catch { /* não é JSON */ }
  return null;
}
