// documentos.js — monta o PDF do orçamento, o PDF e a mensagem de cobrança da etapa, o recibo de pagamento para o cliente
// e o recibo da etapa para o parceiro (este é um arquivo para o app dele).
// Nada de divisão interna no PDF do orçamento: só etapas, serviços com quantidade e valores das etapas.
import { DocPDF, LARGURA, ALTURA, MARGEM, larguraTexto, quebrar } from './pdf.js';
import { brl, dataBR, diaDe, hojeISO, nomeMes } from './formato.js';
import { valorEtapa, totalOrcamento } from './calculos.js';
import { extrasDaEtapa } from './extra.js';
import { pixDe, NOME_TIPO_CHAVE } from './pix.js';
import { gerarQR, faixasQR } from './qr.js';
import { reaisPorExtenso } from './extenso.js';

// Cores dos PDFs que vão para o cliente (as mesmas do app).
const MARCA = '#b93c0b', MARCA_CLARA = '#fdf0e9', TINTA = '#1d2125', SUAVE = '#5b636b', RISCO = '#d5d8da';
const LARG = LARGURA - 2 * MARGEM;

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
  return (item.extra ? 'Serviço extra: ' : '') + (item.descricao || 'Serviço por preço fechado');
}

function somarDias(iso, dias) {
  const [a, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(a, m - 1, d + dias));
  return dt.toISOString().slice(0, 10);
}

/** Cabeçalho: faixa da marca, logo, quem faz o serviço e, à direita, que papel é este. Deixa doc.y embaixo da linha. */
function cabecalho(doc, perfil, tipo, numero, data) {
  doc.retangulo(0, 0, LARGURA, 10, { cor: MARCA });
  const topo = 34, xd = LARGURA - MARGEM;
  const logo = perfil.logo ? doc.imagemJPEG(perfil.logo, MARGEM, topo, 84, 72) : null;
  const xTexto = logo ? MARGEM + logo.largura + 14 : MARGEM;
  const largDir = Math.max(larguraTexto(tipo, 11, true), larguraTexto(numero, 19, true), larguraTexto(data, 10));
  let y = topo + 2;
  for (const l of quebrar(perfil.nome || '', xd - largDir - 20 - xTexto, 19, true)) { y += 19; doc.texto(xTexto, y - 3, l, { tam: 19, negrito: true, cor: TINTA }); }
  y += 2;
  for (const l of [perfil.telefone && `WhatsApp: ${perfil.telefone}`, perfil.cidade, perfil.cnpj && `CNPJ: ${perfil.cnpj}`].filter(Boolean)) {
    y += 14; doc.texto(xTexto, y - 2, l, { tam: 10.5, cor: SUAVE });
  }
  doc.texto(xd, topo + 12, tipo, { tam: 11, negrito: true, alinhar: 'dir', cor: MARCA });
  doc.texto(xd, topo + 33, numero, { tam: 19, negrito: true, alinhar: 'dir', cor: TINTA });
  doc.texto(xd, topo + 49, data, { tam: 10, alinhar: 'dir', cor: SUAVE });
  doc.y = Math.max(y, topo + 54, logo ? topo + logo.altura : 0) + 14;
  doc.linha(MARGEM, doc.y, xd, doc.y, { esp: 0.8, cor: RISCO });
  doc.y += 14;
}

/** Rodapé de todas as páginas: contato e número da página. Chamar por último. */
function rodape(doc, perfil, papel) {
  const y = ALTURA - 20;
  doc.emTodas((i, total) => {
    doc.texto(MARGEM, y, [perfil.nome, perfil.telefone].filter(Boolean).join('  ·  '), { tam: 8.5, cor: SUAVE });
    doc.texto(LARGURA - MARGEM, y, `${papel}  ·  Página ${i} de ${total}`, { tam: 8.5, alinhar: 'dir', cor: SUAVE });
  });
}

function titulo(doc, s, junto = 26) {
  doc.espaco(32 + junto); // não deixa o título sozinho no pé da página
  doc.y += 12;
  doc.paragrafo(s, { tam: 13, negrito: true, cor: TINTA });
  doc.y += 3;
}

/** Texto dentro de uma caixa clara. */
function caixa(doc, s, { tam = 10.5 } = {}) {
  const linhas = quebrar(s, LARG - 28, tam);
  const alt = linhas.length * tam * 1.4 + 18;
  doc.espaco(alt + 8);
  doc.y += 6;
  doc.retangulo(MARGEM, doc.y, LARG, alt, { cor: MARCA_CLARA, raio: 7 });
  linhas.forEach((l, i) => doc.texto(MARGEM + 14, doc.y + 9 + (i + 1) * tam * 1.4 - 3.5, l, { tam, cor: TINTA }));
  doc.y += alt + 4;
}

/** Cliente à esquerda e, à direita, a caixa com o valor que importa. */
function clienteEValor(doc, cliente, rotulo, valor, embaixo) {
  const topo = doc.y, wBox = 218, hBox = 78, xBox = LARGURA - MARGEM - wBox;
  const o = { largura: LARG - wBox - 20 };
  doc.paragrafo('Cliente', { ...o, tam: 9.5, cor: SUAVE });
  doc.paragrafo(cliente?.nome || '', { ...o, tam: 14, negrito: true, cor: TINTA });
  if (cliente?.endereco) doc.paragrafo(`Obra: ${cliente.endereco}`, { ...o, tam: 10.5, cor: TINTA });
  const contato = [cliente?.telefone && `Telefone: ${cliente.telefone}`, cliente?.cpf && `CPF: ${cliente.cpf}`].filter(Boolean).join('  ·  ');
  if (contato) doc.paragrafo(contato, { ...o, tam: 10.5, cor: TINTA });
  doc.retangulo(xBox, topo, wBox, hBox, { cor: MARCA_CLARA, raio: 9 });
  doc.texto(xBox + 14, topo + 20, rotulo, { tam: 10, cor: SUAVE });
  let tam = 25;
  while (larguraTexto(valor, tam, true) > wBox - 28) tam--;
  doc.texto(xBox + 14, topo + 47, valor, { tam, negrito: true, cor: MARCA });
  doc.texto(xBox + 14, topo + 66, embaixo, { tam: 9.5, cor: SUAVE });
  doc.y = Math.max(doc.y, topo + hBox) + 4;
}

/**
 * Acordo de pagamento quando o parceiro trabalha na obra: o cliente paga a parte dele direto a ele.
 * Não mostra valores nem a divisão (eles vão na cobrança de cada etapa). '' se ninguém trabalha junto.
 */
export function textoPagamentoDividido(orc, perfil, parceiros) {
  const ids = [...new Set(orc.etapas.filter(e => e.parceiroId && e.equipe !== 'eu').map(e => e.parceiroId))];
  const nomes = ids.map(id => parceiros.find(p => p.id === id)?.nome).filter(Boolean);
  if (!nomes.length) return '';
  const todas = orc.etapas.every(e => e.parceiroId && e.equipe !== 'eu');
  return `${todas ? 'Em cada etapa' : `Nas etapas em que ${nomes.join(' e ')} trabalha${nomes.length > 1 ? 'm' : ''} junto`}, o pagamento é feito em Pix separados: ` +
    `uma parte para ${perfil.nome || 'o responsável'} e outra direto para ${nomes.join(' e ')}, cada um pelo seu trabalho. ` +
    'Os valores e as chaves Pix de cada um vão na mensagem de cobrança de cada etapa.';
}

/** "Cimento CP II: 12 sacos de 50 kg" (sem quantidade: só o nome). */
export function textoMaterial(m) { return [m.nome, m.quantidade].map(s => (s || '').trim()).filter(Boolean).join(': '); }

/** Lista de compras para mandar pelo WhatsApp. itens: [{ nome, quantidade, calc? }]. */
export function textoMateriais({ cliente, itens, aproximado = true }) {
  return [`*Lista de material*${cliente?.nome ? ' da obra de ' + cliente.nome : ''}`, '', ...itens.map(m => '☐ ' + textoMaterial(m)),
    ...(aproximado ? ['', 'As quantidades são aproximadas.'] : []),
    ...(itens.some(m => /^(piso|azulejo)/i.test(m.nome)) ? ['Compre o piso ou azulejo todo do mesmo lote.'] : [])].join('\n');
}

/** PDF do orçamento. Devolve { blob, nome }. */
export function pdfOrcamento({ perfil, cliente, orc, parceiros = [] }) {
  const doc = new DocPDF();
  const data = diaDe(orc.enviadoEm || orc.criadoEm || new Date().toISOString());
  const validade = dataBR(somarDias(data, orc.validadeDias));
  const xd = LARGURA - MARGEM;
  cabecalho(doc, perfil, 'ORÇAMENTO', `Nº ${orc.numero}`, dataBR(data));
  clienteEValor(doc, cliente, 'Total da mão de obra', brl(totalOrcamento(orc)), `Vale até ${validade}`);

  titulo(doc, 'O que vai ser feito', 50);
  const xNome = MARGEM + 30, wValor = 100;
  orc.etapas.forEach((e, i) => {
    const nome = quebrar(e.nome || `Etapa ${i + 1}`, xd - xNome - wValor, 12, true);
    doc.espaco(nome.length * 16 + 26);
    if (i) doc.linha(MARGEM, doc.y, xd, doc.y, { esp: 0.6, cor: RISCO });
    doc.y += 8;
    doc.retangulo(MARGEM, doc.y, 20, 20, { cor: MARCA, raio: 5 });
    doc.texto(MARGEM + 10, doc.y + 14, String(i + 1), { tam: 11, negrito: true, alinhar: 'centro', cor: 1 });
    doc.texto(xd, doc.y + 14.5, brl(valorEtapa(e, orc.deslocamentoModo)), { tam: 12, negrito: true, alinhar: 'dir', cor: TINTA });
    nome.forEach((l, k) => doc.texto(xNome, doc.y + 14.5 + k * 16, l, { tam: 12, negrito: true, cor: TINTA }));
    doc.y += 5 + nome.length * 16;
    for (const it of e.itens) doc.paragrafo(textoItem(it), { x: xNome, largura: xd - xNome - wValor, tam: 10.5, cor: SUAVE });
    if (orc.deslocamentoModo === 'linha' && e.deslocamento) {
      doc.paragrafo(`Deslocamento até a obra: ${brl(e.deslocamento)}`, { x: xNome, largura: xd - xNome - wValor, tam: 10.5, cor: SUAVE });
    }
    doc.y += 9;
  });

  doc.espaco(48);
  doc.y += 4;
  doc.retangulo(MARGEM, doc.y, LARG, 38, { cor: MARCA, raio: 8 });
  doc.texto(MARGEM + 14, doc.y + 24.5, 'Total da mão de obra', { tam: 13, negrito: true, cor: 1 });
  doc.texto(xd - 14, doc.y + 25.5, brl(totalOrcamento(orc)), { tam: 17, negrito: true, alinhar: 'dir', cor: 1 });
  doc.y += 40;

  titulo(doc, 'Como pagar');
  const texto = { tam: 10.5, cor: TINTA };
  if (orc.entrada?.valor) {
    doc.paragrafo(`Entrada de ${brl(orc.entrada.valor)} antes de começar a obra.`, { ...texto, negrito: true });
    doc.paragrafo('O restante é pago ao fim de cada etapa, por Pix. O valor da entrada é descontado aos poucos, em cada etapa.', texto);
  } else {
    doc.paragrafo('Pagamento ao fim de cada etapa, por Pix.', texto);
  }
  const textoDivisao = textoPagamentoDividido(orc, perfil, parceiros);
  if (textoDivisao) caixa(doc, textoDivisao);

  if (orc.materiais.length) {
    titulo(doc, 'Material: lista de compras', 40);
    doc.paragrafo('O cliente compra direto na loja. O material NÃO está incluído no valor acima.' + (orc.materiais.some(m => m.calc) ? ' As quantidades são aproximadas.' : ''), { tam: 10, cor: SUAVE });
    doc.y += 3;
    for (const m of orc.materiais) {
      doc.espaco(17);
      doc.retangulo(MARGEM + 1, doc.y + 4, 9, 9, { cor: SUAVE, raio: 2, contorno: true });
      doc.paragrafo(textoMaterial(m), { ...texto, x: MARGEM + 18, largura: LARG - 18 });
      doc.y += 2;
    }
  }

  if (orc.observacoes?.trim()) {
    titulo(doc, 'Observações');
    doc.paragrafo(orc.observacoes.trim(), texto);
  }

  // validade e assinaturas ficam sempre juntas (senão a assinatura ia sozinha para outra página)
  const meia = (LARG - 30) / 2;
  const assina = [`Cliente: ${cliente?.nome || ''}`, `Responsável: ${perfil.nome || ''}`].map(s => quebrar(s, meia, 9.5));
  doc.espaco(66 + 12 * Math.max(...assina.map(l => l.length)));
  doc.y += 8;
  doc.paragrafo(`Este orçamento vale por ${orc.validadeDias} dias, até ${validade}.`, { ...texto, negrito: true });
  doc.y += 42;
  doc.linha(MARGEM, doc.y, MARGEM + meia, doc.y, { cor: SUAVE });
  doc.linha(xd - meia, doc.y, xd, doc.y, { cor: SUAVE });
  assina.forEach((linhas, lado) => linhas.forEach((l, i) => doc.texto(lado ? xd - meia / 2 : MARGEM + meia / 2, doc.y + 13 + i * 12, l, { tam: 9.5, alinhar: 'centro', cor: TINTA })));

  rodape(doc, perfil, `Orçamento Nº ${orc.numero}`);
  return { blob: doc.gerar(), nome: nomeArquivo('Orcamento', cliente?.nome, data) };
}

/** Identificação que aparece no extrato de quem recebe: "ORC905E1". */
export function idPix(orc, etapa) { return `ORC${orc.numero}E${orc.etapas.findIndex(e => e.id === etapa.id) + 1}`; }

/**
 * Pagamentos da cobrança: [{ valor, pessoa }] — só quem ainda tem valor a receber.
 * recebido = quanto o responsável já recebeu desta etapa (pagamento em partes).
 */
export function pagamentos({ perfil, parceiro, divisao, recebido = 0 }) {
  const l = [];
  if (divisao.parteResponsavel - recebido > 0) l.push({ valor: divisao.parteResponsavel - recebido, pessoa: perfil });
  if (divisao.parteParceiro > 0 && parceiro) l.push({ valor: divisao.parteParceiro, pessoa: { ...parceiro, cidade: perfil.cidade } });
  return l;
}

/** Mensagem pedindo a aprovação de um serviço a mais. extra: { descricao, valor, dias }. */
export function textoExtra({ cliente, orc, extra }) {
  const total = totalOrcamento(orc);
  return [
    `Olá${cliente?.nome ? ', ' + cliente.nome.split(' ')[0] : ''}! Sobre a obra (orçamento Nº ${orc.numero}), você pediu um serviço a mais:`,
    '',
    `• ${extra.descricao}`,
    `• Valor: *${brl(extra.valor)}*`,
    extra.dias ? `• Tempo: mais ${extra.dias} ${extra.dias === 1 ? 'dia' : 'dias'} de obra` : '• Sem aumentar os dias da obra',
    '',
    `O total da mão de obra passa de ${brl(total)} para *${brl(total + extra.valor)}*.`,
    '',
    'Posso fazer? Responda *SIM* para eu colocar na obra.'
  ].join('\n');
}

/** Mensagem de WhatsApp da cobrança da etapa (negrito com *). O código copia e cola vai em outra mensagem, sozinho. */
export function textoCobranca({ perfil, parceiro, cliente, etapa, divisao, recebido = 0 }) {
  const pg = pagamentos({ perfil, parceiro, divisao, recebido });
  const linhas = [
    `Olá${cliente?.nome ? ', ' + cliente.nome.split(' ')[0] : ''}!`,
    `A etapa *${etapa.nome}* da obra foi concluída. ✅`,
    ''
  ];
  const extras = extrasDaEtapa(etapa).map(x => `${x.descricao} (${brl(x.valor)})`);
  if (extras.length) linhas.push(extras.length === 1 ? `Inclui o serviço extra que você aprovou: ${extras[0]}.` : ['Inclui os serviços extras que você aprovou:', ...extras.map(x => '• ' + x), ''].join('\n'));
  if (divisao.descontoEntrada) linhas.push(`Já descontado ${brl(divisao.descontoEntrada)} da entrada.`);
  if (recebido) linhas.push(`Já recebi ${brl(recebido)} desta etapa.`);
  const falta = divisao.aCobrar - recebido;
  linhas.push(pg.length > 1 ? `Pagamento (${brl(falta)}), em dois Pix:` : `Pagamento: ${brl(falta)}`);
  for (const p of pg) linhas.push(`• *${brl(p.valor)}* para ${p.pessoa.nome} (Pix: ${p.pessoa.pix || 'pedir a chave'})`);
  linhas.push('', 'Se precisar de nota fiscal, é só pedir.', 'Obrigado!');
  return linhas.join('\n');
}

/** PDF curto da cobrança da etapa, com o QR Code de cada Pix. Devolve { blob, nome }. */
export function pdfCobranca({ perfil, parceiro, cliente, orc, etapa, divisao, recebido = 0 }) {
  const doc = new DocPDF();
  const data = diaDe(etapa.cobradaEm || hojeISO());
  const xd = LARGURA - MARGEM;
  cabecalho(doc, perfil, 'COBRANÇA', `Orçamento Nº ${orc.numero}`, dataBR(data));
  clienteEValor(doc, cliente, 'A pagar agora', brl(divisao.aCobrar - recebido), `Etapa concluída: ${etapa.nome}`.slice(0, 44));

  const linhaValor = (rot, v, negrito = false) => {
    const linhas = quebrar(rot, LARG - 110, 11, negrito);
    doc.espaco(10 + linhas.length * 14);
    linhas.forEach((l, i) => doc.texto(MARGEM, doc.y + 15 + i * 14, l, { tam: 11, negrito, cor: TINTA }));
    doc.texto(xd, doc.y + 15, v, { tam: 11, negrito, alinhar: 'dir', cor: TINTA });
    doc.y += 8 + linhas.length * 14;
    doc.linha(MARGEM, doc.y, xd, doc.y, { esp: 0.6, cor: RISCO });
  };
  titulo(doc, `Etapa: ${etapa.nome}`);
  const extras = extrasDaEtapa(etapa), combinado = divisao.valorEtapa - extras.reduce((s, x) => s + x.valor, 0);
  if (combinado) linhaValor(extras.length ? 'Valor combinado no orçamento' : 'Valor da etapa', brl(combinado));
  for (const x of extras) linhaValor(`Serviço extra: ${x.descricao}`, brl(x.valor));
  if (divisao.descontoEntrada) linhaValor('Já pago na entrada', '− ' + brl(divisao.descontoEntrada));
  if (recebido) linhaValor('Já pago desta etapa', '− ' + brl(recebido));
  linhaValor('A pagar agora', brl(divisao.aCobrar - recebido), true);

  const pg = pagamentos({ perfil, parceiro, divisao, recebido });
  if (pg.length) titulo(doc, pg.length > 1 ? 'Como pagar: dois Pix' : 'Como pagar', 150);
  pg.forEach((p, i) => {
    const pix = pixDe(p.pessoa, p.valor, idPix(orc, etapa));
    const alt = pix.codigo ? 144 : 102, lado = 116;
    doc.espaco(alt + 10);
    doc.y += 5;
    doc.retangulo(MARGEM, doc.y, LARG, alt, { cor: RISCO, raio: 9, contorno: true });
    const x = MARGEM + 16, wTexto = LARG - 32 - (pix.codigo ? lado + 18 : 0);
    let y = doc.y + 24;
    if (pg.length > 1) { doc.texto(x, y, `${i + 1}º Pix`, { tam: 10, negrito: true, cor: MARCA }); y += 6; } else y -= 6;
    y += 20;
    doc.texto(x, y, brl(p.valor), { tam: 21, negrito: true, cor: TINTA });
    y += 4;
    for (const l of quebrar(`para ${p.pessoa.nome || ''}`, wTexto, 11.5)) { y += 14; doc.texto(x, y, l, { tam: 11.5, cor: TINTA }); }
    y += 3;
    const chave = p.pessoa.pix ? `Chave Pix (${(NOME_TIPO_CHAVE[pix.tipo] || 'confira').toLowerCase().replace('cpf', 'CPF').replace('cnpj', 'CNPJ')}): ${pix.mostrar}` : 'Chave Pix: (pedir a chave)';
    for (const l of quebrar(chave, wTexto, 10)) { y += 13; doc.texto(x, y, l, { tam: 10, cor: SUAVE }); }
    if (pix.codigo) {
      const m = gerarQR(pix.codigo);
      doc.qr(faixasQR(m), m.length, xd - 14 - lado, doc.y + (alt - lado) / 2, lado);
      doc.texto(x, doc.y + alt - 14, 'Aponte a câmera do app do banco. O valor já vai preenchido.', { tam: 9, cor: SUAVE });
    }
    doc.y += alt + 4;
  });
  doc.y += 8;
  doc.paragrafo(pg.length > 1 ? 'Cada um recebe a sua parte direto. Se precisar de nota fiscal, é só pedir: cada um emite a do valor que recebeu.' : 'Se precisar de nota fiscal, é só pedir.', { tam: 10.5, cor: TINTA });

  rodape(doc, perfil, 'Cobrança');
  return { blob: doc.gerar(), nome: nomeArquivo('Cobranca', cliente?.nome, data) };
}

const COMO_PAGOU = { pix: 'por Pix', dinheiro: 'em dinheiro', cartao: 'no cartão', transferencia: 'por transferência bancária' };

/** A que se refere o pagamento: "etapa Alvenaria (orçamento Nº 905)", "entrada da obra (…)" ou o que foi escrito no serviço sem orçamento. */
export function motivoPagamento(r, orc, { falta = 0, restante = false } = {}) {
  if (!orc) return (r.descricao || 'serviço de pedreiro').trim().replace(/\.$/, '');
  const numero = ` (orçamento Nº\u00a0${orc.numero})`;   // espaço que não quebra a linha
  if (r.etapaId === 'entrada') return 'entrada da obra' + numero;
  const etapa = orc.etapas.find(e => e.id === r.etapaId);
  const parte = r.parcial || falta > 0 ? 'parte da ' : restante ? 'restante da ' : '';
  return `${parte}etapa ${etapa?.nome || ''}`.trim() + numero;
}

/**
 * Recibo de pagamento para o cliente ("Recebi de…"). r = recebimento com situacao 'recebido'.
 * cliente: { nome, cpf, endereco?, telefone? } · falta: quanto ele ainda deve da mesma etapa · restante: já tinha pago uma parte dela.
 * Devolve { blob, nome }.
 */
export function pdfRecibo({ perfil, cliente, r, orc, falta = 0, restante = false, hoje = hojeISO() }) {
  const doc = new DocPDF();
  const xd = LARGURA - MARGEM;
  const como = COMO_PAGOU[r.forma] || '';
  cabecalho(doc, perfil, 'RECIBO', orc ? `Orçamento Nº ${orc.numero}` : 'Pagamento', dataBR(r.data));
  clienteEValor(doc, cliente, 'Valor recebido', brl(r.valor), [como && como[0].toUpperCase() + como.slice(1), `${como ? 'em' : 'Em'} ${dataBR(r.data)}`].filter(Boolean).join(', '));

  titulo(doc, 'Recibo de pagamento', 60);
  const texto = { tam: 12, entre: 1.55, cor: TINTA };
  doc.paragrafo(`Recebi de ${cliente?.nome || ''}${cliente?.cpf ? `, CPF ${cliente.cpf},` : ''} o valor de ${brl(r.valor).replace(' ', '\u00a0')} (${reaisPorExtenso(r.valor)})${como ? ', ' + como : ''}, no dia ${dataBR(r.data)}, referente a: ${motivoPagamento(r, orc, { falta, restante })}.`, texto);
  doc.y += 6;
  doc.paragrafo(falta > 0 ? `Fica pago o valor acima. Desta etapa ainda falta pagar ${brl(falta)}.` : 'Com este recibo, o valor acima fica pago.', texto);

  const [ano, mes, dia] = hoje.split('-').map(Number);
  doc.espaco(150);
  doc.y += 26;
  doc.paragrafo([perfil.cidade, `${dia} de ${nomeMes(mes)} de ${ano}`].filter(Boolean).join(', ') + '.', { tam: 11, cor: TINTA });
  doc.y += 58;
  doc.linha(MARGEM, doc.y, MARGEM + 270, doc.y, { cor: SUAVE });
  doc.y += 15;
  doc.texto(MARGEM, doc.y, perfil.nome || '', { tam: 11, negrito: true, cor: TINTA });
  const documento = perfil.cnpj ? `CNPJ: ${perfil.cnpj}` : perfil.cpf ? `CPF: ${perfil.cpf}` : '';
  if (documento) { doc.y += 14; doc.texto(MARGEM, doc.y, documento, { tam: 10, cor: SUAVE }); }
  doc.y += 26;
  doc.linha(MARGEM, doc.y, xd, doc.y, { esp: 0.6, cor: RISCO });
  doc.y += 6;
  doc.paragrafo(r.notaEmitida && r.numeroNota ? `Nota fiscal deste pagamento: Nº ${r.numeroNota}.` : 'Este recibo mostra que o pagamento foi feito. Ele não é nota fiscal.', { tam: 9.5, cor: SUAVE });

  rodape(doc, perfil, 'Recibo');
  return { blob: doc.gerar(), nome: nomeArquivo('Recibo_pagamento', cliente?.nome, r.data) };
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
    ajudante: divisao.ajudanteParceiro || 0,
    valor: divisao.parteParceiro,
    cobradaEm: etapa.cobradaEm
  };
  const texto = JSON.stringify(recibo, null, 1);
  const data = diaDe(etapa.cobradaEm || hojeISO());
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

/**
 * Relatório Mensal das Receitas Brutas do MEI (modelo do Simples Nacional).
 * O pedreiro só presta serviço: comércio e indústria ficam zerados.
 * rel = relatorioMensal(...). Na 2ª parte, lista os recebimentos do mês (ajuda a conferir).
 */
export function pdfRelatorioMensal({ perfil, rel, nomesClientes = {} }) {
  const doc = new DocPDF();
  const [ano, mes] = rel.mes.split('-').map(Number);
  const periodo = `${nomeMes(mes)} de ${ano}`;
  const larg = LARGURA - 2 * MARGEM;
  const xValor = LARGURA - MARGEM - 8;

  doc.y += 14;
  doc.texto(LARGURA / 2, doc.y, 'RELATÓRIO MENSAL DAS RECEITAS BRUTAS', { tam: 14, negrito: true, alinhar: 'centro' });
  doc.y += 18;
  const campo = (rot, v) => {
    doc.espaco(24);
    doc.y += 20;
    doc.texto(MARGEM, doc.y, rot, { tam: 9, negrito: true, cinza: 0.35 });
    doc.texto(MARGEM + 150, doc.y, v || '', { tam: 11, negrito: true });
    doc.linha(MARGEM, doc.y + 5, LARGURA - MARGEM, doc.y + 5, { esp: 0.4, cinza: 0.7 });
  };
  campo('CNPJ', perfil.cnpj);
  campo('EMPREENDEDOR INDIVIDUAL', perfil.nome);
  campo('PERÍODO DE APURAÇÃO', periodo.charAt(0).toUpperCase() + periodo.slice(1));
  doc.y += 10;

  const bloco = (tituloBloco, linhas) => {
    doc.espaco(26 + linhas.length * 30);
    doc.y += 8;
    doc.retangulo(MARGEM, doc.y, larg, 22, { cinza: 0.82 });
    doc.texto(MARGEM + 8, doc.y + 15, tituloBloco, { tam: 10, negrito: true });
    doc.y += 22;
    for (const [rot, v, negrito] of linhas) {
      const partes = rot.length > 78 ? [rot.slice(0, rot.lastIndexOf(' ', 78)), rot.slice(rot.lastIndexOf(' ', 78) + 1)] : [rot];
      const alt = partes.length > 1 ? 30 : 20;
      partes.forEach((t, i) => doc.texto(MARGEM + 8, doc.y + 14 + i * 12, t, { tam: 9.5, negrito }));
      doc.texto(xValor, doc.y + 14, brl(v), { tam: 10.5, negrito, alinhar: 'dir' });
      doc.y += alt;
      doc.linha(MARGEM, doc.y, LARGURA - MARGEM, doc.y, { esp: 0.4, cinza: 0.7 });
    }
  };
  bloco('RECEITA BRUTA MENSAL – REVENDA DE MERCADORIAS (COMÉRCIO)', [
    ['I – Revenda de mercadorias com dispensa de emissão de documento fiscal', 0],
    ['II – Revenda de mercadorias com documento fiscal emitido', 0],
    ['III – Total das receitas com revenda de mercadorias (I + II)', 0, true]]);
  bloco('RECEITA BRUTA MENSAL – VENDA DE PRODUTOS INDUSTRIALIZADOS (INDÚSTRIA)', [
    ['IV – Venda de produtos industrializados com dispensa de emissão de documento fiscal', 0],
    ['V – Venda de produtos industrializados com documento fiscal emitido', 0],
    ['VI – Total das receitas com venda de produtos industrializados (IV + V)', 0, true]]);
  bloco('RECEITA BRUTA MENSAL – PRESTAÇÃO DE SERVIÇOS', [
    ['VII – Receita com prestação de serviços com dispensa de emissão de documento fiscal', rel.semNota],
    ['VIII – Receita com prestação de serviços com documento fiscal emitido', rel.comNota],
    ['IX – Total das receitas com prestação de serviços (VII + VIII)', rel.total, true]]);
  doc.espaco(30);
  doc.y += 8;
  doc.retangulo(MARGEM, doc.y, larg, 24, { cinza: 0.82 });
  doc.texto(MARGEM + 8, doc.y + 16, 'X – Total geral das receitas brutas no mês (III + VI + IX)', { tam: 10.5, negrito: true });
  doc.texto(xValor, doc.y + 16, brl(rel.total), { tam: 11, negrito: true, alinhar: 'dir' });
  doc.y += 30;

  doc.espaco(90);
  doc.y += 30;
  doc.texto(MARGEM, doc.y, `LOCAL E DATA: ${perfil.cidade || '______________________'}, ____/____/________`, { tam: 10 });
  doc.y += 40;
  doc.linha(MARGEM, doc.y, MARGEM + 260, doc.y, { esp: 0.6 });
  doc.y += 12;
  doc.texto(MARGEM, doc.y, 'ASSINATURA DO EMPRESÁRIO', { tam: 9, negrito: true });
  doc.y += 18;
  doc.paragrafo('ENCONTRAM-SE ANEXADOS A ESTE RELATÓRIO: os documentos fiscais comprobatórios das entradas de mercadorias e serviços tomados referentes ao período; as notas fiscais relativas às operações ou prestações realizadas eventualmente emitidas.', { tam: 8.5, cinza: 0.3 });

  // anexo: lista dos recebimentos do mês
  doc.novaPagina();
  doc.paragrafo(`Recebimentos de ${periodo} (para conferência)`, { tam: 12, negrito: true });
  doc.y += 6;
  const cab = () => {
    doc.retangulo(MARGEM, doc.y, larg, 18, { cinza: 0.88 });
    doc.texto(MARGEM + 6, doc.y + 12.5, 'Data', { tam: 9, negrito: true });
    doc.texto(MARGEM + 70, doc.y + 12.5, 'Descrição / cliente', { tam: 9, negrito: true });
    doc.texto(MARGEM + 370, doc.y + 12.5, 'Nota fiscal', { tam: 9, negrito: true });
    doc.texto(xValor, doc.y + 12.5, 'Valor', { tam: 9, negrito: true, alinhar: 'dir' });
    doc.y += 18;
  };
  cab();
  if (!rel.itens.length) doc.paragrafo('Nenhum recebimento neste mês.', { tam: 10 });
  for (const r of rel.itens) {
    if (doc.y + 30 > 841.89 - MARGEM) { doc.novaPagina(); cab(); }
    const cliente = r.tomador?.nome || nomesClientes[r.orcamentoId] || '';
    let desc = r.descricao || '';
    while (desc.length > 4 && desc.length * 4.6 > 290) desc = desc.slice(0, -2);
    if (desc !== (r.descricao || '')) desc = desc.trim() + '…';
    doc.texto(MARGEM + 6, doc.y + 12, dataBR(r.data), { tam: 9 });
    doc.texto(MARGEM + 70, doc.y + 12, desc, { tam: 9 });
    if (cliente) doc.texto(MARGEM + 70, doc.y + 23, cliente, { tam: 8, cinza: 0.4 });
    doc.texto(MARGEM + 370, doc.y + 12, r.notaEmitida ? `Nº ${r.numeroNota || '—'}` : 'sem nota', { tam: 9 });
    doc.texto(xValor, doc.y + 12, brl(r.valor), { tam: 9.5, alinhar: 'dir' });
    doc.y += cliente ? 28 : 18;
    doc.linha(MARGEM, doc.y, LARGURA - MARGEM, doc.y, { esp: 0.3, cinza: 0.75 });
  }
  doc.y += 16;
  doc.texto(xValor, doc.y, `Total: ${brl(rel.total)}`, { tam: 11, negrito: true, alinhar: 'dir' });

  return { blob: doc.gerar(), nome: `Relatorio_mensal_${rel.mes}.pdf` };
}
