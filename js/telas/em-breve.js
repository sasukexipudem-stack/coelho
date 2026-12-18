// em-breve.js — tela provisória para as partes que chegam nas próximas fases.
import { h, montarTela, ir } from '../ui.js';

const NOMES = {
  orcamento: ['📝', 'Novo orçamento'],
  orcamentos: ['📂', 'Meus orçamentos'],
  recebimentos: ['💰', 'Dinheiro recebido'],
  obrigacoes: ['📅', 'Obrigações do mês']
};

export async function mostrar([qual]) {
  const [ico, nome] = NOMES[qual] || ['🚧', 'Em breve'];
  montarTela({
    titulo: nome,
    ajuda: 'em-breve',
    corpo: [
      h('p', { style: 'font-size:4rem;text-align:center;margin:0.3em 0' }, ico),
      h('h2', { style: 'text-align:center' }, 'Chega na próxima atualização'),
      h('p', { class: 'instrucao', style: 'text-align:center' }, 'Esta parte do app ainda está sendo feita. Quando ficar pronta, aparece um aviso azul no alto da tela para atualizar.')
    ],
    voltar: { acao: () => ir('inicio') }
  });
}
