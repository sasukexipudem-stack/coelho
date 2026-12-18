// precos.js — blocos de preço (serviços por m², diária, gastos do mês e rateio).
// Usados no assistente de primeiro uso e nas telas "Meus preços" e "Gastos do mês".
import { h, botao, montarTela, campoTexto, campoDinheiro, campoContador, confirmar, recado, ir } from '../ui.js';
import { lerConfig, salvarConfig, regras, UNIDADES } from '../dados.js';
import { novoId } from '../db.js';
import { dasMensal, custoFixoMensal, custoPorDia } from '../calculos.js';
import { brl } from '../formato.js';

/** Salva depois de 600 ms sem mexer (para não gravar a cada tecla) e mostra "Salvo". */
export function salvadorAutomatico(salvar, mostrarRecado = true) {
  let t;
  return () => {
    clearTimeout(t);
    t = setTimeout(async () => { await salvar(); if (mostrarRecado) recado('✔ Salvo'); }, 600);
  };
}

// ---------- serviços por m² ----------

/** Lista editável de serviços. config.servicos é alterado direto; chama aoMudar() a cada mudança. */
export function blocoServicos(config, aoMudar) {
  const lista = h('div');

  const desenhar = () => {
    lista.replaceChildren(...config.servicos.map((s) => {
      const nome = campoTexto({ rotulo: 'Serviço', valor: s.nome, aoMudar: (v) => { s.nome = v; aoMudar(); } });
      const unidade = h('select', { 'aria-label': 'Unidade', onChange: (e) => { s.unidade = e.target.value; aoMudar(); } },
        ...UNIDADES.map(u => h('option', { value: u, selected: u === s.unidade }, u)));
      const preco = campoDinheiro({ rotulo: `Preço por ${s.unidade}`, valor: s.preco, aoMudar: (v) => { s.preco = v; aoMudar(); } });
      unidade.addEventListener('change', () => { preco.firstChild.textContent = `Preço por ${s.unidade}`; });
      return h('div', { class: 'servico' },
        nome,
        h('div', { class: 'linha' }, preco, h('label', { class: 'campo' }, 'Unidade', unidade)),
        botao('🗑️', 'Tirar este serviço', async () => {
          const nomeTxt = s.nome || 'este serviço';
          if (await confirmar(`Tirar "${nomeTxt}" da sua lista de preços?`, { sim: 'Sim, tirar', icoSim: '🗑️', perigo: true })) {
            config.servicos = config.servicos.filter(x => x !== s);
            aoMudar(); desenhar();
          }
        }, 'btn-perigo'));
    }));
  };
  desenhar();

  return h('div', {},
    lista,
    botao('➕', 'Adicionar outro serviço', () => {
      config.servicos.push({ id: novoId(), nome: '', unidade: 'm²', preco: 0 });
      aoMudar(); desenhar();
      const campos = lista.querySelectorAll('.servico input');
      campos[campos.length - 2]?.focus();
    }));
}

// ---------- gastos do mês ----------

/** Campos dos gastos do mês, com o DAS calculado sozinho. */
export function blocoCustos(config, aoMudar) {
  const r = regras();
  const c = config.custos;
  return h('div', {},
    h('div', { class: 'cartao' },
      h('div', { class: 'linha-valor' },
        h('span', {}, `DAS — boleto do MEI (${r.ano})`), h('strong', {}, brl(dasMensal(r)))),
      h('p', { class: 'pequeno' }, 'Esse valor o app calcula sozinho.')),
    campoDinheiro({ rotulo: '🚗 Transporte por mês', dica: 'Gasolina, ônibus, aplicativo', valor: c.transporte, aoMudar: (v) => { c.transporte = v; aoMudar(); } }),
    campoDinheiro({ rotulo: '🔨 Ferramentas por mês', dica: 'Desgaste, conserto e troca de ferramentas', valor: c.ferramentas, aoMudar: (v) => { c.ferramentas = v; aoMudar(); } }),
    campoDinheiro({ rotulo: '📦 Outros gastos por mês', dica: 'Celular, EPI, outros', valor: c.outros, aoMudar: (v) => { c.outros = v; aoMudar(); } }));
}

/**
 * Cartão do rateio: "cada dia precisa render R$ X a mais" + sugestão de somar à diária (sem forçar).
 * Devolve { el, atualizar() }.
 */
export function cartaoRateio(config, aoSomar) {
  const el = h('div', { class: 'aviso bom' });
  const atualizar = () => {
    const r = regras();
    const fixo = custoFixoMensal(config.custos, r);
    const dia = custoPorDia(config.custos, r, config.diasPorMes);
    const filhos = [
      h('div', { class: 'linha-valor' }, h('span', {}, 'Gastos fixos do mês'), h('strong', {}, brl(fixo))),
      h('div', { class: 'linha-valor' }, h('span', {}, 'Dias de trabalho no mês'), h('strong', {}, String(config.diasPorMes))),
      h('p', { class: 'instrucao' },
        'Para cobrir seus custos fixos, cada dia de trabalho precisa render pelo menos ',
        h('strong', {}, brl(dia)), ' a mais.')
    ];
    if (config.diaria && dia) {
      filhos.push(h('p', {}, `Sua diária hoje: ${brl(config.diaria)}. Com os gastos somados ficaria ${brl(config.diaria + dia)}.`));
      if (aoSomar) {
        filhos.push(botao('➕', `Somar ${brl(dia)} à minha diária`, async () => {
          const ok = await confirmar(`Mudar sua diária de ${brl(config.diaria)} para ${brl(config.diaria + dia)}?`, { sim: 'Sim, mudar' });
          if (ok) { config.diaria += dia; await aoSomar(); atualizar(); recado('✔ Diária atualizada'); }
        }));
        filhos.push(h('p', { class: 'pequeno' }, 'É só uma sugestão. Você decide se soma ou não. Se a sua diária já cobre esses gastos, não precisa somar de novo.'));
      }
    }
    el.replaceChildren(...filhos);
  };
  atualizar();
  return { el, atualizar };
}

// ---------- telas de configuração ----------

/** Tela "Meus preços": diária, dias por mês e serviços. */
export async function mostrarPrecos() {
  const config = await lerConfig();
  const salvar = salvadorAutomatico(() => salvarConfig(config));
  montarTela({
    titulo: 'Meus preços',
    ajuda: 'precos',
    corpo: [
      h('h2', {}, '💵 Diária'),
      campoDinheiro({ rotulo: 'Quanto você cobra por um dia de trabalho', valor: config.diaria, aoMudar: (v) => { config.diaria = v; salvar(); } }),
      campoContador({ rotulo: 'Dias que trabalha por mês (mais ou menos)', valor: config.diasPorMes, min: 1, max: 31, aoMudar: (v) => { config.diasPorMes = v; salvar(); } }),
      h('h2', {}, '📐 Preço por metro quadrado'),
      h('p', { class: 'instrucao' }, 'Quanto você cobra por metro quadrado de cada serviço.'),
      blocoServicos(config, salvar)
    ],
    voltar: { acao: () => ir('config') },
    proximo: { ico: '🏠', texto: 'Início', acao: () => ir('inicio') }
  });
}

/** Tela "Gastos do mês": custos fixos + rateio. */
export async function mostrarCustos() {
  const config = await lerConfig();
  let rateio;
  const salvar = salvadorAutomatico(async () => { await salvarConfig(config); rateio.atualizar(); });
  rateio = cartaoRateio(config, () => salvarConfig(config));
  montarTela({
    titulo: 'Gastos do mês',
    ajuda: 'custos',
    corpo: [
      h('p', { class: 'instrucao' }, 'Gastos que você tem todo mês, trabalhando ou não.'),
      blocoCustos(config, salvar),
      h('h2', {}, '➗ Quanto isso pesa por dia'),
      rateio.el
    ],
    voltar: { acao: () => ir('config') },
    proximo: { ico: '🏠', texto: 'Início', acao: () => ir('inicio') }
  });
}
