// relatorio.js — Relatório Mensal das Receitas Brutas (#/relatorio/<AAAA-MM>).
// O MEI tem que guardar um por mês (com as notas). O app soma os recebimentos do mês e gera o PDF no modelo oficial.
import { h, botao, montarTela, recado, ir } from '../ui.js';
import { lerPerfil, listarRecebimentos, listarFeitos, marcarFeito } from '../dados.js';
import { relatorioMensal, recebidoPorMes } from '../calculos.js';
import { brl, dataBR, hojeISO, nomeMes } from '../formato.js';
import { pdfRelatorioMensal } from '../documentos.js';
import { compartilharArquivo, baixarArquivo } from '../compartilhar.js';

const maiuscula = (s) => s.charAt(0).toUpperCase() + s.slice(1);

function vizinho(mes, delta) {
  const [a, m] = mes.split('-').map(Number);
  const d = new Date(Date.UTC(a, m - 1 + delta, 1));
  return d.toISOString().slice(0, 7);
}

export async function mostrar([mesParam]) {
  const hoje = hojeISO();
  const mes = /^\d{4}-\d{2}$/.test(mesParam || '') && mesParam <= hoje.slice(0, 7) ? mesParam : hoje.slice(0, 7);
  const [ano, m] = mes.split('-').map(Number);
  const [perfil, lista, feitos] = await Promise.all([lerPerfil(), listarRecebimentos(), listarFeitos()]);
  const guardado = feitos.has('relatorio-' + mes);
  const rel = relatorioMensal(lista, mes);
  const nomePeriodo = `${maiuscula(nomeMes(m))} de ${ano}`;
  const mesAtual = mes === hoje.slice(0, 7);

  const gerar = async (salvarNoCelular) => {
    const { blob, nome } = pdfRelatorioMensal({ perfil, rel });
    if (salvarNoCelular) { baixarArquivo(blob, nome); recado('📄 PDF salvo na pasta Downloads', 3000); return; }
    const r = await compartilharArquivo(blob, nome, `Relatório mensal de receitas — ${nomePeriodo}`);
    if (r === 'baixado') recado('📄 PDF salvo na pasta Downloads', 3000);
  };

  const linha = (rot, v, forte) => h('div', { class: 'linha-valor' }, forte ? h('strong', {}, rot) : h('span', {}, rot), h('strong', { class: forte ? 'destaque' : '' }, brl(v)));
  const porMes = recebidoPorMes(lista, ano);
  const ultimoMes = ano === Number(hoje.slice(0, 4)) ? Number(hoje.slice(5, 7)) : 12;

  montarTela({
    titulo: 'Relatório do mês',
    ajuda: 'relatorio',
    corpo: [
      h('div', { class: 'cal-mes' },
        botao('◀', 'Antes', () => ir('relatorio/' + vizinho(mes, -1)), 'btn-pequeno'),
        h('strong', {}, nomePeriodo),
        mesAtual ? h('span') : botao('▶', 'Depois', () => ir('relatorio/' + vizinho(mes, +1)), 'btn-pequeno')),
      h('div', { class: 'cartao' },
        linha('Sem nota fiscal', rel.semNota),
        linha('Com nota fiscal', rel.comNota),
        linha('Total do mês', rel.total, true)),
      mesAtual ? h('div', { class: 'aviso' }, h('p', { 'data-falar': '' }, 'O mês ainda não acabou. O relatório deste mês se faz no começo do mês que vem.')) : null,
      !perfil.cnpj ? h('div', { class: 'aviso ruim' }, h('p', {}, 'Falta o CNPJ em Meus dados. Ele vai no relatório.'), botao('👤', 'Colocar o CNPJ', () => ir('config/perfil'))) : null,
      botao('📤', 'Mandar o relatório (PDF)', () => gerar(false), 'btn-principal'),
      botao('💾', 'Salvar o relatório no celular', () => gerar(true)),
      mesAtual ? null : guardado
        ? h('div', { class: 'aviso bom' }, h('p', {}, '✔ Relatório deste mês marcado como guardado.'),
          botao('↩️', 'Errei: ainda não guardei', async () => { await marcarFeito('relatorio-' + mes, false); mostrar([mes]); }, 'btn-pequeno'))
        : botao('✅', 'Já guardei este relatório', async () => { await marcarFeito('relatorio-' + mes, true); recado('✔ Marcado como guardado', 3000); mostrar([mes]); }),
      h('p', { class: 'pequeno' }, 'O MEI precisa guardar este relatório todo mês, junto com as notas fiscais. Não precisa mandar para o governo: só guardar (por 5 anos). Imprima e assine, ou guarde o PDF.'),
      h('h3', {}, `O que entrou em ${nomeMes(m)}`),
      rel.itens.length ? null : h('p', { class: 'pequeno' }, 'Nenhum dinheiro recebido neste mês.'),
      ...rel.itens.map(r => h('div', { class: 'linha-valor' },
        h('span', {}, `${dataBR(r.data).slice(0, 5)} · ${r.descricao}`, h('br'), h('small', {}, r.notaEmitida ? `🧾 nota ${r.numeroNota || ''}` : '🧾 sem nota')),
        h('strong', {}, brl(r.valor)))),
      h('h3', {}, `Meses de ${ano}`),
      h('div', { class: 'meses' }, ...porMes.slice(0, ultimoMes).map((v, i) => {
        const chave = `${ano}-${String(i + 1).padStart(2, '0')}`;
        return h('button', { type: 'button', class: 'btn-mes' + (chave === mes ? ' atual' : ''), onClick: () => ir('relatorio/' + chave) },
          h('span', {}, maiuscula(nomeMes(i + 1)).slice(0, 3)), h('strong', {}, v ? brl(v).replace('R$ ', '') : '—'));
      }))
    ],
    voltar: { acao: () => ir('recebimentos') }
  });
}
