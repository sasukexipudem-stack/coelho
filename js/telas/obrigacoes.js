// obrigacoes.js (tela) — "Obrigações do mês" (#/obrigacoes): DAS, relatório mensal, notas para emitir,
// declaração anual (DASN) e o lembrete do celular. As regras dos prazos ficam em js/obrigacoes.js.
import { h, botao, montarTela, recado, ir, selo } from '../ui.js';
import { marcarFeito } from '../dados.js';
import { carregarObrigacoes, estadoLembretes, ligarLembretes, desligarLembretes } from '../lembretes.js';
import { diasAte } from '../obrigacoes.js';
import { brl, dataBR } from '../formato.js';

const ICONE = { das: '💳', relatorio: '📊', dasn: '📋' };
const SELO = {
  atrasado: ['⚠️ Atrasado', 'sit-recusado'],
  urgente: ['⏰ Está chegando', 'sit-urgente'],
  aberto: ['📅 Este mês', ''],
  futuro: ['🗓️ Próximo', ''],
  feito: ['✔ Feito', 'nota-ok']
};

/** Texto do prazo: "vence amanhã", "venceu há 3 dias", "até 20/12". */
export function textoPrazo(o, hoje) {
  const d = diasAte(hoje, o.prazo);
  if (o.situacao === 'feito') return `prazo era ${dataBR(o.prazo)}`;
  if (d < 0) return `venceu em ${dataBR(o.prazo)} (há ${-d} ${d === -1 ? 'dia' : 'dias'})`;
  if (d === 0) return 'vence HOJE';
  if (d === 1) return 'vence amanhã';
  return `até ${dataBR(o.prazo)} (faltam ${d} dias)`;
}

function rotaDe(o) {
  return o.tipo === 'das' ? 'das/' + o.ref : o.tipo === 'dasn' ? 'dasn/' + o.ref : 'relatorio/' + o.ref;
}

async function cartaoLembrete(aoMudar) {
  const estado = await estadoLembretes();
  const textos = {
    'sem-aviso': 'Este celular não deixa o app mandar aviso. Os lembretes aparecem aqui e na tela inicial.',
    negado: 'Os avisos do app estão bloqueados no Chrome. Para ligar: Chrome → ⋮ → Configurações → Configurações do site → Notificações.',
    'pode-pedir': 'O app pode avisar no celular quando o DAS, o relatório ou a declaração estiverem perto de vencer.',
    ligado: '✔ Lembrete ligado: o celular avisa uns dias antes de cada prazo.',
    'so-com-app-aberto': '✔ Avisos ligados. Para o celular avisar mesmo com o app fechado, instale o app na tela inicial (o Chrome só deixa assim).'
  };
  return h('div', { class: 'cartao' },
    h('h3', {}, '🔔 Lembrete no celular'),
    h('p', { 'data-falar': '' }, textos[estado]),
    estado === 'pode-pedir'
      ? botao('🔔', 'Ligar o lembrete', async () => {
        const r = await ligarLembretes();
        recado(r === 'negado' ? 'O Chrome bloqueou o aviso.' : r === 'pode-pedir' ? 'Não ligou. Tente de novo e toque em "Permitir".' : '✔ Lembrete ligado', 3500);
        aoMudar();
      }, 'btn-principal')
      : null,
    estado === 'ligado' || estado === 'so-com-app-aberto'
      ? botao('🔕', 'Desligar o lembrete', async () => { await desligarLembretes(); aoMudar(); }, 'btn-pequeno')
      : null);
}

export async function mostrar() {
  const { perfil, lista, notas, hoje } = await carregarObrigacoes();
  const recarregar = () => mostrar();
  const corpo = [];

  if (!perfil.temMEI || !perfil.dataAbertura) {
    corpo.push(h('div', { class: 'aviso' },
      h('p', { 'data-falar': '' }, !perfil.temMEI
        ? 'Você ainda não tem MEI. Quando abrir, coloque o CNPJ e a data de abertura em Meus dados: aí o app mostra o DAS, o relatório e a declaração.'
        : 'Falta a data de abertura do MEI em Meus dados. Sem ela, o app não sabe de quais meses é o DAS.'),
      botao('👤', 'Abrir Meus dados', () => ir('config/perfil'))));
  }

  const cartao = (o) => {
    const [txtSelo, classeSelo] = SELO[o.situacao];
    const marcar = o.tipo === 'relatorio' && o.situacao !== 'futuro';
    return h('div', { class: 'cartao obrigacao ' + o.situacao },
      h('h3', { class: 'titulo-obrigacao' }, `${ICONE[o.tipo]} ${o.titulo}`),
      h('p', {}, selo(txtSelo, classeSelo), ' ', h('span', { class: 'pequeno' }, textoPrazo(o, hoje))),
      o.valor && o.tipo === 'das' ? h('p', {}, 'Valor: ', h('strong', {}, brl(o.valor))) : null,
      o.valor && o.tipo === 'dasn' ? h('p', {}, 'Recebido no ano: ', h('strong', {}, brl(o.valor))) : null,
      o.situacao === 'feito'
        ? botao('↩️', 'Desfazer (ainda não fiz)', async () => { await marcarFeito(o.id, false); recarregar(); }, 'btn-pequeno')
        : h('div', { class: 'linha-acoes' },
          botao('👉', o.tipo === 'das' ? 'Como pagar' : o.tipo === 'dasn' ? 'Como declarar' : 'Abrir o relatório', () => ir(rotaDe(o)), o.situacao === 'futuro' ? '' : 'btn-principal'),
          marcar ? botao('✅', 'Já guardei', async () => { await marcarFeito(o.id, true); recado('✔ Marcado', 2500); recarregar(); }) : null));
  };

  const atrasados = lista.filter(o => o.situacao === 'atrasado');
  const agora = lista.filter(o => ['urgente', 'aberto'].includes(o.situacao) || (o.situacao === 'feito' && o.prazo.slice(0, 7) === hoje.slice(0, 7)));
  const proximos = lista.filter(o => o.situacao === 'futuro');

  if (atrasados.length) {
    corpo.push(h('h2', {}, '⚠️ Atrasados'),
      h('p', { class: 'pequeno' }, atrasados.some(o => o.tipo !== 'relatorio') ? 'Faça o quanto antes: o DAS e a declaração atrasados vêm com multa.' : 'Faça o quanto antes.'),
      ...atrasados.map(cartao));
  }
  corpo.push(h('h2', {}, '📅 Agora'));
  if (!agora.length && !notas.length) corpo.push(h('p', { class: 'pequeno' }, 'Nada para fazer agora.'));
  corpo.push(...agora.map(cartao));
  corpo.push(h('div', { class: 'cartao obrigacao ' + (notas.length ? 'urgente' : 'feito') },
    h('strong', {}, `🧾 Notas fiscais para emitir: ${notas.length}`),
    h('p', { class: 'pequeno' }, notas.length ? 'Cada dinheiro recebido pede uma nota. O app mostra o passo a passo.' : '✔ Todo dinheiro recebido tem nota.'),
    notas.length ? botao('🧾', 'Ver as notas para emitir', () => ir('notas'), 'btn-principal') : null));
  if (proximos.length) corpo.push(h('h2', {}, '🗓️ Próximos'), ...proximos.map(cartao));
  corpo.push(await cartaoLembrete(recarregar));

  montarTela({ titulo: 'Obrigações do mês', ajuda: 'obrigacoes', corpo, voltar: { acao: () => ir('inicio') } });
}
