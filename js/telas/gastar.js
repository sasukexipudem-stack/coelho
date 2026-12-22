// gastar.js (tela) — "Quanto posso gastar hoje" (#/gastar): a pessoa diz quanto tem e o app tira o que ainda vence. Contas em js/gastar.js.
// Também o cartão com o número, na tela inicial e em Finanças (cartaoGastar).
// O que ela informou fica na meta 'saldo': { valor, dia, quando, ate ('' = até a véspera do salário) }.
import { h, botao, montarTela, campoDinheiro, campoData, ir, itemLista, lista, secao, abrirFolha, fecharJanela } from '../ui.js';
import { lerMeta, salvarMeta, lerReserva, listarMovimentos, listarContas, listarDividas, categoria, TIPOS_DIVIDA } from '../dados.js';
import { carregarObrigacoes } from '../lembretes.js';
import { podeGastar, ateQuando } from '../gastar.js';
import { guardado } from '../reserva.js';
import { diasAte } from '../obrigacoes.js';
import { brl, dataBR, hojeISO } from '../formato.js';
import { pagarConta } from './contas.js';

const diaMes = (iso) => dataBR(iso).slice(0, 5);
/** Depois de tantos dias sem conferir, o app pergunta se o saldo ainda é esse. */
const DIAS_PARA_CONFERIR = 7;

/** A conta de hoje, ou null se ainda não disse quanto tem. Quem já leu as listas passa para não ler de novo. */
export async function carregarGastar({ movimentos, contas, dividas, obrigacoes } = {}) {
  const saldo = await lerMeta('saldo');
  if (!saldo.quando) return null;
  const hoje = hojeISO();
  const [fin, reserva, movs, cts, divs, obr] = await Promise.all([lerMeta('financas'), lerReserva(),
    movimentos || listarMovimentos(), contas || listarContas(), dividas || listarDividas(), obrigacoes || carregarObrigacoes().then(o => o.lista)]);
  const conta = podeGastar({ hoje, saldo, diaSalario: fin.diaSalario, movimentos: movs, contas: cts, dividas: divs, obrigacoes: obr, separado: guardado({ movimentos: movs, inicial: reserva.inicial }).das });
  return {
    ...conta, hoje, saldo, contas: cts, dividas: divs, conferidoHa: diasAte(saldo.dia, hoje),
    // o salário do mês já devia ter entrado e não foi lançado
    faltaSalario: fin.salario && fin.diaSalario <= Number(hoje.slice(8)) && !movs.some(m => m.tipo === 'retirada' && m.data.startsWith(hoje.slice(0, 7))) ? fin.salario : 0
  };
}

/** Cor do número: verde se dá, amarelo se já usou a parte de hoje, vermelho se falta para as contas. */
const cor = (g) => g.valor ? 'valor-pos' : g.falta ? 'valor-neg' : 'valor-atencao';

/** Cartão com o número de hoje (ou o convite para começar). g: o que carregarGastar devolveu. */
export function cartaoGastar(g) {
  if (!g) return lista([itemLista({ ico: '💵', titulo: 'Quanto posso gastar hoje?', sub: 'Diga quanto você tem e o app tira as contas', acao: () => ir('gastar') })]);
  const velho = g.conferidoHa >= DIAS_PARA_CONFERIR;
  const sub = velho ? `Faz ${g.conferidoHa} dias que você não confere quanto tem`
    : g.falta ? `Faltam ${brl(g.falta)} para as contas até ${diaMes(g.ate)}`
      : g.gastou && !g.valor ? `Já gastou ${brl(g.gastou)}. A parte de hoje era ${brl(g.porDia)}` : `Já tirando as contas até ${diaMes(g.ate)}`;
  return h('button', { type: 'button', class: 'cartao posso-gastar', onClick: () => ir('gastar') },
    h('span', {}, h('strong', {}, 'Posso gastar hoje'),
      h('small', { class: velho ? 'valor-atencao' : '' }, sub)),
    h('b', { class: cor(g) }, g.valor ? brl(g.valor) : 'Nada'));
}

/** Campos "quanto tem" e "até quando". salvar() devolve true se gravou. */
function camposSaldo({ saldo = {}, tem = 0, diaSalario }) {
  const hoje = hojeISO();
  const padrao = ateQuando({ hoje, diaSalario });
  const erro = h('p', { class: 'erro', role: 'alert' });
  const valor = campoDinheiro({ rotulo: 'Quanto você tem agora?', dica: 'O que tem na sua conta pessoal mais o que tem no bolso. O dinheiro da empresa não entra.', valor: Math.max(0, tem) });
  const dia = campoData({ rotulo: 'Até que dia precisa durar?', valor: (saldo.ate || '') >= hoje ? saldo.ate : padrao });
  dia.input.min = hoje;
  dia.input.before(h('span', { class: 'dica' }, diaSalario ? 'O app já pôs a véspera do seu próximo salário.' : 'O dia antes de entrar dinheiro de novo.'));
  return {
    campos: [valor, dia, erro],
    async salvar() {
      const ate = dia.input.value;
      if (!valor.valor()) { erro.textContent = 'Coloque quanto você tem.'; return false; }
      if (ate && ate < hoje) { erro.textContent = 'O dia tem que ser de hoje em diante.'; return false; }
      await salvarMeta('saldo', { valor: valor.valor(), dia: hoje, quando: new Date().toISOString(), ate: ate === padrao ? '' : ate });
      return true;
    }
  };
}

/** A frase embaixo do número grande. */
function explicacao(g) {
  if (g.falta) return `Faltam ${brl(g.falta)} para pagar o que vence até ${diaMes(g.ate)}. Segure os gastos e veja abaixo o que dá para adiar ou negociar.`;
  if (!g.porDia) return `O que você tem dá só para as contas que vencem até ${diaMes(g.ate)}.`;
  if (g.gastou) return `Você já gastou ${brl(g.gastou)} hoje. ${g.valor ? `A parte de cada dia é ${brl(g.porDia)}.` : `Era ${brl(g.porDia)} por dia. Amanhã o app refaz a conta.`}`;
  return `Gastando até ${brl(g.porDia)} por dia, o dinheiro dura até ${diaMes(g.ate)} com as contas pagas.`;
}

export async function mostrar() {
  const [g, fin] = await Promise.all([carregarGastar(), lerMeta('financas')]);
  const voltar = { acao: () => ir('inicio') };
  if (!g) {
    const f = camposSaldo({ diaSalario: fin.diaSalario });
    montarTela({
      titulo: 'Posso gastar hoje', ajuda: 'gastar', voltar,
      corpo: [
        h('p', { class: 'instrucao' }, 'Diga quanto você tem agora. O app tira as contas, as parcelas e o DAS que ainda vão vencer e mostra quanto dá para gastar por dia.'),
        ...f.campos
      ],
      proximo: { ico: '✔', texto: 'Ver quanto posso gastar', acao: async () => { if (await f.salvar()) mostrar(); } }
    });
    return;
  }

  const corrigir = () => {
    const f = camposSaldo({ saldo: g.saldo, tem: g.tem, diaSalario: fin.diaSalario });
    abrirFolha('Quanto você tem', [...f.campos, botao('✔', 'Guardar', async () => { if (await f.salvar()) { fecharJanela(); mostrar(); } }, 'btn-principal')]);
  };
  const confirmarSaldo = async () => { await salvarMeta('saldo', { valor: g.tem, dia: g.hoje, quando: new Date().toISOString() }); mostrar(); };
  const soma = (tipo) => g.itens.filter(x => x.tipo === tipo).reduce((s, x) => s + x.valor, 0);
  const linha = (rotulo, valor, classe = '') => valor ? h('div', { class: 'linha-valor' }, h('span', {}, rotulo), h('strong', { class: classe }, valor)) : null;
  const menos = (rotulo, v) => linha(rotulo, v ? '− ' + brl(v) : '');

  const itemVence = (x) => {
    const c = x.tipo === 'conta' && g.contas.find(y => y.id === x.id);
    const venceu = x.vence < g.hoje;
    const quando = `${venceu ? 'Venceu' : 'Vence'} ${x.vence === g.hoje ? 'hoje' : 'dia ' + diaMes(x.vence)}`;
    return itemLista({
      ico: x.tipo === 'das' ? '🧾' : c ? categoria('saida', c.categoria).ico : TIPOS_DIVIDA[g.dividas.find(d => d.id === x.id)?.tipo]?.ico || '💳',
      titulo: x.nome || '(sem nome)', tom: venceu ? 'ruim' : '',
      sub: quando + (x.separado ? ` · ${brl(x.separado)} já separados` : c ? (venceu ? ' · toque se já pagou' : ' · toque quando pagar') : ''),
      valor: brl(x.valor),
      acao: c ? async () => { if (await pagarConta(c, x.vence.slice(0, 7))) mostrar(); } : () => ir(x.tipo === 'das' ? 'das/' + x.id : 'divida/' + x.id)
    });
  };

  montarTela({
    titulo: 'Posso gastar hoje', ajuda: 'gastar', voltar,
    corpo: [
      h('div', { class: 'cartao numero-do-dia' },
        h('small', {}, 'Hoje você pode gastar'),
        h('strong', { class: cor(g) }, g.valor ? brl(g.valor) : 'Nada'),
        h('p', {}, explicacao(g))),
      g.faltaSalario ? h('div', { class: 'aviso' },
        h('p', {}, `O seu salário deste mês (${brl(g.faltaSalario)}) ainda não foi lançado. Se já passou da empresa para você, lance aqui.`),
        botao('↪️', 'Lançar o salário', () => ir('retirada'), 'btn-pequeno')) : null,
      g.conferidoHa >= DIAS_PARA_CONFERIR ? h('div', { class: 'aviso' },
        h('p', {}, `Faz ${g.conferidoHa} dias que você conferiu. Ainda tem ${brl(g.tem)}?`),
        h('div', { class: 'linha-acoes' }, botao('✔', 'Sim, é isso', confirmarSaldo, 'btn-pequeno'), botao('✏️', 'Não, corrigir', corrigir, 'btn-pequeno'))) : null,

      secao('Como o app chegou nisso', { texto: 'Corrigir', acao: corrigir }),
      h('div', { class: 'cartao' },
        linha(g.gastou ? 'Começou o dia com' : 'Você tem', brl(g.tem + g.gastou), g.tem + g.gastou < 0 ? 'valor-neg' : ''),
        menos(`Contas até ${diaMes(g.ate)}`, soma('conta')),
        menos('Parcelas de dívidas', soma('divida')),
        menos('DAS que falta separar', soma('das')),
        g.falta ? menos('Já gastou hoje', g.gastou) : null,
        linha(g.falta ? 'Falta' : 'Sobra livre', brl(g.falta || g.livre + g.gastou), g.falta ? 'valor-neg' : 'valor-pos'),
        g.falta ? null : linha(g.dias === 1 ? 'Só para hoje' : `Dividido por ${g.dias} dias`, `${brl(g.porDia)} por dia`),
        g.falta ? null : menos('Já gastou hoje', g.gastou)),
      h('p', { class: 'pequeno' }, 'O que você lança em "Gastei" sai daqui sozinho. De vez em quando, confira com o app do banco.'),

      secao(`O que vence até ${diaMes(g.ate)}`, { texto: 'Contas fixas', acao: () => ir('contas') }),
      lista(g.itens.map(itemVence), 'Nada para vencer até lá.')
    ],
    proximo: { ico: '➖', texto: 'Lançar um gasto', acao: () => ir('movimento/novo/saida') }
  });
}
