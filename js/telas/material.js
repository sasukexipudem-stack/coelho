// material.js (tela) — calculadora de material.
// Rotas: #/material/<orcId> (puxa as áreas do orçamento e enche a lista de compras dele) e #/material (avulsa, pelo "+").
// As contas ficam em js/material.js.
import { h, botao, montarTela, campoDecimal, escolha, recado, ir, mostrarJanela, copiarTexto, perguntarOpcoes } from '../ui.js';
import { salvarOrcamento, lerCliente } from '../dados.js';
import { SERVICOS_MATERIAL, BLOCOS, PECAS, COLANTES, novoServicoMaterial, listaDeCompras, servicosDoOrcamento, juntarNaLista, repetidosNaLista } from '../material.js';
import { textoMateriais, textoMaterial } from '../documentos.js';
import { abrirWhatsApp } from '../compartilhar.js';
import { carregarOrc, podeEditar } from './orcamento.js';
import { calculadoraArea } from './etapa.js';

const GUARDADO = 'materialAvulso';
const cm = (n) => `${String(n).replace('.', ',')} cm`;

function explicar() {
  mostrarJanela('Como o app faz a conta', [
    h('p', {}, 'Para cada m² o app segue o consumo da tabela SINAPI, da Caixa, medido em obras de verdade. Argamassa colante e rejunte seguem tabelas de fabricante.'),
    h('p', {}, h('strong', {}, 'A perda já está na conta. '), 'Quebra de bloco, massa que cai e recorte de piso (10%, ou 15% na diagonal) já entram. Não precisa somar mais nada.'),
    h('p', {}, h('strong', {}, 'O traço usado. '), 'Assentar e rebocar: 1 de cimento, 2 de cal e 8 de areia. Contrapiso: 1 de cimento e 4 de areia. Chapisco: 1 e 3.'),
    h('p', {}, h('strong', {}, 'É uma estimativa. '), 'Parede torta ou chão desnivelado gastam mais. Se a grossura mudar no meio da obra, refaça a conta. Viga, pilar e laje não entram aqui: quem define é o engenheiro.')
  ]);
}

/** Cartão de um serviço: área e as escolhas dele. mudou() = refaz a lista; desenhar() = redesenha os cartões. */
function cartaoServico(s, { mudou, redesenhar, tirar }) {
  const tipo = SERVICOS_MATERIAL[s.tipo];
  const area = campoDecimal({ rotulo: 'Área', valor: s.area || null, sufixo: 'm²', aoMudar: (v) => { s.area = v || 0; mudou(); } });
  const lugarCalc = h('div');
  const abrirCalc = botao('📐', 'Não sei a área: calcular', () => {
    abrirCalc.hidden = true;
    lugarCalc.replaceChildren(calculadoraArea(s, (a) => {
      s.area = a; area.input.value = String(a).replace('.', ',');
      lugarCalc.replaceChildren(); abrirCalc.hidden = false; mudou();
    }));
  }, 'btn-pequeno');
  const escolher = (rotulo, opcoes, campo, redesenha) => [h('p', { class: 'rotulo' }, rotulo),
    escolha(opcoes, s[campo], (v) => { s[campo] = v; if (redesenha) redesenhar(); mudou(); })];
  const filhos = [
    h('div', { class: 'mat-topo' }, h('h3', {}, `${tipo.ico} ${tipo.nome}`), botao('🗑️', 'Tirar', tirar, 'btn-perigo btn-pequeno')),
    area, abrirCalc, lugarCalc
  ];
  if (s.tipo === 'alvenaria') filhos.push(...escolher('Qual bloco?', Object.entries(BLOCOS).map(([valor, b]) => ({ valor, texto: b.curto })), 'bloco'));
  if (tipo.espessuras) filhos.push(...escolher('Grossura', tipo.espessuras.map(e => ({ valor: e, texto: cm(e) })), 'espessura'));
  if (tipo.peca) {
    filhos.push(...escolher('Tamanho da peça (cm)', Object.entries(PECAS).map(([valor, p]) => ({ valor, texto: p.nome })), 'peca', true));
    if (s.peca === 'outra') {
      filhos.push(h('div', { class: 'linha medida' },
        campoDecimal({ rotulo: 'Largura', valor: s.pecaA, sufixo: 'cm', aoMudar: (v) => { s.pecaA = v; mudou(); } }),
        h('span', { class: 'vezes', 'aria-hidden': 'true' }, '×'),
        campoDecimal({ rotulo: 'Comprimento', valor: s.pecaB, sufixo: 'cm', aoMudar: (v) => { s.pecaB = v; mudou(); } })));
    }
    filhos.push(...escolher('Que tipo de piso?'.replace('piso', s.tipo === 'azulejo' ? 'azulejo' : 'piso'), Object.entries(COLANTES).map(([valor, c]) => ({ valor, texto: c.nome })), 'colante'));
    filhos.push(h('details', {}, h('summary', {}, 'Junta e jeito de assentar'),
      ...escolher('Junta entre as peças', [2, 3, 5, 8].map(j => ({ valor: j, texto: `${j} mm` })), 'junta'),
      ...escolher('Como vai assentar?', [{ valor: false, texto: 'Reto' }, { valor: true, texto: 'Na diagonal (gasta mais)' }], 'diagonal')));
  }
  const el = h('div', { class: 'cartao' }, ...filhos);
  el.campoArea = area.input;
  return el;
}

export async function mostrar([orcId]) {
  const orc = orcId ? await carregarOrc(orcId) : null;
  if (orcId && !orc) return;
  const naLista = !!orc && podeEditar(orc);          // orçamento já em cobrança: calcula, mas não mexe na lista dele
  const cliente = orc ? await lerCliente(orc.clienteId) : null;
  const doOrc = orc ? servicosDoOrcamento(orc) : [];
  let servicos = orc ? (orc.calculoMaterial?.length ? structuredClone(orc.calculoMaterial) : doOrc) : JSON.parse(sessionStorage.getItem(GUARDADO) || '[]');

  const caixa = h('div');
  const resultado = h('div', { class: 'cartao mat-lista', 'aria-live': 'polite' });
  const adicionar = h('div', { class: 'rapidos' });
  const compras = () => listaDeCompras(servicos);

  const mudou = () => {
    if (!orc) sessionStorage.setItem(GUARDADO, JSON.stringify(servicos));
    const l = compras();
    resultado.replaceChildren(h('h3', {}, '🧺 O que comprar'),
      ...(l.length ? l.map(m => h('div', { class: 'linha-valor' }, h('span', {}, m.nome), h('strong', { class: 'quebra' }, m.quantidade)))
        : [h('p', { class: 'pequeno' }, servicos.length ? 'Coloque a área de cada serviço.' : 'Escolha um serviço acima.')]));
  };
  const desenhar = (focar) => {
    const cartoes = servicos.map(s => cartaoServico(s, { mudou, redesenhar: () => desenhar(), tirar: () => { servicos = servicos.filter(x => x !== s); desenhar(); } }));
    caixa.replaceChildren(...cartoes);
    adicionar.replaceChildren(...Object.entries(SERVICOS_MATERIAL).map(([tipo, x]) =>
      h('button', { type: 'button', class: 'btn-rapido', onClick: () => { servicos.push(novoServicoMaterial(tipo)); desenhar(true); } }, '➕ ' + x.nome)));
    if (focar) cartoes.at(-1)?.campoArea.focus();
    mudou();
  };
  desenhar();

  const guardarConta = async () => { if (naLista) { orc.calculoMaterial = servicos; await salvarOrcamento(orc); } };
  const texto = () => textoMateriais({ cliente, itens: compras() });
  const vazio = () => { if (compras().length) return false; recado('Coloque a área de pelo menos um serviço.', 3000); return true; };

  montarTela({
    titulo: 'Calcular material',
    ajuda: 'material',
    corpo: [
      h('p', { class: 'instrucao' }, orc ? `Áreas puxadas do orçamento${cliente ? ' de ' + cliente.nome : ''}. Confira e ajuste.` : 'Escolha o serviço e coloque a área. O app diz quanto comprar.'),
      caixa,
      h('p', { class: 'rotulo' }, servicos.length ? 'Somar outro serviço:' : 'Qual serviço?'),
      adicionar,
      resultado,
      h('div', { class: 'linha-acoes' },
        naLista ? botao('💬', 'Mandar a lista', () => { if (!vazio()) abrirWhatsApp(cliente?.telefone, texto()); }, 'btn-pequeno') : null,
        botao('📋', 'Copiar a lista', async () => { if (!vazio()) recado(await copiarTexto(texto()) ? '✔ Lista copiada' : 'Não consegui copiar.', 2500); }, 'btn-pequeno'),
        botao('❓', 'Como é a conta', explicar, 'btn-pequeno')),
      h('p', { class: 'pequeno' }, 'Quantidades aproximadas, já com a perda normal.')
    ],
    voltar: { acao: async () => { await guardarConta(); if (naLista) ir(`orc/${orc.id}/material`); else if (orc) ir('orc-ver/' + orc.id); else history.back(); } },
    proximo: naLista
      ? { ico: '✔', texto: 'Pôr na lista do orçamento', acao: async () => {
        if (vazio()) return;
        const repetidos = repetidosNaLista(orc.materiais, compras()).filter(m => (m.quantidade || '').trim());
        let trocar = false;
        if (repetidos.length) {
          trocar = await perguntarOpcoes(`A sua lista já tinha: ${repetidos.map(textoMaterial).join(', ')}. O que fazer?`, [
            { ico: '🔁', texto: 'Trocar pela conta nova', valor: true, classe: 'btn-principal' }, { ico: '➕', texto: 'Deixar os dois', valor: false }]);
          if (trocar === null) return;
        }
        orc.materiais = juntarNaLista(orc.materiais, compras(), trocar);
        await guardarConta();
        recado('✔ Lista de material atualizada', 2500);
        ir(`orc/${orc.id}/material`);
      } }
      : { ico: '💬', texto: 'Mandar pelo WhatsApp', acao: () => { if (!vazio()) abrirWhatsApp(cliente?.telefone, texto()); } }
  });
}
