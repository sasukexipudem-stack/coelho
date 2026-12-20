// precos.js — preços e gastos: serviços por m², diária, ferramentas/EPI, transporte até a obra e rateio.
// Usados no assistente de primeiro uso e nas telas "Meus preços", "Gastos do mês",
// "Ferramentas e EPI" e "Transporte até a obra".
import { h, botao, montarTela, campoTexto, campoDinheiro, campoContador, confirmar, recado, ir } from '../ui.js';
import { lerConfig, salvarConfig, regras, UNIDADES, GRUPOS_EQUIPAMENTO, MODOS_TRANSPORTE, EQUIPAMENTOS_SUGERIDOS } from '../dados.js';
import { novoId } from '../db.js';
import { dasMensal, custoFixoMensal, custoPorDia, equipamentoMensal, custoDeslocamento } from '../calculos.js';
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
    lista.replaceChildren(...[...config.servicos.map((s) => {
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
    })].filter(Boolean));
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

/** DAS (automático) + ferramentas/EPI (da lista) + outros. noAssistente: sem botão para abrir a lista. */
export function blocoCustos(config, aoMudar, { noAssistente = false } = {}) {
  const r = regras();
  const c = config.custos;
  return h('div', {},
    h('div', { class: 'cartao' },
      h('div', { class: 'linha-valor' },
        h('span', {}, `🧾 DAS — boleto do MEI (${r.ano})`), h('strong', {}, brl(dasMensal(r)))),
      h('div', { class: 'linha-valor' },
        h('span', {}, '🔨 Ferramentas e EPI'), h('strong', {}, brl(equipamentoMensal(c.equipamentos)))),
      h('p', { class: 'pequeno' },
        'O app calcula esses dois sozinho. Ferramentas e EPI: uma lista de ferramentas comuns, dividindo o preço de cada uma pelos meses que ela dura.',
        noAssistente ? ' Dá para conferir a lista depois, em "Meus dados e preços".' : ''),
      noAssistente ? null : botao('📋', 'Ver e mudar a lista de ferramentas', () => ir('ferramentas'))),
    campoDinheiro({
      rotulo: '📦 Outros gastos por mês (opcional)',
      dica: 'Celular, contador, outros. Se não tiver, deixe em branco.',
      valor: c.outros, aoMudar: (v) => { c.outros = v; aoMudar(); }
    }),
    h('p', { class: 'pequeno' }, '🚗 O transporte não entra aqui: ele é calculado em cada orçamento, pela distância até a obra.'));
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
    el.replaceChildren(...[...filhos].filter(Boolean));
  };
  atualizar();
  return { el, atualizar };
}

// ---------- ferramentas e EPI ----------

/** Lista de ferramentas/EPI agrupada: tocar no item marca/desmarca; "Mudar" abre preço e duração. */
function blocoEquipamentos(config, aoMudar) {
  const total = h('div', { class: 'cartao total-fixo' });
  const lista = h('div');
  const abertos = new Set();

  const atualizarTotal = () => {
    total.replaceChildren(...[
      h('div', { class: 'linha-valor' },
        h('span', {}, 'Ferramentas e EPI por mês'),
        h('strong', { class: 'destaque' }, brl(equipamentoMensal(config.custos.equipamentos))))].filter(Boolean));
  };

  const linhaPreco = (i) => i.meses === 1
    ? `${brl(i.preco)} por mês`
    : `${brl(i.preco)} · dura ${i.meses} meses → ${brl(Math.round(i.preco / i.meses))} por mês`;

  const desenhar = () => {
    const grupos = Object.keys(GRUPOS_EQUIPAMENTO);
    const filhos = [];
    for (const g of grupos) {
      const itens = config.custos.equipamentos.filter(i => (i.grupo || 'outros') === g);
      if (!itens.length) continue;
      filhos.push(h('h3', {}, GRUPOS_EQUIPAMENTO[g]));
      for (const i of itens) {
        const detalhe = h('span', { class: 'pequeno' }, linhaPreco(i));
        const marcar = h('button', {
          type: 'button', class: 'item-marcar', 'aria-pressed': String(!!i.usa),
          onClick: () => {
            i.usa = !i.usa;
            marcar.setAttribute('aria-pressed', String(i.usa));
            marcar.querySelector('.ico').textContent = i.usa ? '✅' : '⬜';
            aoMudar(); atualizarTotal();
          }
        }, h('span', { class: 'ico', 'aria-hidden': 'true' }, i.usa ? '✅' : '⬜'),
        h('span', { class: 'item-texto' }, h('span', { class: 'item-nome' }, i.nome || 'Sem nome'), detalhe));

        const editor = h('div', { class: 'item-editor', hidden: !abertos.has(i.id) });
        const mudou = () => { detalhe.textContent = linhaPreco(i); aoMudar(); atualizarTotal(); };
        editor.append(...[
          i.grupo === 'outros'
            ? campoTexto({ rotulo: 'Nome', valor: i.nome, aoMudar: (v) => { i.nome = v; marcar.querySelector('.item-nome').textContent = v || 'Sem nome'; aoMudar(); } })
            : null,
          campoDinheiro({ rotulo: 'Preço', valor: i.preco, aoMudar: (v) => { i.preco = v; mudou(); } }),
          campoContador({
            rotulo: 'Dura quantos meses', dica: 'Se é gasto de todo mês (discos, luvas), deixe 1.',
            valor: i.meses, min: 1, max: 120, aoMudar: (v) => { i.meses = v; mudou(); }
          }),
          i.grupo === 'outros'
            ? botao('🗑️', 'Tirar este item', async () => {
              if (await confirmar(`Tirar "${i.nome || 'este item'}" da lista?`, { sim: 'Sim, tirar', icoSim: '🗑️', perigo: true })) {
                config.custos.equipamentos = config.custos.equipamentos.filter(x => x !== i);
                aoMudar(); atualizarTotal(); desenhar();
              }
            }, 'btn-perigo')
            : null].filter(Boolean));

        const abrir = botao('✏️', abertos.has(i.id) ? 'Fechar' : 'Mudar preço', () => {
          if (abertos.has(i.id)) abertos.delete(i.id); else abertos.add(i.id);
          editor.hidden = !abertos.has(i.id);
          abrir.lastChild.textContent = abertos.has(i.id) ? 'Fechar' : 'Mudar preço';
        }, 'btn-pequeno');

        filhos.push(h('div', { class: 'item' }, marcar, abrir, editor));
      }
    }
    lista.replaceChildren(...[...filhos].filter(Boolean));
  };

  atualizarTotal();
  desenhar();

  return h('div', {},
    total,
    h('p', { class: 'instrucao' }, 'Toque no que você NÃO usa para desmarcar. Os preços são aproximados: se souber o preço certo, toque em "Mudar preço".'),
    lista,
    botao('➕', 'Adicionar outro item', () => {
      const novo = { id: novoId(), grupo: 'outros', nome: '', preco: 0, meses: 12, usa: true };
      config.custos.equipamentos.push(novo);
      abertos.add(novo.id);
      aoMudar(); desenhar(); atualizarTotal();
      lista.querySelector('.item:last-child input')?.focus();
    }),
    botao('🔄', 'Voltar para a lista original', async () => {
      if (await confirmar('Voltar a lista de ferramentas para os preços originais do app? O que você mudou nela se perde.', { sim: 'Sim, voltar', icoSim: '🔄', perigo: true })) {
        config.custos.equipamentos = EQUIPAMENTOS_SUGERIDOS.map(([grupo, nome, preco, meses]) =>
          ({ id: novoId(), grupo, nome, preco, meses, usa: true }));
        abertos.clear();
        aoMudar(); desenhar(); atualizarTotal();
      }
    }));
}

// ---------- transporte até a obra ----------

/** Botões grandes "Como você vai para a obra?". aoEscolher(modo) depois de gravar em config.transporte. */
export function botoesTransporte(config, aoEscolher) {
  const t = config.transporte;
  return h('div', { class: 'escolhas' },
    ...Object.entries(MODOS_TRANSPORTE).map(([modo, m]) =>
      botao(m.ico, m.nome, () => {
        if (modo !== t.modo && m.kmPorLitro) t.kmPorLitro = m.kmPorLitro;
        t.modo = modo;
        aoEscolher(modo);
      }, t.modo === modo ? 'btn-principal' : '')));
}

/** Campos do veículo (gasolina e km/l, ou passagem) + exemplo de quanto dá uma obra. */
export function camposTransporte(config, aoMudar) {
  const t = config.transporte;
  const exemplo = h('div', { class: 'aviso bom' });
  const atualizarExemplo = () => {
    const valor = custoDeslocamento(t, 30, 5);
    exemplo.replaceChildren(...[h('p', {},
      'Exemplo: obra a 30 km da sua casa, 5 dias de serviço. Ida e volta dá ',
      h('strong', {}, brl(valor)), t.modo === 'onibus' ? ' de passagem.' : ' de combustível.')].filter(Boolean));
  };
  const mudou = () => { atualizarExemplo(); aoMudar(); };

  if (t.modo === 'carro' || t.modo === 'moto') {
    const padrao = MODOS_TRANSPORTE[t.modo].kmPorLitro;
    atualizarExemplo();
    return h('div', {},
      campoDinheiro({
        rotulo: '⛽ Preço do litro da gasolina', dica: 'Veja no posto onde você abastece.',
        valor: t.precoCombustivel, aoMudar: (v) => { t.precoCombustivel = v; mudou(); }
      }),
      campoContador({
        rotulo: `Quantos km ${t.modo === 'carro' ? 'o carro' : 'a moto'} faz com 1 litro`,
        dica: `Se não souber, deixe ${padrao}.`,
        valor: t.kmPorLitro, min: 1, max: 80, aoMudar: (v) => { t.kmPorLitro = v; mudou(); }
      }),
      exemplo);
  }
  if (t.modo === 'onibus') {
    atualizarExemplo();
    return h('div', {},
      campoDinheiro({
        rotulo: '🚌 Quanto gasta de passagem por dia', dica: 'Ida e volta, somando todas as conduções.',
        valor: t.passagemDia, aoMudar: (v) => { t.passagemDia = v; mudou(); }
      }),
      exemplo);
  }
  if (t.modo === 'nenhum') return h('p', { class: 'instrucao' }, 'Sem gasto de transporte. Nada será somado nos orçamentos.');
  return h('p', { class: 'instrucao' }, 'Escolha acima como você vai para a obra.');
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

/** Tela "Gastos do mês": DAS + ferramentas/EPI + outros, e o rateio. */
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

/** Tela "Ferramentas e EPI". */
export async function mostrarFerramentas() {
  const config = await lerConfig();
  const salvar = salvadorAutomatico(() => salvarConfig(config));
  montarTela({
    titulo: 'Ferramentas e EPI',
    ajuda: 'ferramentas',
    corpo: [blocoEquipamentos(config, salvar)],
    voltar: { acao: () => ir('custos') },
    proximo: { ico: '🏠', texto: 'Início', acao: () => ir('inicio') }
  });
}

/** Tela "Transporte até a obra". */
export async function mostrarTransporte() {
  const config = await lerConfig();
  const salvar = salvadorAutomatico(() => salvarConfig(config));
  const area = h('div');
  const desenhar = () => area.replaceChildren(...[
    botoesTransporte(config, () => { salvar(); desenhar(); }),
    camposTransporte(config, salvar)].filter(Boolean));
  desenhar();
  montarTela({
    titulo: 'Transporte até a obra',
    ajuda: 'transporte',
    corpo: [
      h('h2', {}, 'Como você vai para a obra?'),
      h('p', { class: 'instrucao' }, 'Em cada orçamento o app pergunta a distância e calcula o gasto de ida e volta.'),
      area
    ],
    voltar: { acao: () => ir('config') },
    proximo: { ico: '🏠', texto: 'Início', acao: () => ir('inicio') }
  });
}
