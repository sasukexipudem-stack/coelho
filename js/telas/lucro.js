// lucro.js (tela) — quanto cada obra rende por dia trabalhado.
// #/lucro: todas as obras, da que rende mais para a que rende menos · #/lucro/<orcId>: a conta de uma, linha por linha, com os gastos dela.
// A conta fica em js/lucro.js. Também exporta o resumo que aparece no detalhe do orçamento.
import { h, botao, montarTela, ir, selo, secao, lista, itemLista, kpi, campoContador } from '../ui.js';
import { lerConfig, salvarOrcamento, listarMovimentos, listarRecebimentos, regras } from '../dados.js';
import { custoPorDia } from '../calculos.js';
import { contaDaObra, mediaPorDia, nivelPorDia, SITUACOES_COM_CONTA } from '../lucro.js';
import { carregarAgenda } from './agenda.js';
import { carregarOrc } from './orcamento.js';
import { itemMovimento } from './financas.js';
import { brl } from '../formato.js';

const dias = (n) => `${String(n).replace('.', ',')} ${n === 1 ? 'dia' : 'dias'}`;
const COR = { bom: 'valor-pos', atencao: 'valor-atencao', ruim: 'valor-neg' };

/** Junta o que a conta precisa. conta(orc) devolve o resultado de js/lucro.js. */
async function carregarContas() {
  const [ag, config, movimentos] = await Promise.all([carregarAgenda(), lerConfig(), listarMovimentos()]);
  const custoDia = custoPorDia(config.custos, regras(), config.diasPorMes);
  return { ag, config, custoDia, conta: (orc) => contaDaObra({ orc, config, custoDia, parceiros: ag.parceiros, movimentos, diasAgenda: ag.diasMeus(orc.id) }) };
}

/** "R$ 62,00 a mais que a sua diária" */
function comparar(c, diaria) {
  if (c.sobra < 0) return 'Prejuízo: gasta mais do que recebe';
  if (c.porDia === null) return 'Sem dia seu nesta obra';
  if (!diaria) return '';
  const d = c.porDia - diaria;
  return d === 0 ? 'Igual à sua diária' : `${brl(Math.abs(d))} ${d > 0 ? 'a mais' : 'a menos'} que a sua diária`;
}

/** Barra de quanto rende por dia, com o risco da diária. cheia = valor que enche a barra (o mesmo em todas as linhas). */
function barraDia(c, diaria, cheia) {
  const pct = (v) => `${Math.max(0, Math.min(100, v / cheia * 100)).toFixed(1)}%`;
  return h('span', { class: 'barra-dia', 'aria-hidden': 'true' },
    h('i', { class: nivelPorDia(c.porDia, diaria), style: `width:${pct(c.porDia || 0)}` }),
    diaria ? h('b', { style: `left:${pct(diaria)}` }) : null);
}
const cheiaPara = (contas, diaria) => Math.max(diaria || 0, 1, ...contas.map(c => c.porDia || 0)) * 1.06;
const legendaDiaria = (diaria) => diaria ? h('p', { class: 'pequeno legenda-diaria' }, h('i', {}), `sua diária: ${brl(diaria)}`) : null;

/** Linha "Quanto rende" no detalhe do orçamento. */
export async function linhaLucro(orc) {
  const { conta, config } = await carregarContas();
  const c = conta(orc);
  const nivel = c.sobra < 0 ? 'ruim' : nivelPorDia(c.porDia, config.diaria);
  return lista([itemLista({
    ico: '📊', tom: nivel || 'marca', titulo: c.terminou ? 'Quanto rendeu para você' : 'Quanto deve render',
    sub: `${c.sobra < 0 ? 'Falta' : 'Sobra'} ${brl(Math.abs(c.sobra))}${c.dias ? ` em ${dias(c.dias)}` : ''}`,
    valor: brl(c.porDia ?? c.sobra), valorSub: c.porDia === null ? 'no total' : 'por dia', classeValor: COR[nivel] || '', acao: () => ir('lucro/' + orc.id)
  })]);
}

// ---------- todas as obras ----------

async function mostrarTodas() {
  const { ag, config, conta } = await carregarContas();
  const linhas = ag.orcs.filter(o => SITUACOES_COM_CONTA.includes(o.situacao)).map(orc => ({ orc, c: conta(orc) }))
    .sort((a, b) => (b.c.porDia ?? -Infinity) - (a.c.porDia ?? -Infinity));
  const prontas = linhas.filter(x => x.c.terminou), andando = linhas.filter(x => !x.c.terminou);
  const media = mediaPorDia((prontas.length ? prontas : andando).map(x => x.c));
  const cheia = cheiaPara(linhas.map(x => x.c), config.diaria);
  const linha = ({ orc, c }) => h('button', { type: 'button', class: 'linha-rende', onClick: () => ir('lucro/' + orc.id) },
    h('span', { class: 'topo-rende' }, h('strong', {}, ag.nome(orc)), h('strong', {}, c.porDia === null ? '—' : brl(c.porDia))),
    barraDia(c, config.diaria, cheia),
    h('span', { class: 'topo-rende pequeno' }, h('span', {}, comparar(c, config.diaria)), h('span', {}, c.dias ? dias(c.dias) : '')));

  montarTela({
    titulo: 'Quanto rende',
    ajuda: 'lucro',
    corpo: [
      h('p', { class: 'instrucao' }, 'Quanto sobra para você por dia em cada obra, depois de pagar parceiro, ajudante, transporte e gastos.'),
      h('div', { class: 'kpis' },
        kpi(prontas.length ? 'Média das terminadas' : 'Média prevista', media === null ? '—' : brl(media), { sub: 'por dia' }),
        kpi('Sua diária', config.diaria ? brl(config.diaria) : 'colocar', { sub: 'mudar nos preços', acao: () => ir('precos') })),
      linhas.length ? legendaDiaria(config.diaria) : null,
      andando.length ? secao('Em obra (previsão)') : null,
      andando.length ? h('div', { class: 'lista' }, ...andando.map(linha)) : null,
      prontas.length ? secao('Terminadas') : null,
      prontas.length ? h('div', { class: 'lista' }, ...prontas.map(linha)) : null,
      linhas.length ? null : lista([], 'Quando um orçamento for aprovado, ele aparece aqui com a conta.')
    ],
    voltar: { acao: () => ir('orcs') }
  });
}

// ---------- uma obra ----------

async function mostrarObra(id) {
  const orc = await carregarOrc(id);
  if (!orc) return;
  const [{ ag, config, custoDia, conta }, recebimentos] = await Promise.all([carregarContas(), listarRecebimentos()]);
  const falta = recebimentos.filter(r => r.orcamentoId === orc.id && r.situacao === 'a-receber').reduce((s, r) => s + r.valor, 0);
  const caixa = h('div');

  const desenhar = () => {
    const c = conta(orc);
    const nivel = c.sobra < 0 ? 'ruim' : nivelPorDia(c.porDia, config.diaria);
    const linha = (rot, valor, menos = true) => h('div', { class: 'linha-valor' }, h('span', {}, rot), h('strong', {}, `${menos ? '− ' : ''}${brl(valor)}`));
    const gasto = (nome, g) => !g.valor ? null : linha(`${nome} (${g.previsto ? 'previsto' : g.qtd === 1 ? '1 gasto lançado' : `${g.qtd} gastos lançados`})`, g.valor);
    caixa.replaceChildren(...[
      h('div', { class: 'cartao obra' },
        h('div', { class: 'obra-topo' }, h('h2', {}, ag.nome(orc)), selo(c.terminou ? '✅ Terminada' : '🧱 Previsão', c.terminou ? 'sit-concluido' : 'sit-andamento')),
        h('p', { class: 'obra-total' }, h('strong', {}, brl(c.porDia ?? c.sobra)), h('span', { class: 'pequeno' }, c.porDia === null ? ' no total' : ' por dia para você')),
        c.porDia === null ? null : barraDia(c, config.diaria, cheiaPara([c], config.diaria)),
        h('p', { class: `comparacao ${COR[nivel] || ''}` }, comparar(c, config.diaria)),
        c.porDia === null ? null : legendaDiaria(config.diaria)),

      h('div', { class: 'cartao' },
        h('h3', {}, 'A conta'),
        linha('Mão de obra', c.maoDeObra, false),
        c.parteParceiro ? linha('Parte do parceiro', c.parteParceiro) : null,
        gasto('Ajudante', c.ajudante),
        gasto('Transporte', c.transporte),
        c.outros.valor ? linha(`Outros gastos da obra (${c.outros.qtd})`, c.outros.valor) : null,
        c.fixo ? linha(`DAS e ferramentas (${dias(c.dias)} × ${brl(custoDia).replace(' ', '\u00a0')})`, c.fixo) : null,
        h('div', { class: 'linha-valor' }, h('strong', {}, c.sobra < 0 ? 'Falta' : 'Sobra para você'), h('strong', { class: 'destaque ' + (c.sobra < 0 ? 'valor-neg' : 'valor-pos') }, brl(Math.abs(c.sobra)))),
        c.dias ? h('div', { class: 'linha-valor' }, h('span', {}, `Dividido por ${dias(c.dias)}`), h('strong', {}, `${brl(c.porDia)} por dia`)) : null),

      falta ? h('p', { class: 'pequeno' }, `O cliente ainda tem ${brl(falta)} para pagar desta obra.`) : null
    ].filter(Boolean));
    return c;
  };
  const c = desenhar();

  const deOnde = { voce: 'Número que você colocou.', agenda: 'Contei pela agenda. Foi diferente? Mude aqui.', previsto: 'É o que estava no orçamento. Foi diferente? Mude aqui.' }[c.origemDias];
  montarTela({
    titulo: 'Quanto rende',
    ajuda: 'lucro',
    corpo: [
      caixa,
      c.terminou
        ? h('div', { class: 'cartao' }, campoContador({
          rotulo: 'Quantos dias você trabalhou nela?', dica: deOnde, valor: Math.round(c.dias), min: 0, max: 999,
          aoMudar: async (n) => { orc.diasTrabalhados = n; desenhar(); await salvarOrcamento(orc); }
        }))
        : h('p', { class: 'pequeno' }, c.origemDias === 'agenda' ? 'Os dias vêm da agenda, contando os que faltam.' : 'Os dias são os do orçamento. Marque na agenda quando a obra começa para a conta seguir os dias de verdade.'),
      secao('Gastos desta obra', { texto: 'Lançar', acao: () => ir('movimento/novo/saida/' + orc.id) }),
      lista(c.gastos.map(itemMovimento), 'Nenhum gasto lançado. Coloque aqui combustível, ajudante e material que você pagou.')
    ],
    voltar: { acao: () => ir('orc-ver/' + orc.id) }
  });
}

export async function mostrar([id]) { return id ? mostrarObra(id) : mostrarTodas(); }
