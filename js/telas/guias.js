// guias.js — passo a passo do DAS (#/das/<AAAA-MM competência>) e da declaração anual DASN-SIMEI (#/dasn/<ano>).
// O app não paga nem declara nada: mostra o caminho no site do governo e deixa os dados prontos para copiar.
import { h, botao, botaoLink, montarTela, campoCopiar, recado, ir } from '../ui.js';
import { lerPerfil, listarRecebimentos, listarFeitos, marcarFeito, obrigacoesDesde, listarMovimentos, regras } from '../dados.js';
import { dasMensal, recebidoPorMes } from '../calculos.js';
import { guardado } from '../reserva.js';
import { valorParaSite, somarMeses } from '../obrigacoes.js';
import { brl, nomeMes } from '../formato.js';

function passo(n, titulo, ...filhos) {
  return h('section', { class: 'cartao passo' },
    h('h3', {}, h('span', { class: 'numero', 'aria-hidden': 'true' }, String(n)), titulo), ...filhos);
}

/** Botão "Já fiz" que liga/desliga a marca no checklist. */
async function botaoFeito(id, textoFazer, textoFeito, aoMudar, aviso = '✔ Marcado como feito') {
  const feitos = await listarFeitos();
  const feito = feitos.has(id);
  return feito
    ? h('div', {},
      h('div', { class: 'aviso bom' }, h('p', {}, '✔ ' + textoFeito)),
      botao('↩️', 'Errei: ainda não fiz', async () => { await marcarFeito(id, false); aoMudar(); }, 'btn-pequeno'))
    : botao('✅', textoFazer, async () => { await marcarFeito(id, true); recado(aviso, 3500); ir('obrigacoes'); }, 'btn-principal');
}

export async function mostrarDAS([comp]) {
  if (!/^\d{4}-\d{2}$/.test(comp || '')) { ir('obrigacoes'); return; }
  const [perfil, movimentos] = await Promise.all([lerPerfil(), listarMovimentos()]);
  const separado = guardado({ movimentos }).das[comp] || 0;
  const r = regras(Number(comp.slice(0, 4)));
  const vence = `${String(r.das.vencimentoDia).padStart(2, '0')}/${somarMeses(comp, 1).slice(5, 7)}/${somarMeses(comp, 1).slice(0, 4)}`;
  const nome = nomeMes(Number(comp.slice(5, 7)));
  montarTela({
    titulo: 'Pagar o DAS',
    ajuda: 'das',
    corpo: [
      h('div', { class: 'cartao' },
        h('h2', {}, `DAS de ${nome} de ${comp.slice(0, 4)}`),
        h('div', { class: 'linha-valor' }, h('span', {}, 'Valor'), h('strong', { class: 'destaque' }, brl(dasMensal(r)))),
        h('div', { class: 'linha-valor' }, h('span', {}, 'Vence'), h('strong', {}, vence)),
        separado > 0 ? h('div', { class: 'linha-valor' }, h('span', {}, '🐷 Já separado'), h('strong', { class: 'valor-pos' }, brl(separado))) : null),
      h('p', { class: 'instrucao' }, 'O DAS é o boleto do MEI. É o mesmo valor todo mês, tendo trabalho ou não. Ele paga o INSS (sua aposentadoria) e o imposto.'),
      passo(1, 'Abra o site do DAS (PGMEI)', botaoLink('🌐', 'Abrir o PGMEI', r.links.pgmei)),
      passo(2, 'Coloque o seu CNPJ', campoCopiar('CNPJ', (perfil.cnpj || '').replace(/[^0-9A-Za-z]/g, ''), { mostrar: perfil.cnpj }),
        h('p', {}, 'Toque em "Continuar". Se pedir, marque "Não sou robô" (isso é com você).')),
      passo(3, 'Gere o boleto',
        h('p', {}, `Toque em "Emitir Guia de Pagamento (DAS)". Escolha o ano ${comp.slice(0, 4)}, marque o mês de ${nome} e toque em "Apurar / Gerar DAS".`)),
      passo(4, 'Pague',
        h('p', {}, 'O boleto tem um QR code do Pix e o código de barras. Pague pelo app do banco (Pix é o mais fácil).'),
        h('p', { class: 'pequeno' }, `Se o valor do site for diferente de ${brl(dasMensal(r))}, pague o do site: depois do vencimento vem com multa.`)),
      passo(5, 'Marque aqui', await botaoFeito(`das-${comp}`, 'Já paguei este DAS', `DAS de ${nome} pago.`, () => mostrarDAS([comp]), '✔ DAS pago. O gasto já entrou em Finanças.')),
      h('p', { class: 'pequeno' }, 'Dica: dá para pôr o DAS em débito automático no próprio PGMEI. Aí todo mês é só conferir e marcar aqui.')
    ],
    voltar: { acao: () => ir('obrigacoes') }
  });
}

export async function mostrarDASN([anoTxt]) {
  const ano = Number(anoTxt);
  if (!ano) { ir('obrigacoes'); return; }
  const [perfil, recebimentos, desde] = await Promise.all([lerPerfil(), listarRecebimentos(), obrigacoesDesde()]);
  const r = regras(ano + 1);
  const total = recebidoPorMes(recebimentos, ano).reduce((s, v) => s + v, 0);
  const incompleto = desde > `${ano}-01`;
  const [dia, mes] = r.dasnPrazo.split('/');
  montarTela({
    titulo: 'Declaração anual',
    ajuda: 'dasn',
    corpo: [
      h('div', { class: 'cartao' },
        h('h2', {}, `DASN-SIMEI de ${ano}`),
        h('div', { class: 'linha-valor' }, h('span', {}, `Recebido em ${ano}`), h('strong', { class: 'destaque' }, brl(total))),
        h('div', { class: 'linha-valor' }, h('span', {}, 'Prazo'), h('strong', {}, `${dia}/${mes}/${ano + 1}`))),
      h('p', { class: 'instrucao' }, 'Uma vez por ano o MEI conta para o governo quanto recebeu no ano anterior. É rápido e de graça.'),
      incompleto
        ? h('div', { class: 'aviso ruim' }, h('p', {}, `Atenção: o app só tem o que você lançou desde ${nomeMes(Number(desde.slice(5, 7)))} de ${desde.slice(0, 4)}. Some o que recebeu antes disso.`))
        : null,
      passo(1, 'Abra o site da declaração', botaoLink('🌐', 'Abrir a DASN-SIMEI', r.links.dasn)),
      passo(2, 'Coloque o seu CNPJ', campoCopiar('CNPJ', (perfil.cnpj || '').replace(/[^0-9A-Za-z]/g, ''), { mostrar: perfil.cnpj }),
        h('p', {}, 'Toque em "Continuar".')),
      passo(3, 'Escolha o ano', h('p', {}, `Escolha "Declaração Anual – Original" e o ano-calendário ${ano}.`)),
      passo(4, 'Coloque os valores',
        campoCopiar('Receita bruta total', valorParaSite(total), { mostrar: brl(total) }),
        campoCopiar('Receita de prestação de serviços', valorParaSite(total), { mostrar: brl(total) }),
        h('p', {}, 'Comércio e indústria: 0,00 (você só presta serviço).')),
      passo(5, 'Empregado', h('p', {}, 'Na pergunta "Teve empregado?", responda Não (o parceiro tem MEI dele, não é empregado).')),
      passo(6, 'Envie e guarde', h('p', {}, 'Toque em "Transmitir". Baixe o recibo e guarde (pode mandar para você mesmo no WhatsApp).'),
        await botaoFeito(`dasn-${ano}`, 'Já mandei a declaração', `Declaração de ${ano} enviada.`, () => mostrarDASN([anoTxt])))
    ],
    voltar: { acao: () => ir('obrigacoes') }
  });
}
