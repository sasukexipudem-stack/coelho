// orcamento.js — "Novo orçamento" em 4 passos: cliente → obra (distância e transporte) → etapas → resumo.
// Entrada, material e validade são opcionais: abrem pelo resumo ("Mudar") e voltam para ele.
// Rotas: #/novo-orcamento (cria e redireciona) e #/orc/<id>/<passo>[/r].
// Cada etapa (serviços, dias, quem trabalha) fica em etapa.js (#/etapa/.../editar).
import { h, botao, montarTela, campoTexto, campoDinheiro, campoContador, confirmar, recado, ir, perguntarOpcoes, trilha, itemLista, lista as listaUI, escolha, segmento, secao } from '../ui.js';
import {
  lerPerfil, lerConfig, salvarConfig, lerOrcamento, salvarOrcamento, novoOrcamento, listarOrcamentos,
  listarClientes, lerCliente, salvarCliente, novoCliente, novaEtapa, listarParceiros, ETAPAS_SUGERIDAS, regras
} from '../dados.js';
import { custoDeslocamento, valorEtapa, totalOrcamento, custoPorDia, contaDoOrcamento, diasDaEquipe } from '../calculos.js';
import { brl, mascaraTelefone, mascaraCPF } from '../formato.js';
import { botoesTransporte, camposTransporte } from './precos.js';
import { pdfOrcamento } from '../documentos.js';
import { compartilharArquivo, baixarArquivo } from '../compartilhar.js';

const ORDEM = ['cliente', 'obra', 'etapas', 'resumo'];
const EXTRAS = ['entrada', 'material', 'finalizar'];          // opcionais, pelo resumo
const ANTIGOS = { distancia: 'obra', deslocamento: 'obra' };  // links velhos
const NOME_PASSO = { cliente: 'Cliente', obra: 'Obra e transporte', etapas: 'Etapas', resumo: 'Resumo' };

// ---------- comum (usado também por etapa.js) ----------

export async function carregarOrc(id) {
  const orc = id && await lerOrcamento(id);
  if (!orc) { recado('Esse orçamento não existe mais.', 3000); ir('orcs'); return null; }
  return orc;
}

/** Recalcula o deslocamento de cada etapa (km do orçamento × dias da etapa). */
export function atualizarDeslocamentos(orc, config) {
  for (const e of orc.etapas) {
    if (e.situacao !== 'aberta') continue;
    e.deslocamento = orc.deslocamentoModo === 'nao' ? 0 : custoDeslocamento(config.transporte, orc.km || 0, e.diasEstimados || 0);
  }
}

/** Dá para mudar o orçamento enquanto nenhuma etapa foi cobrada. */
export function podeEditar(orc) {
  return ['rascunho', 'enviado', 'aprovado', 'recusado'].includes(orc.situacao) && orc.etapas.every(e => e.situacao === 'aberta');
}

/** Conta da etapa: quem trabalha, quanto o cliente paga a cada um, o que fica para você e o mínimo. */
export function conferencia(etapa, orc, config, parceiro) {
  return contaDoOrcamento(etapa, orc, { config, custoDia: custoPorDia(config.custos, regras(), config.diasPorMes), parceiro });
}

/** Texto curto de quem trabalha na etapa. */
export function textoEquipe(etapa, parceiros) {
  const p = parceiros.find(x => x.id === etapa.parceiroId);
  const eq = diasDaEquipe(etapa).equipe;
  if (!p || eq === 'eu') return '🙋 só você';
  return eq === 'juntos' ? `👥 você e ${p.nome}` : `🤝 ${p.nome} + ajudante`;
}

/** Gera o PDF do orçamento e abre o "Compartilhar" (WhatsApp). Marca como enviado. */
export async function enviarPDF(orc, { salvarNoCelular = false } = {}) {
  const [perfil, cliente, parceiros] = await Promise.all([lerPerfil(), lerCliente(orc.clienteId), listarParceiros()]);
  if (!orc.enviadoEm) orc.enviadoEm = new Date().toISOString();
  const { blob, nome } = pdfOrcamento({ perfil, cliente, orc, parceiros });
  if (salvarNoCelular) { baixarArquivo(blob, nome); recado('📄 PDF salvo na pasta Downloads', 3000); }
  else {
    const r = await compartilharArquivo(blob, nome);
    if (r === 'cancelado') return;
    if (r === 'baixado') recado('📄 PDF salvo na pasta Downloads', 3000);
  }
  if (orc.situacao === 'rascunho') orc.situacao = 'enviado';
  await salvarOrcamento(orc);
}

// ---------- telas ----------

/** #/novo-orcamento: reaproveita um rascunho vazio, senão cria. */
export async function novo() {
  const orcs = await listarOrcamentos();
  let orc = orcs.find(o => o.situacao === 'rascunho' && !o.clienteId && !o.etapas.length);
  if (!orc) { orc = await novoOrcamento(); await salvarOrcamento(orc); }
  location.replace(`#/orc/${orc.id}/cliente`);
}

function passosValidos(config) {
  const modo = config.transporte.modo;
  // de ônibus o gasto é a passagem do dia: não precisa da distância
  return ORDEM.filter(p => !(modo === 'nenhum' && p === 'obra'));
}

export async function mostrar([id, passo = 'cliente', volta]) {
  const orc = await carregarOrc(id);
  if (!orc) return;
  if (!podeEditar(orc)) { recado('Esse orçamento já tem etapa cobrada e não pode mais ser mudado.', 3500); ir('orc-ver/' + orc.id); return; }
  const config = await lerConfig();
  passo = ANTIGOS[passo] || passo;
  if (EXTRAS.includes(passo)) volta = 'r';
  else if (!ORDEM.includes(passo)) passo = 'cliente';
  if (passo === 'etapas') sessionStorage.removeItem('etapaVolta');
  const lista = passosValidos(config);
  if (!lista.includes(passo) && !EXTRAS.includes(passo)) passo = 'etapas';
  const i = lista.indexOf(passo);
  const anterior = lista[i - 1];
  const proximoPasso = lista[i + 1];

  const erroEl = h('p', { class: 'erro', role: 'alert' });
  const mostrarErro = (msg) => { erroEl.textContent = msg; erroEl.scrollIntoView({ block: 'center', behavior: 'smooth' }); };
  const seguir = async (validar) => {
    const erro = validar ? await validar() : null;
    if (erro) { mostrarErro(erro); return; }
    await salvarOrcamento(orc);
    ir(`orc/${orc.id}/${volta === 'r' ? 'resumo' : proximoPasso}`);
  };
  // Voltar também guarda o que foi mudado nesta tela
  const voltar = { acao: async () => {
    if (passo === 'material') orc.materiais = orc.materiais.filter(m => m.nome.trim());
    await salvarOrcamento(orc);
    if (volta === 'r') { ir(`orc/${orc.id}/resumo`); return; }
    ir(anterior ? `orc/${orc.id}/${anterior}` : (orc.situacao === 'rascunho' ? 'inicio' : 'orc-ver/' + orc.id));
  } };
  // passos clicáveis: salva e pula direto
  const etapaTxt = h('div', {},
    h('p', { class: 'pequeno', style: 'margin:0 0 4px' }, `Orçamento Nº ${orc.numero}`),
    trilha(lista.map(p => ({ id: p, nome: NOME_PASSO[p] })), passo, async (p) => {
      if (passo === 'material') orc.materiais = orc.materiais.filter(m => m.nome.trim());
      await salvarOrcamento(orc);
      ir(`orc/${orc.id}/${p}`);
    }));

  const telas = {
    async cliente() {
      const clientes = await listarClientes();
      let atual = orc.clienteId ? clientes.find(c => c.id === orc.clienteId) : null;
      const area = h('div');
      const busca = campoTexto({ rotulo: '🔎 Procurar cliente', valor: '', aoMudar: () => desenhar() });

      const desenhar = () => {
        const termo = busca.input.value.trim().toLowerCase();
        const filtrados = clientes.filter(c => !termo || c.nome.toLowerCase().includes(termo)).slice(0, 30);
        const filhos = [];
        if (clientes.length > 6) filhos.push(busca);
        filhos.push(h('div', { class: 'escolhas' },
          ...filtrados.map(c => botao(c.id === atual?.id ? '✅' : '👤', c.nome || '(sem nome)', () => {
            atual = c; orc.clienteId = c.id; desenhar();
          }, c.id === atual?.id ? 'btn-principal' : ''))));
        filhos.push(botao('➕', 'Cliente novo', async () => {
          const c = novoCliente();
          clientes.push(c);
          atual = c; orc.clienteId = c.id;
          await salvarCliente(c);
          desenhar();
          area.querySelector('.cartao input')?.focus();
        }));
        if (atual) {
          const salvarC = () => salvarCliente(atual);
          filhos.push(h('div', { class: 'cartao' },
            h('h3', {}, '👤 Dados do cliente'),
            campoTexto({ rotulo: 'Nome', valor: atual.nome, aoMudar: (v) => {
              atual.nome = v; salvarC();
              const rotuloBtn = area.querySelector('.escolhas .btn-principal span:last-child');
              if (rotuloBtn) rotuloBtn.textContent = v || '(sem nome)';
            } }),
            campoTexto({
              rotulo: 'Telefone (WhatsApp)', tipo: 'tel', teclado: 'tel', valor: atual.telefone, placeholder: '(00) 00000-0000',
              aoMudar: (v, input) => { input.value = mascaraTelefone(v); atual.telefone = input.value; salvarC(); }
            }),
            campoTexto({ rotulo: 'Endereço da obra', valor: atual.endereco, aoMudar: (v) => { atual.endereco = v; salvarC(); } }),
            h('label', { class: 'campo-check' },
              h('input', { type: 'checkbox', checked: !!atual.pedeNota, onChange: (ev) => { atual.pedeNota = ev.target.checked; salvarC(); desenhar(); } }),
              h('span', {}, '🧾 Este cliente quer nota fiscal', h('small', {}, 'Pessoa física só precisa se pedir. Os recebimentos dele já entram na lista de notas.'))),
            atual.pedeNota ? campoTexto({
              rotulo: 'CPF (para a nota)', teclado: 'numeric', valor: mascaraCPF(atual.cpf),
              aoMudar: (v, input) => { input.value = mascaraCPF(v); atual.cpf = input.value; salvarC(); }
            }) : null));
        }
        area.replaceChildren(...[...filhos].filter(Boolean));
      };
      desenhar();
      return {
        titulo: 'Cliente',
        corpo: [h('h2', {}, 'Para quem é o orçamento?'), h('p', { class: 'instrucao' }, 'Escolha o cliente ou cadastre um novo.'), area, erroEl],
        proximo: { acao: () => seguir(() => !atual ? 'Escolha um cliente ou toque em "Cliente novo".' : (atual.nome || '').trim().length < 2 ? 'Escreva o nome do cliente.' : null) }
      };
    },

    async obra() {
      const area = h('div');
      const modoTransp = () => config.transporte.modo;
      const desenhar = () => {
        if (!modoTransp()) {
          area.replaceChildren(...[
            h('div', { class: 'aviso' }, h('p', {}, 'Antes: como você vai para as obras?')),
            botoesTransporte(config, async () => { await salvarConfig(config); desenhar(); })].filter(Boolean));
          return;
        }
        if (modoTransp() === 'nenhum') { orc.km = orc.km ?? 0; orc.deslocamentoModo = 'nao'; seguir(); return; }
        const precisaKm = modoTransp() !== 'onibus';
        if (!precisaKm) orc.km = orc.km ?? 0;
        const opcoes = [['🏠', 'Perto', 10], ['🚗', 'Médio', 30], ['🛣️', 'Longe', 60]];
        const exemplo = h('p', { class: 'pequeno' });
        const atualizarExemplo = () => {
          const v = custoDeslocamento(config.transporte, orc.km || 0, 5);
          exemplo.textContent = precisaKm && !orc.km ? '' : v ? `Cada 5 dias de serviço dão uns ${brl(v)} de ida e volta.`
            : modoTransp() === 'onibus' ? 'Falta o preço da passagem em ⚙ → Transporte.' : 'Falta o preço da gasolina ou os km por litro em ⚙ → Transporte.';
        };
        const km = precisaKm ? campoContador({
          rotulo: 'Ou os km certinho (só a ida)', valor: orc.km || 0, min: 0, max: 400,
          aoMudar: (v) => { orc.km = v; atualizarExemplo(); }
        }) : null;
        area.replaceChildren(...[
          precisaKm ? h('h3', {}, '📍 A obra fica a quantos km da sua casa?') : null,
          precisaKm ? escolha(opcoes.map(([ico, nome, n]) => ({ valor: n, texto: `${ico} ${nome} (${n} km)` })), orc.km, (v) => {
            orc.km = v; const inp = km.querySelector('input'); inp.value = String(v); atualizarExemplo();
          }) : null,
          km,
          exemplo,
          h('h3', {}, '🚗 O transporte no preço'),
          segmento([
            { valor: 'embutido', texto: '➕ Somar sem mostrar' },
            { valor: 'linha', texto: '📄 Mostrar à parte' },
            { valor: 'nao', texto: '🚫 Não cobrar' }
          ], orc.deslocamentoModo, (v) => { orc.deslocamentoModo = v; }),
          h('p', { class: 'pequeno' }, '"Somar sem mostrar" põe o gasto dentro do preço de cada etapa. "Mostrar à parte" aparece como "Deslocamento" no PDF.')].filter(Boolean));
        atualizarExemplo();
      };
      desenhar();
      return {
        titulo: 'Obra e transporte',
        corpo: [h('p', { class: 'instrucao' }, 'O app usa isso para calcular o gasto de ida e volta de cada etapa.'), area, erroEl],
        proximo: {
          acao: () => seguir(() => {
            if (!modoTransp()) return 'Escolha como você vai para a obra.';
            if (orc.km === null || orc.km === undefined) return 'Escolha Perto, Médio ou Longe, ou coloque os km.';
            atualizarDeslocamentos(orc, config);
            return null;
          })
        }
      };
    },

    async etapas() {
      const parceiros = await listarParceiros();
      const cards = orc.etapas.map((e, n) => h('div', { class: 'cartao' },
        h('div', { class: 'linha-valor' }, h('strong', {}, `${n + 1}. ${e.nome}`), h('strong', {}, brl(valorEtapa(e, orc.deslocamentoModo)))),
        h('p', { class: 'pequeno' }, `${e.itens.length} ${e.itens.length === 1 ? 'serviço' : 'serviços'} · ${e.diasEstimados || '?'} dias · ${textoEquipe(e, parceiros)}`),
        h('div', { class: 'linha-acoes' },
        botao('✏️', 'Mudar', () => ir(`etapa/${orc.id}/${e.id}/editar`), 'btn-pequeno'),
        botao('🗑️', 'Tirar', async () => {
          if (await confirmar(`Tirar a etapa "${e.nome}" do orçamento?`, { sim: 'Sim, tirar', icoSim: '🗑️', perigo: true })) {
            orc.etapas = orc.etapas.filter(x => x !== e);
            await salvarOrcamento(orc);
            mostrar([orc.id, 'etapas']);
          }
        }, 'btn-perigo btn-pequeno'))));
      return {
        titulo: 'Etapas da obra',
        corpo: [
          h('h2', {}, 'Quais são as etapas da obra?'),
          h('p', { class: 'instrucao' }, 'O cliente paga ao fim de cada etapa. Uma obra pequena pode ter uma etapa só. Em cada etapa você diz os serviços, os dias e quem trabalha.'),
          ...cards,
          orc.etapas.length ? h('div', { class: 'aviso bom' }, h('div', { class: 'linha-valor' }, h('span', {}, 'Total da mão de obra'), h('strong', { class: 'destaque' }, brl(totalOrcamento(orc))))) : null,
          botao('➕', orc.etapas.length ? 'Adicionar outra etapa' : 'Adicionar etapa', () => escolherNomeEtapa(orc), 'btn-principal'),
          erroEl
        ],
        proximo: {
          acao: () => seguir(() => !orc.etapas.length ? 'Adicione pelo menos uma etapa.'
            : orc.etapas.some(e => !valorEtapa(e, orc.deslocamentoModo)) ? 'Tem etapa sem valor. Toque em "Mudar" e coloque os serviços.' : null)
        }
      };
    },

    async entrada() {
      const area = h('div');
      let quer = orc.entrada.valor > 0 ? true : orc.entrada.querEntrada ?? null;
      const desenhar = () => {
        area.replaceChildren(...[
          h('div', { class: 'escolhas' },
            botao(quer === false ? '✅' : '🙅', 'Não, só ao fim de cada etapa', () => { quer = false; orc.entrada.valor = 0; orc.entrada.querEntrada = false; seguir(); }, quer === false ? 'btn-principal' : ''),
            botao(quer === true ? '✅' : '💵', 'Sim, vai dar entrada', () => { quer = true; orc.entrada.querEntrada = true; desenhar(); area.querySelector('input')?.focus(); }, quer === true ? 'btn-principal' : '')),
          quer ? campoDinheiro({ rotulo: 'Valor da entrada', dica: `Total da obra: ${brl(totalOrcamento(orc))}. A entrada é descontada aos poucos em cada etapa.`, valor: orc.entrada.valor, aoMudar: (v) => { orc.entrada.valor = v; } }) : null].filter(Boolean));
      };
      desenhar();
      return {
        titulo: 'Entrada',
        corpo: [h('h2', {}, 'O cliente vai dar entrada antes de começar?'), h('p', { class: 'instrucao' }, 'A entrada é paga para você (o responsável pela obra).'), area, erroEl],
        proximo: {
          acao: () => seguir(() => {
            if (quer === null) return 'Escolha uma das opções.';
            if (quer && !orc.entrada.valor) return 'Coloque o valor da entrada.';
            if (quer && orc.entrada.valor >= totalOrcamento(orc)) return 'A entrada não pode ser o valor todo da obra.';
            return null;
          })
        }
      };
    },

    async material() {
      const lista = h('div', { class: 'itens-mat' });
      // mudou à mão: deixa de ser conta do app (refazer a conta pergunta antes de trocar)
      const campo = (m, qual, classe, rotulo, placeholder) => h('input', {
        type: 'text', class: classe, value: m[qual], placeholder, 'aria-label': rotulo, autocomplete: 'off',
        onInput: (ev) => { m[qual] = ev.target.value; delete m.calc; }
      });
      const desenhar = () => {
        lista.hidden = !orc.materiais.length;
        lista.replaceChildren(...orc.materiais.map((m) => h('div', { class: 'item-mat' },
          campo(m, 'nome', 'nome', 'Material', 'Nome do material'),
          campo(m, 'quantidade', 'quanto', `Quanto de ${m.nome || 'material'}`, 'Quanto? Ex.: 20 sacos'),
          h('button', { type: 'button', class: 'btn btn-perigo btn-x', 'aria-label': `Tirar ${m.nome || 'este material'}`, onClick: () => { orc.materiais = orc.materiais.filter(x => x !== m); desenhar(); } }, '🗑️'))));
      };
      desenhar();
      const adicionar = (nome) => {
        orc.materiais.push({ nome, quantidade: '' });
        desenhar();
        const inputs = lista.querySelectorAll('input');
        inputs[inputs.length - (nome ? 1 : 2)]?.focus();
      };
      const rapidos = ['Cimento', 'Areia', 'Cal', 'Bloco', 'Tijolo', 'Argamassa', 'Brita', 'Ferro', 'Rejunte'];
      return {
        titulo: 'Material',
        corpo: [
          h('h2', {}, 'Material que o cliente compra'),
          h('p', { class: 'instrucao' }, 'O cliente compra direto na loja. Vai no orçamento como lista de compras, sem valor.'),
          botao('🧮', orc.materiais.some(m => m.calc) ? 'Refazer a conta pela área' : 'Calcular pela área da obra', async () => {
            orc.materiais = orc.materiais.filter(m => m.nome.trim());
            await salvarOrcamento(orc); ir('material/' + orc.id);
          }, orc.materiais.length ? '' : 'btn-principal'),
          lista,
          h('p', { class: 'pequeno' }, 'Ou toque para pôr na lista:'),
          h('div', { class: 'rapidos' }, ...rapidos.map(n => h('button', { type: 'button', class: 'btn-rapido', onClick: () => adicionar(n) }, '➕ ' + n))),
          botao('➕', 'Outro material', () => adicionar(''))
        ],
        proximo: { acao: () => seguir(() => { orc.materiais = orc.materiais.filter(m => m.nome.trim()); return null; }) }
      };
    },

    async finalizar() {
      const obs = h('textarea', { rows: 4, placeholder: 'Ex.: água e luz por conta do cliente.' });
      obs.value = orc.observacoes || '';
      obs.addEventListener('input', () => { orc.observacoes = obs.value; });
      return {
        titulo: 'Validade e observações',
        corpo: [
          h('h2', {}, 'Por quantos dias vale o orçamento?'),
          campoContador({ rotulo: 'Dias de validade', valor: orc.validadeDias, min: 1, max: 90, aoMudar: (v) => { orc.validadeDias = v; } }),
          h('label', { class: 'campo' }, 'Observações', h('span', { class: 'dica' }, 'Opcional. Aparece no fim do orçamento.'), obs)
        ],
        proximo: { acao: () => seguir() }
      };
    },

    async resumo() {
      const [cliente, parceiros] = await Promise.all([lerCliente(orc.clienteId), listarParceiros()]);
      const avisos = [];
      const mudar = (p) => async () => { await salvarOrcamento(orc); ir(`orc/${orc.id}/${p}/r`); };
      const bloco = (titulo, p, ...filhos) => h('div', { class: 'cartao' },
        h('div', { class: 'secao', style: 'margin:0 0 4px' }, h('h3', { style: 'margin:0' }, titulo), h('button', { type: 'button', onClick: mudar(p) }, '✏️ Mudar')),
        ...filhos);
      const divisao = [];
      const etapas = orc.etapas.map((e, n) => {
        const parc = parceiros.find(x => x.id === e.parceiroId);
        const c = conferencia(e, orc, config, parc);
        if (c.abaixo) avisos.push(`Etapa "${e.nome}": o valor está abaixo do mínimo (${brl(c.minimo)}).`);
        divisao.push({ nome: `${n + 1}. ${e.nome}`, voce: c.parteVoce, parc: c.parteParceiro ? parc : null, parte: c.parteParceiro, sobra: c.sobra });
        return itemLista({
          ico: c.abaixo ? '⚠️' : '🧱', titulo: `${n + 1}. ${e.nome}`,
          sub: `${e.itens.length} ${e.itens.length === 1 ? 'serviço' : 'serviços'}${e.diasEstimados ? ` · ${e.diasEstimados} dias` : ''} · ${textoEquipe(e, parceiros)}`,
          valor: brl(valorEtapa(e, orc.deslocamentoModo)),
          acao: async () => { await salvarOrcamento(orc); sessionStorage.setItem('etapaVolta', orc.id); ir(`etapa/${orc.id}/${e.id}/resumo`); }
        });
      });
      const modo = config.transporte?.modo || 'nenhum';
      return {
        titulo: 'Resumo do orçamento',
        corpo: [
          h('div', { class: 'cartao' },
            h('div', { class: 'linha-valor' }, h('strong', {}, `Nº ${orc.numero} · ${cliente?.nome || 'sem cliente'}`), h('strong', { class: 'destaque' }, brl(totalOrcamento(orc)))),
            h('p', { class: 'pequeno' }, 'Toque em "Mudar" em qualquer parte. Depois de mudar, o app volta para cá.')),
          ...avisos.map(a => h('div', { class: 'aviso ruim' }, h('p', {}, '⚠️ ' + a))),
          bloco('👤 Cliente', 'cliente',
            h('p', {}, h('strong', {}, cliente?.nome || '—')),
            cliente ? h('p', { class: 'pequeno' }, [cliente.telefone, cliente.endereco].filter(Boolean).join(' · ') || 'Sem telefone e endereço') : null),
          modo !== 'nenhum' ? bloco('🚗 Ida e volta', modo === 'onibus' ? 'deslocamento' : 'distancia',
            h('p', { class: 'pequeno' }, `${orc.km ? `${String(orc.km).replace('.', ',')} km até a obra · ` : ''}${orc.deslocamentoModo === 'embutido' ? 'custo embutido nas etapas' : orc.deslocamentoModo === 'linha' ? 'mostrado à parte no PDF' : 'não cobrado'}`)) : null,
          h('div', { class: 'secao' }, h('h2', {}, `🧱 Etapas (${orc.etapas.length})`), h('button', { type: 'button', onClick: mudar('etapas') }, '➕ Etapa / ordem')),
          listaUI(etapas, 'Nenhuma etapa. Toque em "Etapa / ordem".'),
          divisao.some(d => d.parc) ? h('div', { class: 'cartao' },
            h('h3', { style: 'margin:0 0 6px' }, '💸 Quem recebe do cliente (previsto)'),
            ...divisao.map(d => h('div', { class: 'linha-valor' }, h('span', {}, d.nome),
              h('strong', { class: 'quebra' }, `você ${brl(d.voce)}${d.parc ? ` · ${d.parc.nome} ${brl(d.parte)}` : ''}`))),
            h('div', { class: 'linha-valor' }, h('strong', {}, 'Fica para você no fim'), h('strong', { class: 'valor-pos' }, brl(divisao.reduce((t, d) => t + d.sobra, 0)))),
            h('p', { class: 'pequeno' }, 'A parte do parceiro o cliente paga direto a ele (o PDF já avisa o cliente). Os valores certos saem na cobrança de cada etapa, pelos dias marcados.')) : null,
          h('h2', { style: 'margin:14px 0 6px' }, '➕ Opcional'),
          bloco('💵 Entrada', 'entrada', h('p', {}, orc.entrada.valor ? brl(orc.entrada.valor) : 'Sem entrada')),
          bloco('🧺 Material (o cliente compra)', 'material',
            orc.materiais.length ? h('p', { class: 'pequeno' }, orc.materiais.map(m => m.nome).join(', ')) : h('p', { class: 'pequeno' }, 'Sem lista de material')),
          bloco('📅 Validade e observações', 'finalizar',
            h('p', { class: 'pequeno' }, `Vale ${orc.validadeDias} dias${orc.observacoes ? ' · ' + orc.observacoes : ''}`)),
          h('p', { class: 'pequeno' }, 'O PDF mostra as etapas e os valores. Se o parceiro trabalha junto, avisa que o pagamento é em Pix separados, sem mostrar quanto é de cada um.'),
          h('div', { class: 'atalhos' },
            botao('📤', 'Enviar PDF', async () => { await enviarPDF(orc); }, 'btn-principal'),
            botao('💾', 'Salvar PDF', async () => { await enviarPDF(orc, { salvarNoCelular: true }); }))
        ],
        proximo: { ico: '✔', texto: 'Pronto', acao: async () => { await salvarOrcamento(orc); ir('orc-ver/' + orc.id); } }
      };
    }
  };

  const t = await telas[passo]();
  const proximo = volta === 'r' && passo !== 'resumo' && t.proximo ? { ...t.proximo, ico: '✔', texto: 'Pronto, voltar ao resumo' } : t.proximo;
  montarTela({ titulo: t.titulo, ajuda: 'orc-' + passo, corpo: [etapaTxt, ...t.corpo], voltar, proximo });
}

/** Pergunta o nome da etapa (sugestões em botões) e abre a etapa nova. */
async function escolherNomeEtapa(orc) {
  const usados = new Set(orc.etapas.map(e => e.nome));
  const nome = await perguntarOpcoes('Qual etapa?', [
    ...ETAPAS_SUGERIDAS.filter(n => !usados.has(n)).map(n => ({ ico: '🧱', texto: n, valor: n })),
    { ico: '✏️', texto: 'Outro nome', valor: '__outro' }
  ]);
  if (!nome) return;
  const e = novaEtapa(nome === '__outro' ? '' : nome);
  orc.etapas.push(e);
  await salvarOrcamento(orc);
  ir(`etapa/${orc.id}/${e.id}/editar`);
}

