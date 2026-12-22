// reserva.js (tela) — dinheiro guardado (#/reserva): a reserva dos meses fracos e o DAS separado. Contas em js/reserva.js.
// Também o bloco "Separe antes de gastar", da folha que abre depois de um recebimento (recibo.js), e a linha da tela inicial e de Finanças.
// O app não mexe em dinheiro nenhum: só anota o que a pessoa separou.
import { h, botao, montarTela, campoDinheiro, confirmar, recado, ir, segmento, escolha, itemLista, lista, secao, abrirFolha, fecharJanela, progresso } from '../ui.js';
import { lerReserva, salvarReserva, listarMovimentos, salvarMovimento, apagarMovimento, novoMovimento, listarContas, listarDividas } from '../dados.js';
import { carregarObrigacoes } from '../lembretes.js';
import { guardado, dasEmAberto, repartirDAS, quantoSeparar, diasDeReserva } from '../reserva.js';
import { mediaDiaADia, planoDoMes, ordenarDividas } from '../financas.js';
import { diasAte, somarMeses } from '../obrigacoes.js';
import { brl, dataBR, nomeMes } from '../formato.js';

const nomeDAS = (ref) => `DAS de ${nomeMes(Number(ref.slice(5, 7)))}`;
/** Reserva pequena para um aperto: com dívida cara, junta isso antes e o resto vai para a dívida (o mesmo conselho de Aprender). */
const COMECO = 500_00;
const LEMBRETE = 'O app só anota. No banco, passe esse valor para uma conta ou caixinha separada.';
const CONTAS = [{ valor: 'pj', texto: '🏢 Empresa (PJ)' }, { valor: 'pf', texto: '🏠 Pessoal (PF)' }];

async function carregar() {
  const [config, movimentos, { lista: obrigacoes, hoje }] = await Promise.all([lerReserva(), listarMovimentos(), carregarObrigacoes()]);
  const guarda = guardado({ movimentos, inicial: config.inicial });
  return { config, movimentos, guarda, hoje, temDAS: obrigacoes.some(o => o.tipo === 'das'), abertos: dasEmAberto(obrigacoes, guarda.das) };
}

/** Anota o que foi separado. das: [{ ref, valor }]. */
async function anotar({ das = [], reserva = 0, conta = 'pj' }) {
  const base = { tipo: 'reserva', sentido: 'guardar', conta, categoria: 'reserva' };
  for (const d of das) await salvarMovimento(novoMovimento({ ...base, para: 'das', ref: d.ref, valor: d.valor, descricao: `Separado para o ${nomeDAS(d.ref)}` }));
  if (reserva) await salvarMovimento(novoMovimento({ ...base, para: 'reserva', valor: reserva, descricao: 'Guardado para mês fraco' }));
  // quem guardou aceitou a parte sugerida: o salário sugerido passa a contar com ela
  const c = await lerReserva();
  if (!c.usa) await salvarReserva({ pct: c.pct });
}

/** Folha para guardar, com os valores já sugeridos. aoGuardar(total) roda depois de fechar. */
function folhaGuardar(d, sugestao, aoGuardar) {
  const erro = h('p', { class: 'erro', role: 'alert' });
  const falta = d.abertos.reduce((s, x) => s + x.falta, 0);
  const comFalta = d.abertos.filter(x => x.falta);
  const reserva = campoDinheiro({ rotulo: 'Para a reserva', valor: sugestao.reserva });
  const das = falta ? campoDinheiro({ rotulo: comFalta.length === 1 ? `Para o ${nomeDAS(comFalta[0].ref)}` : 'Para o DAS', dica: `Falta separar ${brl(falta)}${comFalta.length > 1 ? `, de ${comFalta.length} meses` : ''}.`, valor: sugestao.valorDAS }) : null;
  const conta = segmento(CONTAS, 'pj');
  abrirFolha('🐷 Guardar dinheiro', [
    reserva, das, h('p', { class: 'rotulo' }, 'Sai de qual conta?'), conta, erro,
    botao('🐷', 'Guardar', async () => {
      const vDAS = das ? das.valor() : 0, total = reserva.valor() + vDAS;
      if (!total) { erro.textContent = 'Coloque quanto vai guardar.'; return; }
      if (vDAS > falta) { erro.textContent = `Para o DAS só falta ${brl(falta)}. O resto ponha na reserva.`; return; }
      await anotar({ das: repartirDAS(vDAS, d.abertos), reserva: reserva.valor(), conta: conta.valor() });
      fecharJanela();
      aoGuardar(total);
    }, 'btn-principal'),
    h('p', { class: 'pequeno' }, LEMBRETE)
  ]);
}

/** Folha para usar o dinheiro da reserva. */
function folhaUsar(d, aoUsar) {
  const erro = h('p', { class: 'erro', role: 'alert' });
  const quanto = campoDinheiro({ rotulo: 'Quanto vai usar?', dica: `Você tem ${brl(d.guarda.reserva)} na reserva.` });
  const conta = segmento(CONTAS, 'pf');
  abrirFolha('Usar a reserva', [
    quanto, h('p', { class: 'rotulo' }, 'Vai para qual conta?'), conta, erro,
    botao('✔', 'Usar', async () => {
      if (!quanto.valor()) { erro.textContent = 'Coloque quanto vai usar.'; return; }
      if (quanto.valor() > d.guarda.reserva) { erro.textContent = `Na reserva só tem ${brl(d.guarda.reserva)}.`; return; }
      await salvarMovimento(novoMovimento({ tipo: 'reserva', para: 'reserva', sentido: 'tirar', conta: conta.valor(), categoria: 'reserva', valor: quanto.valor(), descricao: 'Usei da reserva' }));
      fecharJanela();
      aoUsar();
    }, 'btn-principal'),
    h('p', { class: 'pequeno' }, 'Reserva é para mês sem serviço, doença ou conserto urgente. Quando voltar a entrar dinheiro, reponha.')
  ]);
}

/** Bloco "Separe antes de gastar" para a folha "Recebido", ou null se não tem nada para sugerir. */
export async function blocoSeparar(r) {
  const d = await carregar();
  if (!d.config.lembrar || diasAte(r.data, d.hoje) > 7) return null;   // recebimento antigo, lançado agora: esse dinheiro já foi
  const s = quantoSeparar({ valor: r.valor, abertos: d.abertos, reservaAtual: d.guarda.reserva, config: d.config });
  if (!s.total) return null;
  const linha = (rotulo, v) => v ? h('div', { class: 'linha-valor' }, h('span', {}, rotulo), h('strong', {}, brl(v))) : null;
  const pronto = (total) => [h('p', {}, h('strong', {}, `✔ Anotado: ${brl(total)}`)), h('p', { class: 'pequeno' }, LEMBRETE)];
  const caixa = h('div', { class: 'aviso info separar' },
    h('h3', {}, '🐷 Separe antes de gastar'),
    linha(s.das.length === 1 ? nomeDAS(s.das[0].ref) : 'DAS em aberto', s.valorDAS),
    linha(`Reserva para mês fraco (${d.config.pct}%)`, s.reserva),
    h('div', { class: 'linha-acoes' },
      botao('🐷', `Separar ${brl(s.total)}`, async () => { await anotar(s); caixa.replaceChildren(...pronto(s.total)); }),
      botao('✏️', 'Outro valor', () => folhaGuardar(d, s, (total) => abrirFolha('🐷 Separado', pronto(total))))));
  return caixa;
}

/** Linha de lista com a reserva (tela inicial e Finanças). config: lerReserva(); guarda: guardado(). */
export function linhaReserva({ config, guarda }) {
  const acao = () => ir('reserva');
  if (!guarda.reserva && !guarda.totalDAS) return itemLista({ ico: '🐷', titulo: 'Guardar para os meses fracos', sub: 'Separe um pouco de cada dinheiro que entra', acao });
  const pct = config.meta ? Math.min(100, Math.floor(guarda.reserva / config.meta * 100)) : 0;
  return itemLista({
    ico: '🐷', titulo: 'Reserva para os meses fracos', acao, valor: brl(guarda.reserva), valorSub: config.meta ? `${pct}% da meta` : null,
    sub: guarda.totalDAS ? `E mais ${brl(guarda.totalDAS)} separados para o DAS` : 'Toque para guardar ou usar', extra: config.meta ? progresso(pct) : null
  });
}

export async function mostrar() {
  const [d, contas, dividas] = await Promise.all([carregar(), listarContas(), listarDividas()]);
  const { config, guarda, abertos, movimentos, hoje } = d;
  const mes = hoje.slice(0, 7);
  const diaADia = mediaDiaADia(movimentos, [1, 2, 3].map(n => somarMeses(mes, -n))) || mediaDiaADia(movimentos, [mes]);
  const custo = planoDoMes({ contas }).essenciais + diaADia;
  const dias = diasDeReserva(guarda.reserva, custo);
  const pct = config.meta ? Math.min(100, Math.floor(guarda.reserva / config.meta * 100)) : 0;
  /** Desenha de novo sem sair do lugar. */
  const recarregar = async () => { const y = scrollY; await mostrar(); scrollTo(0, y); };
  const gravar = (v) => salvarReserva({ pct: config.pct, ...v });

  // meta: 1 ou 3 meses de casa, em múltiplos de R$ 50
  const metas = custo ? [1, 3].map(n => ({ valor: Math.ceil(custo * n / 50_00) * 50_00, texto: `${n} ${n === 1 ? 'mês' : 'meses'}` })) : [];
  const outra = config.meta && !metas.some(m => m.valor === config.meta);
  const pedirValor = (titulo, campo, chave) => abrirFolha(titulo, [campo, botao('✔', 'Guardar', async () => { await gravar({ [chave]: campo.valor() }); fecharJanela(); recarregar(); }, 'btn-principal')]);

  const cara = ordenarDividas(dividas, 'avalanche')[0];
  const juros = cara && String(cara.jurosMes).replace('.', ',');
  const exemploPct = h('p', { class: 'pequeno' });
  const dizerPct = () => { exemploPct.textContent = `De cada ${brl(1000_00)} que entrar, ${brl(config.pct * 10_00)} vão para a reserva.`; };
  dizerPct();

  const historico = movimentos.filter(m => m.tipo === 'reserva').slice(0, 20);
  const linhaHistorico = (m) => itemLista({
    ico: m.sentido === 'tirar' ? '↩️' : '🐷', titulo: m.descricao, sub: `${dataBR(m.data)} · ${m.conta === 'pf' ? 'conta pessoal' : 'conta da empresa'}`,
    valor: `${m.sentido === 'tirar' ? '− ' : '+ '}${brl(m.valor)}`, classeValor: m.sentido === 'tirar' ? '' : 'valor-pos',
    acao: async () => {
      if (!await confirmar(`Apagar "${m.descricao}", de ${brl(m.valor)}?`, { sim: 'Sim, apagar', icoSim: '🗑️', perigo: true })) return;
      await apagarMovimento(m.id); recado('Apagado', 2000); recarregar();
    }
  });

  montarTela({
    titulo: 'Dinheiro guardado',
    ajuda: 'reserva',
    corpo: [
      h('div', { class: 'cartao numero-do-dia' },
        h('small', {}, 'Reserva para os meses fracos'),
        h('strong', {}, brl(guarda.reserva)),
        config.meta ? progresso(pct) : null,
        h('p', {}, [config.meta ? (pct >= 100 ? '🎉 Meta alcançada!' : `${pct}% da meta de ${brl(config.meta)}.`) : '',
          dias ? `Dá para ${dias} ${dias === 1 ? 'dia' : 'dias'} de casa sem entrar nada.` : guarda.reserva ? '' : 'Guarde um pouco de cada dinheiro que entra. No mês sem serviço, as contas não atrasam.'].filter(Boolean).join(' '))),
      h('div', { class: 'linha-acoes' },
        botao('🐷', 'Guardar', () => folhaGuardar(d, {}, () => { recado('✔ Guardado', 2000); recarregar(); }), 'btn-principal'),
        guarda.reserva > 0 ? botao('↩️', 'Usar', () => folhaUsar(d, () => { recado('✔ Anotado', 2000); recarregar(); })) : null),

      abertos.length ? secao('Separado para o DAS') : null,
      abertos.length ? lista(abertos.map(x => itemLista({
        ico: x.falta ? '🧾' : '✅', tom: x.falta ? '' : 'bom', titulo: nomeDAS(x.ref), extra: progresso(x.tem / x.valor * 100),
        sub: `Vence ${dataBR(x.prazo)} · ${x.falta ? `falta separar ${brl(x.falta)}` : 'já está separado'}`,
        valor: brl(x.tem), valorSub: `de ${brl(x.valor)}`, acao: () => ir('das/' + x.ref)
      }))) : null,

      secao('🎯 Sua meta'),
      h('div', { class: 'cartao' },
        h('p', { class: 'pequeno' }, custo
          ? `Sua casa gasta uns ${brl(custo)} por mês, com contas essenciais e dia a dia. Comece juntando 1 mês; o ideal são 3.`
          : 'Ponha as contas da casa em Finanças e o app sugere a meta. Ou escolha um valor.'),
        escolha([...metas.map(m => ({ valor: m.valor, texto: `${m.texto}: ${brl(m.valor)}` })), { valor: 'outra', texto: outra ? `Outro valor: ${brl(config.meta)}` : 'Outro valor' }], outra ? 'outra' : config.meta,
          async (v) => {
            if (v === 'outra') { pedirValor('Quanto você quer juntar?', campoDinheiro({ rotulo: 'Meta', valor: config.meta }), 'meta'); return; }
            await gravar({ meta: v }); recarregar();
          }),
        botao('➕', config.inicial ? `Já tinha antes do app: ${brl(config.inicial)}` : 'Já tenho dinheiro guardado',
          () => pedirValor('Quanto já tinha guardado?', campoDinheiro({ rotulo: 'Antes de usar o app', dica: 'Entra na conta da reserva.', valor: config.inicial }), 'inicial'), 'btn-pequeno'),
        cara?.jurosMes >= 3 ? h('div', { class: 'aviso info' }, h('p', {}, guarda.reserva < COMECO
          ? `Você tem dívida com juros de ${juros}% ao mês (${cara.credor || 'sem nome'}). Junte primeiro ${brl(COMECO)}, para um aperto. Depois, ponha o que sobrar na dívida.`
          : `Você já tem um começo de reserva. A dívida ${cara.credor || 'mais cara'} cresce ${juros}% ao mês: agora vale mais adiantar ela. Com ela paga, volte a guardar.`)) : null),

      secao('Quanto separar de cada recebimento'),
      h('div', { class: 'cartao' },
        h('p', { class: 'rotulo' }, 'Para a reserva'),
        segmento([5, 10, 15, 20].map(n => ({ valor: n, texto: n + '%' })), config.pct, (v) => { config.pct = v; dizerPct(); gravar({}); }),
        exemploPct,
        d.temDAS ? h('p', { class: 'rotulo' }, 'Separar o DAS também?') : null,
        d.temDAS ? segmento([{ valor: true, texto: 'Sim' }, { valor: false, texto: 'Não' }], config.das, (v) => gravar({ das: v })) : null,
        h('p', { class: 'rotulo' }, 'Lembrar quando eu marcar "Recebi"?'),
        segmento([{ valor: true, texto: 'Sim' }, { valor: false, texto: 'Não' }], config.lembrar, (v) => gravar({ lembrar: v }))),

      historico.length ? secao('Últimos lançamentos') : null,
      historico.length ? lista(historico.map(linhaHistorico)) : null,

      h('details', { class: 'cartao' }, h('summary', {}, '🏦 Onde deixar esse dinheiro'),
        h('p', {}, 'Fora da conta do dia a dia, para não gastar sem ver. Pode ser uma caixinha do banco, a poupança ou outra conta só para isso.'),
        h('p', {}, 'O importante é dar para tirar a qualquer hora, sem multa e sem esperar.'))
    ],
    voltar: { acao: () => ir('financas') }
  });
}
