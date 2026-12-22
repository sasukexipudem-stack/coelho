// etapa.js — uma etapa do orçamento numa tela só: nome, serviços (com os dias de cada um),
// quem trabalha (só eu / eu e o parceiro / parceiro + ajudante) e quanto cada um recebe.
// Rota: #/etapa/<orcId>/<etapaId>/editar  e  #/etapa/<orcId>/<etapaId>/item/<itemId> (um serviço).
// Passos antigos (nome, itens, dias, parceiro, resumo) abrem "editar".
import { h, botao, montarTela, campoTexto, campoDinheiro, campoContador, campoDecimal, confirmar, ir, mostrarJanela, escolha, segmento, secao, itemLista, lista } from '../ui.js';
import { lerConfig, salvarConfig, salvarOrcamento, listarParceiros, salvarParceiro, novoParceiro } from '../dados.js';
import { novoId } from '../db.js';
import { areaTotal, totalItem, totalItens, valorEtapa, equivalenteDiarias, arredonda2, somaDiasServicos, diasDaEquipe } from '../calculos.js';
import { brl } from '../formato.js';
import { textoItem } from '../documentos.js';
import { carregarOrc, atualizarDeslocamentos, podeEditar, conferencia } from './orcamento.js';
import { formParceiro } from './parceiro.js';

const fmt = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 });
const diasTxt = (n) => `${n} ${n === 1 ? 'dia' : 'dias'}`;

/** Calculadora de área: medidas somadas menos portas/janelas. aoUsar(area). */
export function calculadoraArea(item, aoUsar) {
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


/** Janela "Como é a conta" (botão pequeno da etapa). */
function explicarConta(nomeParc) {
  const p = nomeParc || 'o parceiro';
  mostrarJanela('Como é a conta da etapa', [
    h('p', {}, h('strong', {}, '1. Os dias. '), 'Em cada serviço você diz mais ou menos quantos dias leva. A etapa soma tudo. Serve para o transporte e para as diárias.'),
    h('p', {}, h('strong', {}, '2. Quem trabalha. '), `"Só eu": você faz tudo. "Eu e ${p}": os dois todos os dias. "${p} + ajudante": você deixa ${p} tocando a obra com mais um e vai para outro serviço.`),
    h('p', {}, h('strong', {}, '3. O cliente paga cada um direto. '), `Ao fim da etapa, um Pix para você e outro para ${p} (dias dele × diária dele). O dinheiro dele não passa pela sua conta: não conta no seu limite do MEI nem no seu imposto, e não dá confusão.`),
    h('p', {}, h('strong', {}, '4. O ajudante. '), `Se você paga, sai da sua parte. Se ${p} paga, o app soma na parte dele e o cliente paga a ele.`),
    h('p', {}, h('strong', {}, '5. Fica para você. '), 'A sua parte menos o ajudante (se for seu) e o transporte. Se o preço não cobre a sua diária e os gastos do dia, aparece um aviso vermelho.'),
    h('p', { class: 'pequeno' }, `Durante a obra você marca no calendário os dias que ${p} trabalhou. A cobrança usa os dias marcados.`)
  ]);
}

export async function mostrar([orcId, etapaId, passo = 'editar', itemId]) {
  const orc = await carregarOrc(orcId);
  if (!orc) return;
  const etapa = orc.etapas.find(e => e.id === etapaId);
  if (!etapa) { ir(`orc/${orc.id}/etapas`); return; }
  if (!podeEditar(orc)) { ir('orc-ver/' + orc.id); return; }
  if (passo !== 'item') passo = 'editar';
  const [config, parceiros] = await Promise.all([lerConfig(), listarParceiros()]);

  const base = `etapa/${orc.id}/${etapa.id}/`;
  const erroEl = h('p', { class: 'erro', role: 'alert' });
  const mostrarErro = (msg) => { erroEl.textContent = msg; erroEl.scrollIntoView({ block: 'center', behavior: 'smooth' }); };
  // guarda os dias de cada um (usados na cobrança e no exemplo) e o transporte
  const sincronizar = () => {
    const d = diasDaEquipe(etapa);
    Object.assign(etapa, { equipe: d.equipe, diasEu: d.diasEu, diasParceiroEstimados: d.diasParceiro, diasAjudante: d.diasAjudante });
    if (d.equipe === 'eu') etapa.parceiroId = null;
    atualizarDeslocamentos(orc, config);
  };
  const salvar = async () => { sincronizar(); await salvarOrcamento(orc); };
  const irPara = (p) => {
    if (p !== 'fim') { ir(base + p); return; }
    // veio do resumo do orçamento? volta para lá
    const doResumo = sessionStorage.getItem('etapaVolta') === orc.id;
    sessionStorage.removeItem('etapaVolta');
    ir(`orc/${orc.id}/${doResumo ? 'resumo' : 'etapas'}`);
  };
  const cab = h('p', { class: 'pequeno', style: 'margin:0 0 6px' }, `Orçamento Nº ${orc.numero} · Etapa: ${etapa.nome || '(sem nome)'}`);

  const telas = {
    editar() {
      if (!etapa.equipe) etapa.equipe = diasDaEquipe(etapa).equipe;
      const soma = somaDiasServicos(etapa.itens);
      if (soma && !etapa.diasManual) etapa.diasEstimados = soma;
      if (!etapa.diasEstimados) etapa.diasEstimados = soma || (config.diaria ? Math.max(1, Math.ceil(totalItens(etapa.itens) / config.diaria)) : 1);
      const parceiroDe = () => parceiros.find(p => p.id === etapa.parceiroId);

      // --- serviços
      const novoItem = (tipo) => async () => {
        const it = { id: novoId(), tipo, descricao: tipo === 'diaria' ? 'Diárias' : '', quantidade: tipo === 'empreitada' ? 1 : 0,
          unidade: tipo === 'm2' ? 'm²' : '', precoUnit: tipo === 'diaria' ? config.diaria : 0, dias: 0, novo: true };
        etapa.itens.push(it);
        await salvar();
        irPara('item/' + it.id);
      };
      const servicos = lista(etapa.itens.map(it => itemLista({
        ico: it.tipo === 'm2' ? '📐' : it.tipo === 'diaria' ? '📅' : '🤝',
        titulo: textoItem(it),
        sub: (it.tipo === 'diaria' ? diasTxt(it.quantidade) : it.dias ? diasTxt(it.dias) : 'dias? toque para pôr') + ' · ✏️ mudar',
        valor: brl(totalItem(it)),
        acao: async () => { await salvar(); irPara('item/' + it.id); }
      })), 'Nenhum serviço ainda. Escolha abaixo como vai cobrar.');

      // --- quem trabalha
      const equipeArea = h('div');
      const contaArea = h('div');
      const diasCampo = campoContador({
        rotulo: 'Dias da etapa', valor: etapa.diasEstimados, min: 1, max: 365,
        dica: soma ? `Soma dos serviços: ${diasTxt(soma)}.` : 'Coloque os dias em cada serviço, ou aqui direto.',
        aoMudar: (v) => { etapa.diasEstimados = v; etapa.diasManual = v !== soma; desenharEquipe(); atualizarConta(); }
      });
      const ajustar = (campo, v) => {
        if (!etapa.diasAjustados) {
          const d = diasDaEquipe(etapa);
          Object.assign(etapa, { diasEu: d.diasEu, diasParceiroEstimados: d.diasParceiro, diasAjudante: d.diasAjudante, diasAjustados: true });
        }
        etapa[campo] = v;
        atualizarConta();
      };
      let cadastrando = null;
      const desenharEquipe = () => {
        const p = parceiroDe();
        const atual = etapa.equipe === 'eu' || !p ? 'eu' : `${etapa.equipe}:${p.id}`;
        const opcoes = [{ valor: 'eu', texto: '🙋 Só eu' },
          ...parceiros.flatMap(x => [
            { valor: 'juntos:' + x.id, texto: `👥 Eu e ${x.nome || 'parceiro'}` },
            { valor: 'parceiro:' + x.id, texto: `🤝 ${x.nome || 'Parceiro'} + 1 ajudante` }])];
        const filhos = [
          escolha(opcoes, atual, (v) => {
            const [eq, id] = v.split(':');
            etapa.equipe = eq; etapa.parceiroId = id || null; etapa.diasAjustados = false;
            desenharEquipe(); atualizarConta();
          })];
        if (!parceiros.length && !cadastrando) {
          filhos.push(h('p', { class: 'pequeno' }, 'Trabalha com alguém (irmão, parceiro)? Cadastre uma vez e ele aparece aqui.'),
            botao('➕', 'Cadastrar parceiro', () => { cadastrando = novoParceiro(); desenharEquipe(); }, 'btn-pequeno'));
        }
        if (cadastrando) {
          filhos.push(h('div', { class: 'cartao' },
            h('h3', {}, '🤝 Cadastrar o parceiro'),
            formParceiro(cadastrando, () => {}),
            botao('✔', 'Salvar parceiro', async () => {
              if (!cadastrando.nome.trim()) { mostrarErro('Escreva o nome do parceiro.'); return; }
              if (!cadastrando.diaria) { mostrarErro('Coloque a diária do parceiro.'); return; }
              await salvarParceiro(cadastrando);
              parceiros.push(cadastrando);
              etapa.equipe = 'juntos'; etapa.parceiroId = cadastrando.id; etapa.diasAjustados = false;
              cadastrando = null; erroEl.textContent = '';
              desenharEquipe(); atualizarConta();
            }, 'btn-principal')));
        }
        const d = diasDaEquipe(etapa);
        if (p && etapa.equipe !== 'eu') {
          filhos.push(h('p', { class: 'pequeno' }, `${p.nome}: diária de ${brl(p.diaria)}. Ele recebe direto do cliente.`));
        }
        if (p && etapa.equipe === 'parceiro') {
          if (etapa.diariaAjudante == null) etapa.diariaAjudante = config.diariaAjudante || 0;
          if (!etapa.ajudantePagoPor) etapa.ajudantePagoPor = 'eu';
          filhos.push(
            campoDinheiro({ rotulo: 'Diária do ajudante', valor: etapa.diariaAjudante, aoMudar: (v) => { etapa.diariaAjudante = v; config.diariaAjudante = v; salvarConfig(config); atualizarConta(); } }),
            h('p', { class: 'pequeno', style: 'margin-bottom:4px' }, 'Quem paga o ajudante?'),
            segmento([{ valor: 'eu', texto: '🙋 Eu pago' }, { valor: 'parceiro', texto: `🤝 ${p.nome} paga` }], etapa.ajudantePagoPor, (v) => { etapa.ajudantePagoPor = v; atualizarConta(); }));
        }
        if (etapa.equipe !== 'eu' && p) {
          filhos.push(h('details', { class: 'ajustar' },
            h('summary', {}, '⚙️ Ajustar os dias de cada um'),
            h('p', { class: 'pequeno' }, 'Só se alguém não for todos os dias. Ex.: você passa só 1 dia para começar.'),
            campoContador({ rotulo: 'Seus dias', valor: d.diasEu, min: 0, max: 365, aoMudar: (v) => ajustar('diasEu', v) }),
            campoContador({ rotulo: `Dias de ${p.nome}`, valor: d.diasParceiro, min: 0, max: 365, aoMudar: (v) => ajustar('diasParceiroEstimados', v) }),
            etapa.equipe === 'parceiro' ? campoContador({ rotulo: 'Dias do ajudante', valor: d.diasAjudante, min: 0, max: 365, aoMudar: (v) => ajustar('diasAjudante', v) }) : null));
        }
        equipeArea.replaceChildren(...filhos.filter(Boolean));
      };

      // --- quanto cada um recebe
      const atualizarConta = () => {
        sincronizar();
        const p = parceiroDe();
        const c = conferencia(etapa, orc, config, p);
        const linha = (rot, val, forte, cls) => h('div', { class: 'linha-valor' }, forte ? h('strong', {}, rot) : h('span', {}, rot), h('strong', cls ? { class: cls } : {}, val));
        const temP = p && c.equipe !== 'eu';
        contaArea.replaceChildren(...[
          h('div', { class: 'cartao' },
            linha('Serviços', brl(totalItens(etapa.itens))),
            orc.deslocamentoModo !== 'nao' && etapa.deslocamento ? linha(`Transporte (${diasTxt(etapa.diasEstimados)}, ida e volta)`, brl(etapa.deslocamento)) : null,
            linha('Valor da etapa para o cliente', brl(c.valor), true, 'destaque')),
          h('div', { class: 'cartao' },
            h('p', { class: 'pequeno', style: 'margin-top:0' }, temP ? 'Ao fim da etapa o cliente faz 2 Pix:' : 'Ao fim da etapa o cliente paga:'),
            linha('🙋 Para você', brl(c.parteVoce), true),
            temP ? linha(`🤝 Para ${p.nome}`, brl(c.parteParceiro), true) : null,
            temP ? h('p', { class: 'pequeno' }, `${diasTxt(c.diasParceiro)} × ${brl(p.diaria)}${c.ajudanteDoParceiro ? ` + ajudante ${brl(c.ajudanteDoParceiro)} (ele paga)` : ''}`) : null),
          h('div', { class: c.abaixo ? 'aviso ruim' : 'aviso bom' },
            h('p', { class: 'pequeno', style: 'margin-top:0' }, '🧮 Conta só sua (não vai para o cliente)'),
            linha('Sua parte', brl(c.parteVoce)),
            c.ajudanteSeu ? linha(`Ajudante (${diasTxt(c.diasAjudante)} × ${brl(etapa.diariaAjudante || 0)})`, '− ' + brl(c.ajudanteSeu)) : null,
            c.deslocamento ? linha('Transporte', '− ' + brl(c.deslocamento)) : null,
            linha('Fica para você', brl(c.sobra), true),
            h('p', { class: 'pequeno' }, c.diasEu
              ? `Uns ${brl(c.porDia)} por dia trabalhado (${diasTxt(c.diasEu)}). O mínimo é ${brl(c.diaMinimo)} por dia (sua diária + gastos do dia).`
              : 'Você não trabalha nesta etapa: é o que sobra por ter pegado a obra.'),
            c.abaixo ? h('p', { class: 'erro' }, `⚠️ O preço não cobra o mínimo (${brl(c.minimo)}). Aumente o preço ou confira os dias.`) : null)
        ].filter(Boolean));
      };

      desenharEquipe();
      atualizarConta();
      const nome = campoTexto({ rotulo: 'Nome da etapa', valor: etapa.nome, placeholder: 'Ex.: Reboco da garagem', aoMudar: (v) => { etapa.nome = v; } });
      return {
        titulo: etapa.nome || 'Etapa',
        corpo: [
          nome,
          secao('🧱 Serviços'),
          servicos,
          h('div', { class: 'atalhos' },
            botao('📐', 'Por m²', novoItem('m2')),
            botao('📅', 'Por dia', novoItem('diaria')),
            botao('🤝', 'Preço fechado', novoItem('empreitada'))),
          secao('👷 Quem trabalha', { texto: '❓ Como é a conta', acao: () => explicarConta(parceiroDe()?.nome || parceiros[0]?.nome) }),
          h('div', { class: 'cartao' }, diasCampo, equipeArea),
          secao('💰 Quanto cada um recebe'),
          contaArea,
          erroEl
        ],
        voltar: { acao: async () => { await salvar(); irPara('fim'); } },
        proximo: {
          ico: '✔', texto: 'Etapa pronta',
          acao: async () => {
            const p = parceiroDe();
            const erro = !etapa.nome.trim() ? 'Escreva o nome da etapa.'
              : !totalItens(etapa.itens) ? 'Coloque pelo menos um serviço com valor.'
              : cadastrando ? 'Termine de cadastrar o parceiro (botão "Salvar parceiro").'
              : etapa.equipe !== 'eu' && p && !p.diaria ? `Falta a diária de ${p.nome}. Arrume em ⚙ → Meu parceiro.`
              : etapa.equipe === 'parceiro' && !etapa.diariaAjudante ? 'Coloque a diária do ajudante.'
              : null;
            if (erro) { mostrarErro(erro); return; }
            await salvar();
            irPara('fim');
          }
        },
        foco: !etapa.nome ? nome.input : null
      };
    },

    item() {
      const it = etapa.itens.find(x => x.id === itemId);
      if (!it) { irPara('editar'); return null; }
      const totalEl = h('p', { class: 'destaque' });
      const extra = h('div');
      // dias que o serviço leva (m² e preço fechado; "por dia" já é em dias)
      const sugestaoDias = () => config.diaria && totalItem(it) ? Math.max(1, Math.round(totalItem(it) / config.diaria)) : 1;
      const diasDica = h('span');
      const campoDias = campoContador({ rotulo: 'Quantos dias leva? (mais ou menos)', valor: it.dias || 0, min: 0, max: 365, aoMudar: (v) => { it.dias = v; } });
      campoDias.querySelector('.dica')?.remove();
      campoDias.append(h('span', { class: 'dica' }, diasDica));
      const tirar = it.novo ? null : botao('🗑️', 'Tirar este serviço', async () => {
        if (await confirmar(`Tirar "${textoItem(it)}" desta etapa?`, { sim: 'Sim, tirar', icoSim: '🗑️', perigo: true })) {
          etapa.itens = etapa.itens.filter(x => x !== it);
          await salvar(); irPara('editar');
        }
      }, 'btn-perigo btn-pequeno');
      const atualizarTotal = () => {
        diasDica.textContent = config.diaria && totalItem(it) ? `Pelo valor e pela sua diária, seriam uns ${diasTxt(sugestaoDias())}. Coloque o que você acha.` : 'Serve para o transporte e as diárias de quem trabalha.';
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
        await salvarOrcamento(orc); irPara('editar');
      } };
      const pronto = (validar) => ({ ico: '✔', texto: 'Pronto', acao: async () => {
        const erro = validar();
        if (erro) { mostrarErro(erro); return; }
        delete it.novo;
        if (it.tipo !== 'diaria' && !it.dias) it.dias = sugestaoDias();
        await salvar(); irPara('editar');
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
            totalEl, campoDias, erroEl, tirar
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
            totalEl, erroEl, tirar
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
          extra, totalEl, campoDias, erroEl, tirar
        ],
        voltar: cancelar,
        proximo: pronto(() => !it.descricao.trim() ? 'Escreva o que vai ser feito.' : !it.precoUnit ? 'Coloque o valor.' : null)
      };
    },

  };

  const t = telas[passo]();
  if (!t) return;
  montarTela({ titulo: t.titulo, ajuda: 'etapa-' + passo, corpo: [cab, ...t.corpo], voltar: t.voltar, proximo: t.proximo });
  if (t.foco) setTimeout(() => t.foco.focus(), 100);
}
