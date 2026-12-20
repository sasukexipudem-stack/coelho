// parceiro.js — cadastro de quem trabalha junto (nome, CNPJ MEI, Pix, diária). Rota: #/parceiro
// O mesmo app serve dos dois lados: no celular do pai o parceiro é o tio; no do tio, o pai.
import { h, botao, montarTela, campoTexto, campoDinheiro, confirmar, ir } from '../ui.js';
import { listarParceiros, salvarParceiro, apagarParceiro, novoParceiro, listarOrcamentos } from '../dados.js';
import { mascaraCNPJ, validaCNPJ } from '../formato.js';
import { salvadorAutomatico } from './precos.js';

/** Campos de um parceiro. aoMudar() a cada mudança. */
export function formParceiro(p, aoMudar) {
  const avisoCNPJ = h('p', { class: 'erro' });
  return h('div', {},
    campoTexto({ rotulo: 'Nome do parceiro', valor: p.nome, aoMudar: (v) => { p.nome = v; aoMudar(); } }),
    campoTexto({
      rotulo: 'CNPJ do MEI dele', valor: mascaraCNPJ(p.cnpj), teclado: 'text', maiusculas: true, placeholder: '00.000.000/0000-00',
      aoMudar: (v, input) => {
        input.value = mascaraCNPJ(v); p.cnpj = input.value; aoMudar();
        avisoCNPJ.textContent = input.value.length === 18 && !validaCNPJ(input.value) ? 'Esse CNPJ parece ter um número errado. Confira.' : '';
      }
    }),
    avisoCNPJ,
    campoTexto({ rotulo: 'Chave Pix dele', dica: 'O cliente paga a parte dele direto nessa chave.', valor: p.pix, aoMudar: (v) => { p.pix = v.trim(); aoMudar(); } }),
    campoDinheiro({ rotulo: 'Diária dele', dica: 'Quanto ele ganha por dia de trabalho.', valor: p.diaria, aoMudar: (v) => { p.diaria = v; aoMudar(); } }));
}

export async function mostrar() {
  const parceiros = await listarParceiros();
  const lista = h('div');

  const desenhar = () => {
    lista.replaceChildren(...[...parceiros.map((p) => {
      const salvar = salvadorAutomatico(() => salvarParceiro(p));
      return h('div', { class: 'cartao' },
        formParceiro(p, salvar),
        botao('🗑️', 'Tirar este parceiro', async () => {
          const orcs = await listarOrcamentos();
          const emUso = orcs.some(o => o.etapas.some(e => e.parceiroId === p.id && e.situacao === 'aberta'));
          const msg = emUso
            ? `${p.nome || 'Esse parceiro'} está em etapas que ainda não foram cobradas. Se tirar, essas etapas ficam sem parceiro. Tirar mesmo assim?`
            : `Tirar ${p.nome || 'este parceiro'} da lista?`;
          if (await confirmar(msg, { sim: 'Sim, tirar', icoSim: '🗑️', perigo: true })) {
            await apagarParceiro(p.id);
            parceiros.splice(parceiros.indexOf(p), 1);
            desenhar();
          }
        }, 'btn-perigo'));
    })].filter(Boolean));
    if (!parceiros.length) lista.append(h('p', { class: 'instrucao' }, 'Nenhum parceiro cadastrado ainda.'));
  };
  desenhar();

  montarTela({
    titulo: 'Meu parceiro',
    ajuda: 'parceiro',
    corpo: [
      h('p', { class: 'instrucao' }, 'Quem trabalha junto com você nas obras e ganha por diária. O cliente paga a parte dele direto no Pix dele.'),
      lista,
      botao('➕', parceiros.length ? 'Cadastrar outro parceiro' : 'Cadastrar parceiro', async () => {
        const p = novoParceiro();
        await salvarParceiro(p);
        parceiros.push(p);
        desenhar();
        lista.lastChild.querySelector('input')?.focus();
      })
    ],
    voltar: { acao: () => ir('config') },
    proximo: { ico: '🏠', texto: 'Início', acao: () => ir('inicio') }
  });
}
