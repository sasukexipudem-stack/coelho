// inicio.js — tela inicial: dinheiro do mês em destaque, o que lançar, o que tem hoje, o que precisa de atenção, obras com andamento e limite do MEI.
import { h, botao, montarTela, ir, confirmar, itemLista, lista, secao, tijolos } from '../ui.js';
import { receber } from './mais.js';
import { temExemplo, apagarExemplo } from '../exemplo.js';
import { carregarObrigacoes } from '../lembretes.js';
import { obrigacoesUrgentes } from '../obrigacoes.js';
import { textoPrazo } from './obrigacoes.js';
import { precisaLembrarBackup, diasSemBackup } from '../backup.js';
import { lerPerfil, lerConfig, lerMeta, lerReserva, regras, listarOrcamentos, listarClientes, listarRecebimentos, listarMovimentos, listarContas, listarDividas, SITUACOES_ORCAMENTO } from '../dados.js';
import { tetoDoAno, tetoComTolerancia, faixaTeto, projecaoAnual, totalOrcamento } from '../calculos.js';
import { resumoMes } from '../financas.js';
import { guardado } from '../reserva.js';
import { situacaoConta } from './contas.js';
import { carregarGastar, cartaoGastar } from './gastar.js';
import { linhaReserva } from './reserva.js';
import { carregarAgenda, linhasDoDia, avisosDaAgenda, diaCurto } from './agenda.js';
import { brl, hojeISO, nomeMes } from '../formato.js';

const TEXTO_FAIXA = {
  verde: 'Tudo certo. Você está longe do limite.',
  amarelo: 'Você já usou mais de 70% do limite do ano. Se achar que vai passar, fale com um contador.',
  vermelho: 'Cuidado: você está perto do limite do MEI. Fale com um contador antes de receber mais.',
  passou: 'Você passou do limite do MEI. Até 20% acima, você paga a diferença e vira microempresa (ME) no ano que vem. Procure um contador.',
  grave: 'Você passou mais de 20% do limite. O MEI pode ser cancelado desde o começo do ano. Procure um contador agora.'
};

/** Soma o que foi recebido no ano (só o que conta no faturamento de quem usa este celular). */
function recebidoNoAno(lista, ano) {
  return lista.filter(r => r.situacao === 'recebido' && (r.data || '').startsWith(String(ano))).reduce((s, r) => s + (r.valor || 0), 0);
}

function cartaoTeto(perfil, recebido, hoje) {
  const ano = Number(hoje.slice(0, 4));
  const r = regras(ano);

  if (!perfil.temMEI) {
    return h('div', { class: 'aviso' },
      h('p', {}, 'Você está sem MEI. Em Impostos o app mostra quanto você paga como autônomo e quanto pagaria com o MEI.'),
      h('div', { class: 'atalhos' },
        botao('🧾', 'Ver meus impostos', () => ir('impostos'), 'btn-pequeno'),
        botao('🏢', 'Colocar ou abrir o MEI', () => ir('config/perfil'), 'btn-pequeno')));
  }
  const teto = tetoDoAno(r, ano, perfil.dataAbertura);
  if (!teto) {
    return h('div', { class: 'cartao' },
      h('h3', {}, `Limite do MEI em ${ano}`),
      h('p', {}, `Seu MEI começa a contar em ${perfil.dataAbertura.slice(0, 4)}. A barra do limite aparece a partir daí.`));
  }
  const { pct, faixa } = faixaTeto(recebido, teto, r.toleranciaExcesso);
  const proj = projecaoAnual(recebido, hoje, perfil.dataAbertura);
  return h('div', { class: 'cartao' },
    h('div', { class: 'linha-valor', style: 'border:0;padding:0' }, h('strong', {}, `Limite do MEI em ${ano}`), h('strong', { class: { verde: 'valor-pos', amarelo: 'valor-atencao' }[faixa] || 'valor-neg' }, `${Math.round(pct * 100)}%`)),
    h('div', { class: 'barra', role: 'img', 'aria-label': `${Math.round(pct * 100)} por cento do limite` },
      h('div', { class: faixa, style: `width:${Math.min(100, pct * 100)}%` })),
    h('p', { class: 'pequeno' }, `${brl(recebido)} de ${brl(teto)}` + (recebido > 0 && !proj.poucosDados ? ` · no ritmo atual, ${brl(proj.valor)} no fim do ano` : '')),
    faixa === 'verde' ? null : h('p', { class: faixa === 'amarelo' ? 'valor-atencao' : 'erro' }, TEXTO_FAIXA[faixa]),
    faixa === 'passou' || faixa === 'grave'
      ? h('p', { class: 'pequeno' }, `Limite com a margem de 20%: ${brl(tetoComTolerancia(r, teto))}.`)
      : null,
    faixa === 'verde' ? null : botao('🚀', faixa === 'passou' || faixa === 'grave' ? 'O que fazer: virar ME' : 'E se eu passar do limite?', () => ir('virar-me'), 'btn-pequeno'));
}

/** Faixa laranja quando os dados de exemplo estão carregados (para ninguém achar que é de verdade). */
async function avisoExemplo() {
  if (!await temExemplo()) return null;
  return h('div', { class: 'aviso aviso-exemplo faixa-exemplo' },
    h('span', {}, '🧪 Dados de exemplo (não são de verdade)'),
    botao('🧹', 'Tirar', async () => {
      if (!await confirmar('Tirar todos os dados de exemplo? Os orçamentos e recebimentos que você fez de verdade continuam. Seus dados e preços voltam a ser como eram antes do exemplo.', { sim: 'Sim, tirar', icoSim: '🧹' })) return;
      await apagarExemplo();
      // recarrega: se o assistente ainda não tinha sido feito, o app volta para ele
      location.replace('#/inicio');
      location.reload();
    }, 'btn-pequeno'));
}

/** Itens de "Precisa de atenção": cada um vira uma linha clicável. */
async function pendencias({ config, r, recebimentos, orcamentos, clientes, contas, movimentos, hoje, obrigacoes: { lista: obrig, notas } }) {
  const itens = [];
  const add = (ico, titulo, sub, rota, ruim) => itens.push(itemLista({ ico, titulo, sub, tom: ruim ? 'ruim' : 'atencao', acao: () => ir(rota) }));
  if (r.aproximado) add('⚠️', `Regras do MEI de ${hoje.slice(0, 4)} ainda não estão no app`, 'Os valores podem estar errados. Atualize o app.', 'impostos', true);
  if (!config.diaria) add('💵', 'Falta colocar o valor da sua diária', 'Sem ela o orçamento não calcula', 'precos');
  else {
    const semPreco = config.servicos.filter(s => !s.preco).length;
    if (semPreco) add('💵', semPreco === 1 ? '1 serviço sem preço' : `${semPreco} serviços sem preço`, 'Meus preços', 'precos');
  }
  for (const o of obrigacoesUrgentes(obrig).slice(0, 4)) {
    add(o.situacao === 'atrasado' ? '⚠️' : '⏰', o.titulo, textoPrazo(o, hoje), o.tipo === 'das' ? 'das/' + o.ref : o.tipo === 'dasn' ? 'dasn/' + o.ref : 'relatorio/' + o.ref, o.situacao === 'atrasado');
  }
  if (notas.length) add('🧾', `${notas.length} ${notas.length === 1 ? 'nota fiscal para emitir' : 'notas fiscais para emitir'}`, 'Passo a passo com os dados prontos', 'notas');
  const mes = hoje.slice(0, 7);
  const contasAbertas = contas.filter(c => c.ativa !== false).map(c => ({ c, ...situacaoConta(c, mes, movimentos, hoje) }))
    .filter(x => x.situacao === 'atrasada' || (x.situacao === 'aberta' && x.vence <= somarDiasISO(hoje, 3)));
  for (const { c, situacao } of contasAbertas.slice(0, 3)) add(situacao === 'atrasada' ? '⚠️' : '🗓️', `${c.nome}: ${brl(c.valor)}`, situacao === 'atrasada' ? `Venceu dia ${c.dia}` : `Vence dia ${c.dia}`, 'financas', situacao === 'atrasada');
  const meta = await lerMeta('backup');
  const deVerdade = (l) => l.some(x => !x.exemplo && !String(x.reciboId || '').startsWith('exemplo-'));
  if (precisaLembrarBackup({ ultimo: meta.ultimo, hoje, temDados: deVerdade(orcamentos) || deVerdade(recebimentos) || deVerdade(clientes) })) {
    const d = diasSemBackup(meta.ultimo, hoje);
    add('💾', d === null ? 'Você ainda não fez backup' : `Faz ${d} dias sem backup`, 'Se perder o celular, perde tudo', 'backup');
  }
  return itens;
}

function somarDiasISO(iso, n) {
  const [a, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, d + n)).toISOString().slice(0, 10);
}

export async function mostrar() {
  const hoje = hojeISO();
  const ano = Number(hoje.slice(0, 4));
  const mes = hoje.slice(0, 7);
  const [perfil, config, recebimentos, orcamentos, clientes, movimentos, contas, dividas, reserva, obrigacoes] = await Promise.all([
    lerPerfil(), lerConfig(), listarRecebimentos(), listarOrcamentos(), listarClientes(), listarMovimentos(), listarContas(), listarDividas(), lerReserva(), carregarObrigacoes()]);
  const gastar = await carregarGastar({ movimentos, contas, dividas, obrigacoes: obrigacoes.lista });
  const r = regras();
  const nomeCliente = (id) => clientes.find(c => c.id === id)?.nome || 'Sem cliente';
  const resumo = resumoMes({ mes, recebimentos, movimentos });
  const aReceber = recebimentos.filter(x => x.situacao === 'a-receber');
  const devendo = dividas.filter(d => d.saldo > 0);
  const ativos = orcamentos.filter(o => ['andamento', 'aprovado', 'enviado', 'rascunho'].includes(o.situacao))
    .sort((a, b) => ['andamento', 'aprovado', 'enviado', 'rascunho'].indexOf(a.situacao) - ['andamento', 'aprovado', 'enviado', 'rascunho'].indexOf(b.situacao));
  const ag = await carregarAgenda({ hoje });
  const temHoje = linhasDoDia(ag, hoje);
  const itens = [...await pendencias({ config, r, recebimentos, orcamentos, clientes, contas, movimentos, hoje, obrigacoes }), ...avisosDaAgenda(ag, mostrar).slice(0, 4)];
  const m = Number(hoje.slice(5, 7));
  const parteMes = (rotulo, valor, rota) => h('button', { type: 'button', onClick: () => ir(rota) }, h('small', {}, rotulo), h('strong', {}, valor));

  montarTela({
    titulo: perfil.nome ? `Olá, ${perfil.nome.split(' ')[0]}!` : 'Olá!',
    ajuda: 'inicio',
    corpo: [
      h('section', { class: 'mes', 'aria-label': 'Resumo do mês' },
        h('button', { type: 'button', class: 'mes-total', onClick: () => ir('recebimentos') },
          h('small', {}, `Recebido em ${nomeMes(m).toLowerCase()}`), h('strong', {}, brl(resumo.pj.entrou))),
        h('div', { class: 'mes-partes' },
          parteMes('Falta receber', brl(aReceber.reduce((s, x) => s + x.valor, 0)), 'recebimentos'),
          gastar ? parteMes('Você tem hoje', brl(gastar.tem), 'gastar')
            : parteMes(resumo.pf.sobra < 0 ? 'Faltou na sua conta' : 'Sobrou na sua conta', brl(Math.abs(resumo.pf.sobra)), 'financas'))),
      h('div', { class: 'lancar' },
        botao('📝', 'Novo orçamento', () => ir('novo-orcamento')),
        botao('💰', 'Recebi', receber),
        botao('➖', 'Gastei', () => ir('movimento/novo/saida'))),
      cartaoGastar(gastar),
      await avisoExemplo(),

      temHoje.length ? secao(`Hoje, ${diaCurto(hoje)}`, { texto: 'Agenda', acao: () => ir('agenda') }) : null,
      temHoje.length ? lista(temHoje) : null,

      itens.length ? secao(`Precisa de atenção (${itens.length})`) : null,
      itens.length ? lista(itens) : null,

      secao('Obras e orçamentos', { texto: 'Ver todos', acao: () => ir('orcs') }),
      lista(ativos.slice(0, 5).map(o => {
        const s = SITUACOES_ORCAMENTO[o.situacao];
        const emObra = ['andamento', 'aprovado'].includes(o.situacao);
        return itemLista({
          ico: s.ico, tom: emObra ? 'marca' : '', titulo: nomeCliente(o.clienteId), sub: `Nº ${o.numero} · ${s.nome}`,
          extra: emObra ? tijolos(o.etapas.filter(e => e.situacao === 'cobrada').length, o.etapas.length) : null,
          valor: brl(totalOrcamento(o)), acao: () => ir(o.situacao === 'rascunho' ? `orc/${o.id}/resumo` : 'orc-ver/' + o.id)
        });
      }), 'Nenhuma obra em aberto. Toque em "Novo orçamento".'),

      secao('Limite, dívidas e reserva'),
      cartaoTeto(perfil, recebidoNoAno(recebimentos, ano), hoje),
      lista([
        devendo.length ? itemLista({
          ico: '💳', titulo: 'Dívidas', sub: `${devendo.length} em aberto · ver o plano para sair delas`,
          valor: brl(devendo.reduce((s, x) => s + x.saldo, 0)), classeValor: 'valor-neg', acao: () => ir('dividas')
        }) : null,
        linhaReserva({ config: reserva, guarda: guardado({ movimentos, inicial: reserva.inicial }) })
      ].filter(Boolean)),

      lista([itemLista({ ico: '📚', titulo: 'Aprenda a cuidar do dinheiro', sub: 'Conta da empresa, impostos, imposto de renda e dívidas', acao: () => ir('aprender') })])
    ]
  });
}
