// etapa.js — montar uma etapa do orçamento, uma decisão por tela.
// Rota: #/etapa/<orcId>/<etapaId>/<passo>[/<itemId>]
// Passos: nome → itens (lista; cada item abre "item") → dias → parceiro → resumo → volta para as etapas do orçamento.
import { h, botao, montarTela, campoTexto, campoDinheiro, campoContador, campoDecimal, confirmar, ir, trilha } from '../ui.js';
import { lerConfig, salvarOrcamento, listarParceiros, salvarParceiro, novoParceiro } from '../dados.js';
import { novoId } from '../db.js';
import { areaTotal, totalItem, totalItens, valorEtapa, equivalenteDiarias, arredonda2 } from '../calculos.js';
import { brl } from '../formato.js';
import { textoItem } from '../documentos.js';
import { carregarOrc, atualizarDeslocamentos, podeEditar, conferencia } from './orcamento.js';
import { formParceiro } from './parceiro.js';

const ORDEM = ['nome', 'itens', 'dias', 'parceiro', 'resumo'];
const fmt = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 });

/** Calculadora de área: medidas somadas menos portas/janelas. aoUsar(area). */
function calculadoraArea(item, aoUsar) {
  item.calc = item.calc || { medidas: [{ a: null, b: null }], descontos: [] };
  const c = item.calc;
  const caixa = h('div', { class: 'cartao calculadora' });
  const resultado = h('p', { class: 'destaque' });
  const atualizar = () => { resultado.textContent = `Área: ${fmt.format(areaTotal(c.medidas, c.descontos))} m²`; };

  const linhaMedida = (m, lista, rotA, rotB) => h('div', { class: 'linha medida' },
    campoDecimal({ rotulo: rotA, valor: m.a, sufixo: 'm', aoMudar: (v) => { m.a = v; atualizar(); } }),
    h('span', { class: 'vezes', 'aria-hidden': 'true' }, '×'),
    campoDecimal({ rotulo: rotB, valor: m.b, sufixo: 'm', aoMudar: (v) => { m.b = v; atualizar(); } }),
    h('button', { type: 'button', class: 'btn btn-perigo btn-x', 'aria-label': 'Tirar esta medida', onClick: () => { lista.splice(lista.indexOf(m), 1); desenhar(); } }, '🗑️'));

  const desenhar = () => {
    caixa.replaceChildren(...[
      h('h3', {}, '📐 Calcular a área'),
      h('p', { class: 'pequeno' }, 'Piso: largura × comprimento de cada cômodo. Parede: comprimento × altura de cada parede.'),
      ...c.medidas.map(m => linhaMedida(m, c.medidas, 'Largura', 'Comprimento')),
      botao('➕', 'Somar outro cômodo ou parede', () => { c.medidas.push({ a: null, b: null }); desenhar(); caixa.querySelectorAll('.medida input')[c.medidas.length * 2 - 2]?.focus(); }),
      ...(c.descontos.length ? [h('p', { class: 'pequeno' }, 'Descontar (portas e janelas):')] : []),
      ...c.descontos.map(m => linhaMedida(m, c.descontos, 'Largura', 'Altura')),
      botao('➖', 'Descontar porta ou janela', () => { c.descontos.push({ a: null, b: null }); desenhar(); }),
      resultado,
      botao('✔', 'Usar esta área', () => aoUsar(areaTotal(c.medidas, c.descontos)), 'btn-principal')].filter(Boolean));
    atualizar();
  };
  desenhar();
  return caixa;
}

export async function mostrar([orcId, etapaId, passo = 'itens', itemId]) {
  const orc = await carregarOrc(orcId);
  if (!orc) return;
  const etapa = orc.etapas.find(e => e.id === etapaId);
  if (!etapa) { ir(`orc/${orc.id}/etapas`); return; }
  if (!podeEditar(orc)) { ir('orc-ver/' + orc.id); return; }
  const [config, parceiros] = await Promise.all([lerConfig(), listarParceiros()]);

  const base = `etapa/${orc.id}/${etapa.id}/`;
  const erroEl = h('p', { class: 'erro', role: 'alert' });
  const mostrarErro = (msg) => { erroEl.textContent = msg; erroEl.scrollIntoView({ block: 'center', behavior: 'smooth' }); };
  const salvar = async () => { atualizarDeslocamentos(orc, config); await salvarOrcamento(orc); };
  const irPara = (p) => {
    if (p !== 'fim') { ir(base + p); return; }
    // veio do resumo do orçamento? volta para lá
    const doResumo = sessionStorage.getItem('etapaVolta') === orc.id;
    sessionStorage.removeItem('etapaVolta');
    ir(`orc/${orc.id}/${doResumo ? 'resumo' : 'etapas'}`);
  };
  const seguir = async (validar, destino) => {
    const erro = validar ? validar() : null;
    if (erro) { mostrarErro(erro); return; }
    await salvar();
    irPara(destino || ORDEM[ORDEM.indexOf(passo) + 1] || 'fim');
  };
  const voltarPara = (p) => ({ acao: async () => { await salvar(); irPara(p); } });
  const NOMES = { nome: 'Nome', itens: 'Serviços', dias: 'Dias', parceiro: 'Parceiro', resumo: 'Resumo' };
  const cab = h('div', {},
    h('p', { class: 'pequeno', style: 'margin:0 0 4px' }, `Orçamento Nº ${orc.numero} · Etapa: ${etapa.nome || '(sem nome)'}`),
    trilha(ORDEM.map(p => ({ id: p, nome: NOMES[p] })), passo === 'item' ? 'itens' : passo, async (p) => { await salvar(); irPara(p); }));

  const telas = {
    nome() {
      const campo = campoTexto({ rotulo: 'Nome da etapa', valor: etapa.nome, placeholder: 'Ex.: Reboco da garagem', aoMudar: (v) => { etapa.nome = v; } });
      return {
        titulo: 'Nome da etapa',
        corpo: [h('h2', {}, 'Como se chama esta etapa?'), campo, erroEl],
        voltar: voltarPara('fim'),
        proximo: { acao: () => seguir(() => etapa.nome.trim() ? null : 'Escreva o nome da etapa.') },
        foco: campo.input
      };
    },

    itens() {
      const novoItem = (tipo) => async () => {
        const it = { id: novoId(), tipo, descricao: tipo === 'diaria' ? 'Diárias' : '', quantidade: tipo === 'empreitada' ? 1 : 0,
          unidade: tipo === 'm2' ? 'm²' : '', precoUnit: tipo === 'diaria' ? config.diaria : 0, novo: true };
        etapa.itens.push(it);
        await salvarOrcamento(orc);
        irPara('item/' + it.id);
      };
      const cards = etapa.itens.map(it => h('div', { class: 'cartao' },
        h('div', { class: 'linha-valor' }, h('span', {}, textoItem(it)), h('strong', {}, brl(totalItem(it)))),
        h('div', { class: 'linha-acoes' },
          botao('✏️', 'Mudar', () => irPara('item/' + it.id)),
          botao('🗑️', 'Tirar', async () => {
            if (await confirmar(`Tirar "${textoItem(it)}" desta etapa?`, { sim: 'Sim, tirar', icoSim: '🗑️', perigo: true })) {
              etapa.itens = etapa.itens.filter(x => x !== it);
              await salvarOrcamento(orc);
              mostrar([orc.id, etapa.id, 'itens']);
            }
          }, 'btn-perigo'))));
      return {
        titulo: etapa.nome || 'Etapa',
        corpo: [
          h('h2', {}, etapa.itens.length ? 'Serviços desta etapa' : 'Como vai cobrar esta etapa?'),
          h('p', { class: 'instrucao' }, 'Pode misturar: metro quadrado, dias e preço fechado.'),
          ...cards,
          etapa.itens.length ? h('div', { class: 'linha-valor' }, h('span', {}, 'Serviços da etapa'), h('strong', {}, brl(totalItens(etapa.itens)))) : null,
          h('div', { class: 'escolhas' },
            botao('📐', 'Por metro quadrado', novoItem('m2'), 'btn-principal'),
            botao('📅', 'Por dia', novoItem('diaria'), 'btn-principal'),
            botao('🤝', 'Preço fechado', novoItem('empreitada'), 'btn-principal')),
          erroEl
        ],
        voltar: voltarPara('fim'),
        proximo: { acao: () => seguir(() => totalItens(etapa.itens) ? null : 'Coloque pelo menos um serviço com valor.') }
      };
    },

    item() {
      const it = etapa.itens.find(x => x.id === itemId);
      if (!it) { irPara('itens'); return null; }
      const totalEl = h('p', { class: 'destaque' });
      const extra = h('div');
      const atualizarTotal = () => {
        totalEl.textContent = `Total: ${brl(totalItem(it))}`;
        if (it.tipo === 'empreitada') {
          const eq = equivalenteDiarias(it.precoUnit, config.diaria);
          extra.replaceChildren(...[config.diaria && it.precoUnit
            ? h('div', { class: eq < 1 ? 'aviso ruim' : 'aviso bom' }, h('p', {},
              `Isso equivale a ${fmt.format(eq)} ${eq === 1 ? 'diária' : 'diárias'} (sua diária: ${brl(config.diaria)}).`,
              eq < 1 ? ' Está abaixo do valor de um dia de trabalho.' : ''))
            : ''].filter(Boolean));
        }
      };
      const cancelar = { acao: async () => {
        if (it.novo) etapa.itens = etapa.itens.filter(x => x !== it);
        await salvarOrcamento(orc); irPara('itens');
      } };
      const pronto = (validar) => ({ ico: '✔', texto: 'Pronto', acao: async () => {
        const erro = validar();
        if (erro) { mostrarErro(erro); return; }
        delete it.novo;
        await salvar(); irPara('itens');
      } });

      if (it.tipo === 'm2' && !it.descricao) {
        // primeiro escolhe o serviço
        const escolher = async (s) => { it.descricao = s.nome; it.unidade = s.unidade; it.precoUnit = s.preco; it.servicoId = s.id; await salvarOrcamento(orc); mostrar([orc.id, etapa.id, 'item', it.id]); };
        const outro = campoTexto({ rotulo: 'Ou escreva outro serviço', aoMudar: () => {} });
        return {
          titulo: 'Qual serviço?',
          corpo: [
            h('h2', {}, 'Qual serviço?'),
            h('div', { class: 'escolhas' }, ...config.servicos.filter(s => s.nome).map(s =>
              botao('🧱', `${s.nome}${s.preco ? ` — ${brl(s.preco)}/${s.unidade}` : ''}`, () => escolher(s)))),
            outro,
            botao('✔', 'Usar este serviço', () => {
              if (!outro.input.value.trim()) { mostrarErro('Escreva o nome do serviço.'); return; }
              escolher({ nome: outro.input.value.trim(), unidade: 'm²', preco: 0, id: null });
            }),
            erroEl
          ],
          voltar: cancelar
        };
      }

      if (it.tipo === 'm2') {
        const area = campoDecimal({ rotulo: `Quantidade (${it.unidade})`, valor: it.quantidade || null, sufixo: it.unidade, aoMudar: (v) => { it.quantidade = v || 0; atualizarTotal(); } });
        const calcLugar = h('div');
        const abrirCalc = botao('📐', 'Calcular a área', () => {
          calcLugar.replaceChildren(...[calculadoraArea(it, (a) => {
            it.quantidade = arredonda2(a);
            area.input.value = String(it.quantidade).replace('.', ',');
            calcLugar.replaceChildren(); abrirCalc.hidden = false;
            atualizarTotal();
            area.scrollIntoView({ block: 'center', behavior: 'smooth' });
          })].filter(Boolean));
          abrirCalc.hidden = true;
        });
        atualizarTotal();
        return {
          titulo: it.descricao,
          corpo: [
            h('h2', {}, it.descricao),
            botao('🔁', 'Trocar o serviço', async () => { it.descricao = ''; await salvarOrcamento(orc); mostrar([orc.id, etapa.id, 'item', it.id]); }),
            area, abrirCalc, calcLugar,
            campoDinheiro({ rotulo: `Preço por ${it.unidade}`, valor: it.precoUnit, aoMudar: (v) => { it.precoUnit = v; atualizarTotal(); } }),
            totalEl, erroEl
          ],
          voltar: cancelar,
          proximo: pronto(() => !it.quantidade ? 'Coloque a área (ou use "Calcular a área").' : !it.precoUnit ? 'Coloque o preço por ' + it.unidade + '.' : null)
        };
      }

      if (it.tipo === 'diaria') {
        atualizarTotal();
        return {
          titulo: 'Por dia',
          corpo: [
            h('h2', {}, 'Quantos dias de trabalho?'),
            campoContador({ rotulo: 'Dias', valor: it.quantidade || 1, min: 1, max: 365, aoMudar: (v) => { it.quantidade = v; atualizarTotal(); } }),
            campoDinheiro({ rotulo: 'Valor da diária', valor: it.precoUnit, aoMudar: (v) => { it.precoUnit = v; atualizarTotal(); } }),
            campoTexto({ rotulo: 'O que vai fazer', dica: 'Aparece no orçamento.', valor: it.descricao, aoMudar: (v) => { it.descricao = v; } }),
            totalEl, erroEl
          ],
          voltar: cancelar,
          proximo: pronto(() => { if (!it.quantidade) it.quantidade = 1; return !it.precoUnit ? 'Coloque o valor da diária.' : null; })
        };
      }

      // empreitada (preço fechado)
      atualizarTotal();
      return {
        titulo: 'Preço fechado',
        corpo: [
          h('h2', {}, 'Serviço por preço fechado'),
          campoTexto({ rotulo: 'O que vai ser feito', dica: 'Aparece no orçamento.', valor: it.descricao, placeholder: 'Ex.: Muro de divisa', aoMudar: (v) => { it.descricao = v; } }),
          campoDinheiro({ rotulo: 'Valor fechado', valor: it.precoUnit, aoMudar: (v) => { it.precoUnit = v; atualizarTotal(); } }),
          extra, totalEl, erroEl
        ],
        voltar: cancelar,
        proximo: pronto(() => !it.descricao.trim() ? 'Escreva o que vai ser feito.' : !it.precoUnit ? 'Coloque o valor.' : null)
      };
    },

    dias() {
      const diasDeDiaria = etapa.itens.filter(i => i.tipo === 'diaria').reduce((s, i) => s + i.quantidade, 0);
      const sugestao = diasDeDiaria || (config.diaria ? Math.max(1, Math.ceil(totalItens(etapa.itens) / config.diaria)) : 1);
      if (!etapa.diasEstimados) etapa.diasEstimados = sugestao;
      return {
        titulo: 'Dias da etapa',
        corpo: [
          h('h2', {}, 'Quantos dias esta etapa deve levar?'),
          h('p', { class: 'instrucao' }, `Mais ou menos. Pelo valor e pela sua diária, seriam uns ${sugestao} dias.`),
          campoContador({ rotulo: 'Dias de serviço', valor: etapa.diasEstimados, min: 1, max: 365, aoMudar: (v) => { etapa.diasEstimados = v; } }),
          h('p', { class: 'pequeno' }, 'Serve para calcular o transporte e conferir se o preço paga a sua diária.')
        ],
        voltar: voltarPara('itens'),
        proximo: { acao: () => seguir() }
      };
    },

    parceiro() {
      const area = h('div');
      let cadastrando = null;
      const desenhar = () => {
        const escolhido = parceiros.find(p => p.id === etapa.parceiroId);
        const filhos = [h('div', { class: 'escolhas' },
          botao(!etapa.parceiroId ? '✅' : '🙋', 'Não, só eu', () => { etapa.parceiroId = null; seguir(); }, !etapa.parceiroId && etapa.parceiroEscolhido ? 'btn-principal' : ''),
          ...parceiros.map(p => botao(etapa.parceiroId === p.id ? '✅' : '🤝', `Sim, com ${p.nome || 'parceiro'}`, () => {
            etapa.parceiroId = p.id; etapa.parceiroEscolhido = true;
            if (!etapa.diasParceiroEstimados) etapa.diasParceiroEstimados = etapa.diasEstimados;
            desenhar();
          }, etapa.parceiroId === p.id ? 'btn-principal' : '')),
          !parceiros.length && !cadastrando ? botao('🤝', 'Sim, com parceiro', () => { cadastrando = novoParceiro(); desenhar(); }) : null)];
        if (cadastrando) {
          filhos.push(h('div', { class: 'cartao' },
            h('h3', {}, '🤝 Cadastrar o parceiro'),
            formParceiro(cadastrando, () => {}),
            botao('✔', 'Salvar parceiro', async () => {
              if (!cadastrando.nome.trim()) { mostrarErro('Escreva o nome do parceiro.'); return; }
              if (!cadastrando.diaria) { mostrarErro('Coloque a diária do parceiro.'); return; }
              await salvarParceiro(cadastrando);
              parceiros.push(cadastrando);
              etapa.parceiroId = cadastrando.id; etapa.parceiroEscolhido = true;
              etapa.diasParceiroEstimados = etapa.diasEstimados;
              cadastrando = null; erroEl.textContent = '';
              desenhar();
            }, 'btn-principal')));
        }
        if (escolhido) {
          filhos.push(campoContador({
            rotulo: `Mais ou menos quantos dias ${escolhido.nome || 'ele'} vai trabalhar nesta etapa?`,
            dica: `Diária dele: ${brl(escolhido.diaria)}. Os dias certos você marca durante a obra.`,
            valor: etapa.diasParceiroEstimados, min: 0, max: 365, aoMudar: (v) => { etapa.diasParceiroEstimados = v; }
          }));
        }
        area.replaceChildren(...[...filhos.filter(Boolean)].filter(Boolean));
      };
      desenhar();
      return {
        titulo: 'Parceiro',
        corpo: [h('h2', {}, 'O parceiro trabalha nesta etapa?'), h('p', { class: 'instrucao' }, 'O cliente paga a parte dele direto no Pix dele. Isso não aparece no orçamento.'), area, erroEl],
        voltar: voltarPara('dias'),
        proximo: {
          acao: () => seguir(() => {
            if (cadastrando) return 'Termine de cadastrar o parceiro (botão "Salvar parceiro").';
            const p = parceiros.find(x => x.id === etapa.parceiroId);
            if (p && !p.diaria) return `Falta a diária de ${p.nome}. Arrume em Meus dados e preços → Meu parceiro.`;
            return null;
          })
        }
      };
    },

    resumo() {
      const parc = parceiros.find(p => p.id === etapa.parceiroId);
      const c = conferencia(etapa, orc, config, parc);
      const linhas = [
        h('div', { class: 'linha-valor' }, h('span', {}, 'Serviços'), h('strong', {}, brl(totalItens(etapa.itens))))
      ];
      if (orc.deslocamentoModo !== 'nao' && etapa.deslocamento) {
        linhas.push(h('div', { class: 'linha-valor' }, h('span', {}, `Transporte (${etapa.diasEstimados} dias, ida e volta)`), h('strong', {}, brl(etapa.deslocamento))));
      }
      linhas.push(h('div', { class: 'linha-valor' }, h('strong', {}, 'Valor da etapa para o cliente'), h('strong', { class: 'destaque' }, brl(valorEtapa(etapa, orc.deslocamentoModo)))));
      const conta = [];
      if (parc) conta.push(h('div', { class: 'linha-valor' }, h('span', {}, `${parc.nome}: ${etapa.diasParceiroEstimados} dias × ${brl(parc.diaria)}`), h('strong', {}, '− ' + brl(etapa.diasParceiroEstimados * parc.diaria))));
      if (orc.deslocamentoModo !== 'nao' && etapa.deslocamento) conta.push(h('div', { class: 'linha-valor' }, h('span', {}, 'Transporte'), h('strong', {}, '− ' + brl(etapa.deslocamento))));
      conta.push(h('div', { class: 'linha-valor' }, h('strong', {}, 'Fica para você'), h('strong', {}, brl(c.sobra))));
      conta.push(h('p', {}, `Uns ${brl(c.porDia)} por dia, em ${etapa.diasEstimados} dias. O mínimo é ${brl(c.diaMinimo)} por dia (sua diária + gastos do dia).`));
      return {
        titulo: 'Resumo da etapa',
        corpo: [
          h('h2', {}, etapa.nome),
          h('div', { class: 'cartao' }, ...linhas),
          h('h3', {}, '🧮 Conta só sua (não vai para o cliente)'),
          h('div', { class: c.abaixo ? 'aviso ruim' : 'aviso bom' }, ...conta,
            c.abaixo ? h('p', { class: 'erro' }, `⚠️ O valor está abaixo do mínimo (${brl(c.minimo)}). Confira o preço ou os dias.`) : null)
        ],
        voltar: voltarPara('parceiro'),
        proximo: { ico: '✔', texto: 'Etapa pronta', acao: () => seguir(null, 'fim') }
      };
    }
  };

  if (!telas[passo]) passo = 'itens';
  const t = telas[passo]();
  if (!t) return;
  montarTela({ titulo: t.titulo, ajuda: 'etapa-' + passo, corpo: [cab, ...t.corpo], voltar: t.voltar, proximo: t.proximo });
  if (t.foco) setTimeout(() => t.foco.focus(), 100);
}
