// orcamento.js — assistente "Novo orçamento", uma decisão por tela.
// Rotas: #/novo-orcamento (cria e redireciona) e #/orc/<id>/<passo>.
// Passos: cliente → distancia → deslocamento → etapas → entrada → material → finalizar → resumo.
// As etapas (itens, dias, parceiro) ficam em etapa.js (#/etapa/...).
import { h, botao, montarTela, campoTexto, campoDinheiro, campoContador, confirmar, recado, ir, perguntarOpcoes, trilha, itemLista, lista as listaUI } from '../ui.js';
import {
  lerPerfil, lerConfig, salvarConfig, lerOrcamento, salvarOrcamento, novoOrcamento, listarOrcamentos,
  listarClientes, lerCliente, salvarCliente, novoCliente, novaEtapa, listarParceiros, ETAPAS_SUGERIDAS, regras
} from '../dados.js';
import { custoDeslocamento, valorEtapa, totalOrcamento, custoPorDia, conferirEtapa } from '../calculos.js';
import { brl, mascaraTelefone, mascaraCPF } from '../formato.js';
import { botoesTransporte, camposTransporte } from './precos.js';
import { pdfOrcamento } from '../documentos.js';
import { compartilharArquivo, baixarArquivo } from '../compartilhar.js';

const ORDEM = ['cliente', 'distancia', 'deslocamento', 'etapas', 'entrada', 'material', 'finalizar', 'resumo'];
const NOME_PASSO = { cliente: 'Cliente', distancia: 'Distância', deslocamento: 'Ida e volta', etapas: 'Etapas', entrada: 'Entrada', material: 'Material', finalizar: 'Validade', resumo: 'Resumo' };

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

/** Confere a etapa contra a diária, o custo do dia e o parceiro. */
export function conferencia(etapa, orc, config, parceiro) {
  const custoDia = custoPorDia(config.custos, regras(), config.diasPorMes);
  const r = conferirEtapa({
    valor: valorEtapa(etapa, orc.deslocamentoModo),
    dias: etapa.diasEstimados,
    diaria: config.diaria,
    custoDia,
    diasParceiro: parceiro ? etapa.diasParceiroEstimados : 0,
    diariaParceiro: parceiro ? parceiro.diaria : 0,
    deslocamento: orc.deslocamentoModo === 'nao' ? 0 : etapa.deslocamento
  });
  return { ...r, diaMinimo: (config.diaria || 0) + custoDia };
}

/** Gera o PDF do orçamento e abre o "Compartilhar" (WhatsApp). Marca como enviado. */
export async function enviarPDF(orc, { salvarNoCelular = false } = {}) {
  const [perfil, cliente] = await Promise.all([lerPerfil(), lerCliente(orc.clienteId)]);
  if (!orc.enviadoEm) orc.enviadoEm = new Date().toISOString();
  const { blob, nome } = pdfOrcamento({ perfil, cliente, orc });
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
  return ORDEM.filter(p => !(modo === 'nenhum' && (p === 'distancia' || p === 'deslocamento')) && !(modo === 'onibus' && p === 'distancia'));
}

export async function mostrar([id, passo = 'cliente', volta]) {
  const orc = await carregarOrc(id);
  if (!orc) return;
  if (!podeEditar(orc)) { recado('Esse orçamento já tem etapa cobrada e não pode mais ser mudado.', 3500); ir('orc-ver/' + orc.id); return; }
  const config = await lerConfig();
  if (!ORDEM.includes(passo)) passo = 'cliente';
  if (passo === 'etapas') sessionStorage.removeItem('etapaVolta');
  const lista = passosValidos(config);
  if (!lista.includes(passo)) passo = lista[lista.indexOf('etapas')];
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
            campoTexto({
              rotulo: 'CPF', dica: 'Opcional. Só precisa para a nota fiscal.', teclado: 'numeric', valor: mascaraCPF(atual.cpf),
              aoMudar: (v, input) => { input.value = mascaraCPF(v); atual.cpf = input.value; salvarC(); }
            })));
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

    async distancia() {
      const area = h('div');
      const desenhar = () => {
        if (!config.transporte.modo) {
          area.replaceChildren(...[
            h('div', { class: 'aviso' }, h('p', {}, 'Antes: como você vai para as obras?')),
            botoesTransporte(config, async () => { await salvarConfig(config); desenhar(); })].filter(Boolean));
          return;
        }
        if (config.transporte.modo === 'nenhum' || config.transporte.modo === 'onibus') { orc.km = orc.km ?? 0; seguir(); return; }
        const opcoes = [['🏠', 'Perto', 10], ['🚗', 'Médio', 30], ['🛣️', 'Longe', 60]];
        const marcado = (km) => orc.km === km;
        area.replaceChildren(...[
          h('div', { class: 'escolhas' },
            ...opcoes.map(([ico, nome, km]) => botao(marcado(km) ? '✅' : ico, `${nome} (uns ${km} km)`, () => { orc.km = km; desenhar(); }, marcado(km) ? 'btn-principal' : ''))),
          campoContador({
            rotulo: 'Ou coloque os km certinho', dica: 'Só a ida, da sua casa até a obra.',
            valor: orc.km || 0, min: 0, max: 400, aoMudar: (v) => { orc.km = v; }
          }),
          h('p', { class: 'pequeno' }, 'Dica: no Google Maps, veja a distância da sua casa até o endereço da obra.')].filter(Boolean));
      };
      desenhar();
      return {
        titulo: 'Distância da obra',
        corpo: [h('h2', {}, 'A obra fica a quantos km da sua casa?'), h('p', { class: 'instrucao' }, 'O app usa isso para calcular o gasto de ida e volta.'), area, erroEl],
        proximo: {
          acao: () => seguir(() => {
            if (!config.transporte.modo) return 'Escolha como você vai para a obra.';
            if (orc.km === null || orc.km === undefined) return 'Escolha Perto, Médio ou Longe, ou coloque os km.';
            atualizarDeslocamentos(orc, config);
            return null;
          })
        }
      };
    },

    async deslocamento() {
      const opcoes = [
        ['embutido', '➕', 'Somar no preço, sem mostrar'],
        ['linha', '📄', 'Mostrar separado ("Deslocamento")'],
        ['nao', '🚫', 'Não cobrar deslocamento']
      ];
      const exemplo = custoDeslocamento(config.transporte, orc.km || 0, 5);
      return {
        titulo: 'Gasto de transporte',
        corpo: [
          h('h2', {}, 'Como cobrar o transporte?'),
          exemplo
            ? h('p', { class: 'instrucao' }, `Para essa obra, cada 5 dias de serviço dão uns ${brl(exemplo)} de ida e volta.`)
            : h('div', { class: 'aviso' }, h('p', {}, config.transporte.modo === 'onibus'
              ? 'Falta o preço da passagem (ida e volta) em Meus dados e preços → Transporte.'
              : 'Falta o preço da gasolina ou os km por litro em Meus dados e preços → Transporte.')),
          h('div', { class: 'escolhas' }, ...opcoes.map(([v, ico, txt]) => botao(orc.deslocamentoModo === v ? '✅' : ico, txt, async () => {
            orc.deslocamentoModo = v;
            atualizarDeslocamentos(orc, config);
            await salvarOrcamento(orc);
            ir(`orc/${orc.id}/${volta === 'r' ? 'resumo' : proximoPasso}`);
          }, orc.deslocamentoModo === v ? 'btn-principal' : '')))
        ],
        proximo: { acao: () => seguir() }
      };
    },

    async etapas() {
      const parceiros = await listarParceiros();
      const nomeParceiro = (id) => parceiros.find(p => p.id === id)?.nome || 'parceiro';
      const cards = orc.etapas.map((e, n) => h('div', { class: 'cartao' },
        h('div', { class: 'linha-valor' }, h('strong', {}, `${n + 1}. ${e.nome}`), h('strong', {}, brl(valorEtapa(e, orc.deslocamentoModo)))),
        h('p', { class: 'pequeno' }, `${e.itens.length} ${e.itens.length === 1 ? 'serviço' : 'serviços'} · ${e.diasEstimados || '?'} dias`,
          e.parceiroId ? ` · 🤝 com ${nomeParceiro(e.parceiroId)}` : ''),
        botao('✏️', 'Mudar esta etapa', () => ir(`etapa/${orc.id}/${e.id}/itens`)),
        botao('🗑️', 'Tirar esta etapa', async () => {
          if (await confirmar(`Tirar a etapa "${e.nome}" do orçamento?`, { sim: 'Sim, tirar', icoSim: '🗑️', perigo: true })) {
            orc.etapas = orc.etapas.filter(x => x !== e);
            await salvarOrcamento(orc);
            mostrar([orc.id, 'etapas']);
          }
        }, 'btn-perigo')));
      return {
        titulo: 'Etapas da obra',
        corpo: [
          h('h2', {}, 'Quais são as etapas da obra?'),
          h('p', { class: 'instrucao' }, 'O cliente paga ao fim de cada etapa. Uma obra pequena pode ter uma etapa só.'),
          ...cards,
          orc.etapas.length ? h('div', { class: 'aviso bom' }, h('div', { class: 'linha-valor' }, h('span', {}, 'Total da mão de obra'), h('strong', { class: 'destaque' }, brl(totalOrcamento(orc))))) : null,
          botao('➕', orc.etapas.length ? 'Adicionar outra etapa' : 'Adicionar etapa', () => escolherNomeEtapa(orc), 'btn-principal'),
          erroEl
        ],
        proximo: {
          acao: () => seguir(() => !orc.etapas.length ? 'Adicione pelo menos uma etapa.'
            : orc.etapas.some(e => !valorEtapa(e, orc.deslocamentoModo)) ? 'Tem etapa sem valor. Toque em "Mudar esta etapa" e coloque os serviços.' : null)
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
      const lista = h('div');
      const desenhar = () => {
        lista.replaceChildren(...[...orc.materiais.map((m) => h('div', { class: 'servico' },
          h('div', { class: 'linha' },
            campoTexto({ rotulo: 'Material', valor: m.nome, aoMudar: (v) => { m.nome = v; } }),
            campoTexto({ rotulo: 'Quanto', valor: m.quantidade, placeholder: 'ex.: 20 sacos', aoMudar: (v) => { m.quantidade = v; } })),
          botao('🗑️', 'Tirar', () => { orc.materiais = orc.materiais.filter(x => x !== m); desenhar(); }, 'btn-perigo')))].filter(Boolean));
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
          h('p', { class: 'instrucao' }, 'O cliente compra direto na loja. Vai no orçamento como lista de compras, sem valor. Se não tiver, só toque em Próximo.'),
          lista,
          h('p', { class: 'pequeno' }, 'Toque para pôr na lista:'),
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
      const etapas = orc.etapas.map((e, n) => {
        const parc = parceiros.find(x => x.id === e.parceiroId);
        const c = conferencia(e, orc, config, parc);
        if (c.abaixo) avisos.push(`Etapa "${e.nome}": o valor está abaixo do mínimo (${brl(c.minimo)}).`);
        return itemLista({
          ico: c.abaixo ? '⚠️' : '🧱', titulo: `${n + 1}. ${e.nome}`,
          sub: `${e.itens.length} ${e.itens.length === 1 ? 'serviço' : 'serviços'}${e.diasEstimados ? ` · ${e.diasEstimados} dias` : ''}${parc ? ` · 🤝 ${parc.nome}` : ''}`,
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
          bloco('💵 Entrada', 'entrada', h('p', {}, orc.entrada.valor ? brl(orc.entrada.valor) : 'Sem entrada')),
          bloco('🧺 Material (o cliente compra)', 'material',
            orc.materiais.length ? h('p', { class: 'pequeno' }, orc.materiais.map(m => m.nome).join(', ')) : h('p', { class: 'pequeno' }, 'Sem lista de material')),
          bloco('📅 Validade e observações', 'finalizar',
            h('p', { class: 'pequeno' }, `Vale ${orc.validadeDias} dias${orc.observacoes ? ' · ' + orc.observacoes : ''}`)),
          h('p', { class: 'pequeno' }, 'O PDF mostra só as etapas e os valores. A divisão com o parceiro não aparece.'),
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
  ir(`etapa/${orc.id}/${e.id}/${nome === '__outro' ? 'nome' : 'itens'}`);
}

