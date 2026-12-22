// cobrar.js — conclusão da etapa: divide entre responsável e parceiro, trava e manda a cobrança.
// Rota: #/cobrar/<orcId>/<etapaId>
// Regra: parteParceiro = dias marcados × diária; parteResponsavel = valor a cobrar − parteParceiro.
// Só a parte do responsável vira recebimento neste celular; a do parceiro vai por "recibo" para o app dele.
import { h, botao, montarTela, confirmar, recado, ir } from '../ui.js';
import {
  lerPerfil, lerCliente, lerParceiro, salvarOrcamento, novoRecebimento, salvarRecebimento, listarRecebimentos, apagarRecebimento
} from '../dados.js';
import { valorEtapa, entradaPorEtapa, dividirEtapa } from '../calculos.js';
import { frasesExtras } from '../extra.js';
import { brl, dataBR, diaDe } from '../formato.js';
import { textoCobranca, pdfCobranca, reciboEtapa, pagamentos, idPix } from '../documentos.js';
import { pixDe } from '../pix.js';
import { cartaoPix } from './pix.js';
import { compartilharArquivo, abrirWhatsApp } from '../compartilhar.js';
import { carregarOrc } from './orcamento.js';

function linha(rot, valor, forte = false) {
  return h('div', { class: 'linha-valor' }, forte ? h('strong', {}, rot) : h('span', {}, rot), h('strong', { class: forte ? 'destaque' : '' }, valor));
}

const linhasExtras = (etapa) => frasesExtras(etapa, brl).map(t => h('p', { class: 'pequeno' }, t));

export async function mostrar([orcId, etapaId]) {
  const orc = await carregarOrc(orcId);
  if (!orc) return;
  const etapa = orc.etapas.find(e => e.id === etapaId);
  if (!etapa) { ir('orc-ver/' + orc.id); return; }
  const [perfil, cliente, parceiro] = await Promise.all([lerPerfil(), lerCliente(orc.clienteId), lerParceiro(etapa.parceiroId)]);
  const recarregar = () => mostrar([orc.id, etapa.id]);
  const corpo = [h('h2', {}, `Etapa: ${etapa.nome}`)];

  if (etapa.situacao === 'aberta') {
    const desconto = entradaPorEtapa(orc)[orc.etapas.indexOf(etapa)];
    const temParceiro = !!etapa.parceiroId && etapa.equipe !== 'eu';
    // ajudante pago pelo parceiro: entra na parte dele (o cliente paga a ele)
    const ajudanteParceiro = temParceiro && parceiro && etapa.equipe === 'parceiro' && etapa.ajudantePagoPor === 'parceiro'
      ? (etapa.diasAjudante || 0) * (etapa.diariaAjudante || 0) : 0;
    const div = dividirEtapa({
      valorEtapa: valorEtapa(etapa, orc.deslocamentoModo),
      descontoEntrada: desconto,
      dias: temParceiro ? etapa.diasParceiro.length : 0,
      diariaParceiro: temParceiro && parceiro ? parceiro.diaria : 0,
      ajudanteParceiro
    });

    corpo.push(h('div', { class: 'cartao' },
      linha('Valor da etapa', brl(div.valorEtapa)),
      ...linhasExtras(etapa),
      div.descontoEntrada ? linha('Parte da entrada (já paga)', '− ' + brl(div.descontoEntrada)) : null,
      linha('O cliente paga agora', brl(div.aCobrar), true)));
    if (div.descontoEntrada && !orc.entrada.recebimentoId) {
      corpo.push(h('div', { class: 'aviso' }, h('p', {}, `A entrada ainda não foi marcada como recebida. Se o cliente já pagou, marque no orçamento ("Recebi a entrada").`)));
    }

    if (temParceiro) {
      if (!parceiro) {
        corpo.push(h('div', { class: 'aviso ruim' }, h('p', {}, 'O parceiro desta etapa foi tirado da lista. Ele não vai entrar na divisão.')));
      } else {
        corpo.push(h('h3', {}, `🤝 ${parceiro.nome}`),
          h('div', { class: 'cartao' },
            linha(`${div.dias} ${div.dias === 1 ? 'dia' : 'dias'} × ${brl(parceiro.diaria)}`, brl(div.dias * parceiro.diaria)),
            ajudanteParceiro ? linha(`Ajudante (${etapa.diasAjudante} dias × ${brl(etapa.diariaAjudante)}, ele paga)`, brl(ajudanteParceiro)) : null,
            ajudanteParceiro ? linha(`Total para ${parceiro.nome}`, brl(div.parteParceiro), true) : null),
          botao('📅', 'Corrigir os dias', () => ir(`dias/${orc.id}/${etapa.id}`)));
        if (!div.dias) corpo.push(h('div', { class: 'aviso' }, h('p', {}, `Nenhum dia marcado: ${parceiro.nome} não recebe nada nesta etapa. Se ele trabalhou, toque em "Corrigir os dias".`)));
        if (!pixDe(parceiro, 1).codigo) corpo.push(h('div', { class: 'aviso' }, h('p', {}, `${parceiro.pix ? 'Confira' : 'Falta'} a chave Pix de ${parceiro.nome}.`), botao('🤝', parceiro.pix ? 'Conferir o Pix dele' : 'Colocar o Pix dele', () => ir('parceiro'))));
      }
    }

    corpo.push(h('h3', {}, '💰 Quem recebe o quê'),
      h('div', { class: div.bloqueio ? 'aviso ruim' : 'aviso bom' },
        linha(`${perfil.nome || 'Você'} (você)`, brl(div.parteResponsavel), true),
        div.parteParceiro ? linha(parceiro.nome, brl(div.parteParceiro), true) : null,
        div.descontoEntrada ? h('p', { class: 'pequeno' }, `Você já recebeu ${brl(div.descontoEntrada)} desta etapa na entrada. No total fica com ${brl(div.descontoEntrada + div.parteResponsavel)}.`) : null));

    if (div.bloqueio === 'prejuizo') {
      corpo.push(h('div', { class: 'aviso ruim' }, h('p', { class: 'erro' },
        `⚠️ Etapa no prejuízo: as diárias de ${parceiro.nome} (${brl(div.parteParceiro)}) passam do valor da etapa (${brl(div.valorEtapa)}). Confira os dias marcados. Não dá para cobrar assim.`)));
    } else if (div.bloqueio === 'entrada') {
      corpo.push(h('div', { class: 'aviso ruim' }, h('p', { class: 'erro' },
        `⚠️ O que falta o cliente pagar (${brl(div.aCobrar)}) não cobre as diárias de ${parceiro.nome} (${brl(div.parteParceiro)}), porque parte já foi paga na entrada. Como o dinheiro dele não passa por você, não dá para cobrar assim. Confira os dias.`)));
    }
    if (!pixDe(perfil, 1).codigo) corpo.push(h('div', { class: 'aviso' }, h('p', {}, `${perfil.pix ? 'Confira' : 'Falta'} a sua chave Pix (vai na cobrança, com QR Code).`), botao('👤', perfil.pix ? 'Conferir meu Pix' : 'Colocar meu Pix', () => ir('config/perfil'))));

    montarTela({
      titulo: 'Cobrar etapa', ajuda: 'cobrar', corpo,
      voltar: { acao: () => ir('orc-ver/' + orc.id) },
      proximo: div.bloqueio ? null : {
        ico: '✔', texto: 'Confirmar cobrança',
        acao: async () => {
          const ok = await confirmar(`Confirmar a cobrança da etapa "${etapa.nome}"? Você recebe ${brl(div.parteResponsavel)}${div.parteParceiro ? ` e ${parceiro.nome} ${brl(div.parteParceiro)}` : ''}. Depois a etapa fica travada.`, { sim: 'Sim, confirmar' });
          if (!ok) return;
          const { bloqueio, ...guardar } = div;
          etapa.divisao = { ...guardar, parceiroNome: parceiro?.nome || null };
          etapa.situacao = 'cobrada';
          etapa.cobradaEm = new Date().toISOString();
          etapa.reciboEnviado = false;
          if (div.parteResponsavel > 0) {
            const rec = novoRecebimento({
              orcamentoId: orc.id, etapaId: etapa.id,
              descricao: `Orçamento Nº ${orc.numero} — etapa ${etapa.nome}`,
              valor: div.parteResponsavel,
              tomador: { nome: cliente?.nome || '', cpf: cliente?.cpf || '' },
              pedeNota: !!cliente?.pedeNota
            });
            await salvarRecebimento(rec);
            etapa.recebimentoId = rec.id;
          }
          orc.situacao = orc.etapas.every(e => e.situacao !== 'aberta') ? 'concluido' : 'andamento';
          await salvarOrcamento(orc);
          recado('✔ Etapa cobrada');
          recarregar();
        }
      }
    });
    return;
  }

  // ---------- etapa já cobrada (travada) ----------
  const div = etapa.divisao;
  const parc = div.parteParceiro ? (parceiro || { nome: div.parceiroNome || 'Parceiro', cnpj: '', pix: '' }) : null;
  // o cliente pode já ter pago uma parte: cobra só o que falta
  const recebido = (await listarRecebimentos()).filter(x => x.orcamentoId === orc.id && x.etapaId === etapa.id && x.situacao === 'recebido').reduce((s, x) => s + x.valor, 0);
  const dados = { perfil, parceiro: parc, cliente, orc, etapa, divisao: div, recebido };
  const pagar = pagamentos(dados);

  corpo.push(h('p', {}, '🔒 ', h('strong', {}, `Cobrada em ${dataBR(diaDe(etapa.cobradaEm))}`)),
    h('div', { class: 'cartao' },
      linha('Valor da etapa', brl(div.valorEtapa)),
      ...linhasExtras(etapa),
      div.descontoEntrada ? linha('Parte da entrada', '− ' + brl(div.descontoEntrada)) : null,
      linha('O cliente paga agora', brl(div.aCobrar), true),
      linha(`${perfil.nome || 'Você'} (você)`, brl(div.parteResponsavel)),
      recebido ? linha('Você já recebeu', '− ' + brl(recebido)) : null,
      parc ? linha(`${parc.nome} (${div.dias} ${div.dias === 1 ? 'dia' : 'dias'})`, brl(div.parteParceiro)) : null),
    recebido >= div.parteResponsavel && div.parteResponsavel ? h('div', { class: 'aviso bom' }, h('p', {}, '✔ Você já recebeu a sua parte desta etapa.')) : null,
    pagar.length ? h('h3', {}, '1. Mandar para o cliente') : null,
    pagar.length ? botao('💬', 'Mandar mensagem no WhatsApp', () => abrirWhatsApp(cliente?.telefone, textoCobranca(dados)), 'btn-principal') : null,
    pagar.length ? botao('📄', 'Mandar PDF com o QR Code', async () => {
      const { blob, nome } = pdfCobranca(dados);
      const r = await compartilharArquivo(blob, nome);
      if (r === 'baixado') recado('📄 PDF salvo na pasta Downloads', 3000);
    }) : null);

  if (pagar.length) {
    corpo.push(h('h3', {}, `2. Mandar o código Pix${pagar.length > 1 ? ' (um de cada)' : ''}`),
      h('p', { class: 'pequeno' }, 'O código vai sozinho em outra mensagem: assim o cliente só copia, cola no app do banco e paga.'));
    for (const p of pagar) {
      const meu = p.pessoa === perfil;
      corpo.push(cartaoPix({ pessoa: p.pessoa, valor: p.valor, id: idPix(orc, etapa), telefone: cliente?.telefone })
        || h('div', { class: 'aviso' }, h('p', {}, `${p.pessoa.pix ? 'Confira' : 'Falta'} a chave Pix ${meu ? 'sua' : 'de ' + p.pessoa.nome} para gerar o código de ${brl(p.valor)}.`),
          botao(meu ? '👤' : '🤝', p.pessoa.pix ? 'Conferir a chave' : 'Colocar a chave', () => ir(meu ? 'config/perfil' : 'parceiro'), 'btn-pequeno')));
    }
  }

  if (parc) {
    corpo.push(h('h3', {}, `${pagar.length ? 3 : 1}. Mandar o recibo para ${parc.nome}`),
      h('p', {}, `É um arquivo para o app de ${parc.nome}: lá ele lança os ${brl(div.parteParceiro)} e a nota fiscal dele. Mande pelo WhatsApp para ele.`),
      etapa.reciboEnviado ? h('p', { class: 'pequeno' }, '✔ Recibo já mandado.') : null,
      botao('🤝', etapa.reciboEnviado ? 'Mandar o recibo de novo' : 'Mandar recibo para o parceiro', async () => {
        const { blob, nome } = reciboEtapa(dados);
        const r = await compartilharArquivo(blob, nome, `Recibo da etapa ${etapa.nome}: abra no app em Dinheiro recebido → Receber recibo do parceiro.`);
        if (r === 'cancelado') return;
        if (r === 'baixado') recado('Arquivo salvo na pasta Downloads. Mande ele pelo WhatsApp.', 4000);
        etapa.reciboEnviado = true;
        await salvarOrcamento(orc);
        recarregar();
      }, etapa.reciboEnviado ? '' : 'btn-principal'));
  }

  corpo.push(h('h3', {}, 'Errou alguma coisa?'),
    botao('🔓', 'Destravar para corrigir', async () => {
      // todos os recebimentos desta etapa (pode ter sido pago em partes)
      const daEtapa = (await listarRecebimentos()).filter(x => x.orcamentoId === orc.id && x.etapaId === etapa.id);
      if (daEtapa.some(x => x.situacao === 'recebido')) {
        recado('Você já marcou que recebeu o dinheiro desta etapa. Primeiro desfaça em "Dinheiro recebido".', 5000);
        return;
      }
      let msg = `Destravar a etapa "${etapa.nome}" para corrigir os dias ou valores? A cobrança vai ser feita de novo.`;
      if (etapa.reciboEnviado) msg += ` O recibo já foi mandado para ${parc?.nome || 'o parceiro'}: avise ele para apagar esse recebimento no app dele e mande o recibo novo depois.`;
      if (!await confirmar(msg, { sim: 'Sim, destravar', icoSim: '🔓', perigo: true })) return;
      for (const x of daEtapa) await apagarRecebimento(x.id);
      etapa.situacao = 'aberta';
      etapa.divisao = null; etapa.cobradaEm = null; etapa.reciboEnviado = false; etapa.recebimentoId = null;
      orc.situacao = 'andamento';
      await salvarOrcamento(orc);
      recado('🔓 Etapa destravada');
      recarregar();
    }, 'btn-perigo'));

  montarTela({ titulo: 'Cobrança da etapa', ajuda: 'cobrar', corpo, voltar: { acao: () => ir('orc-ver/' + orc.id) } });
}
