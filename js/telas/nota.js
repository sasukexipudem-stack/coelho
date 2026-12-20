// nota.js — guia da nota fiscal (o app NÃO emite: ensina a emitir no Emissor Nacional, com tudo pronto para copiar).
// Rotas: #/notas (notas para emitir) e #/nota/<recebimentoId> (passo a passo de uma nota).
import { h, botao, botaoLink, montarTela, campoTexto, campoCopiar, confirmar, recado, ir } from '../ui.js';
import { lerPerfil, lerRecebimento, salvarRecebimento, lerOrcamento, lerCliente, listarRecebimentos, regras } from '../dados.js';
import { notasPendentes, descricaoNota, valorParaSite } from '../obrigacoes.js';
import { brl, dataBR } from '../formato.js';

function passo(n, titulo, ...filhos) {
  return h('section', { class: 'cartao passo' },
    h('h3', {}, h('span', { class: 'numero', 'aria-hidden': 'true' }, String(n)), titulo), ...filhos);
}

// ---------- lista ----------

export async function mostrarLista() {
  const lista = notasPendentes(await listarRecebimentos(), regras);
  const ano = new Date().getFullYear();
  const r = regras(ano);
  montarTela({
    titulo: 'Notas para emitir',
    ajuda: 'notas',
    corpo: [
      h('h2', {}, lista.length ? `${lista.length} ${lista.length === 1 ? 'nota para emitir' : 'notas para emitir'}` : '✔ Nenhuma nota para emitir'),
      h('p', { class: 'instrucao' }, lista.length
        ? 'Cada dinheiro que você recebeu pede uma nota fiscal. Toque em um para ver o passo a passo.'
        : 'Todo dinheiro recebido já tem nota. Muito bem!'),
      !r.notaObrigatoriaPF
        ? h('div', { class: 'aviso' }, h('p', { 'data-falar': '' }, `Em ${ano}, a nota para pessoa física (cliente com CPF) ainda não é obrigatória. Para empresa (CNPJ) é. A partir de 2027 vai ser obrigatória sempre.`))
        : null,
      ...lista.map(x => h('div', { class: 'cartao' },
        h('div', { class: 'linha-valor' }, h('span', {}, x.descricao), h('strong', {}, brl(x.valor))),
        h('p', { class: 'pequeno' }, `Recebido em ${dataBR(x.data)}${x.tomador?.nome ? ' · ' + x.tomador.nome : ''}`),
        botao('🧾', 'Emitir a nota deste', () => ir('nota/' + x.id), 'btn-principal')))
    ],
    voltar: { acao: () => history.length > 1 ? history.back() : ir('obrigacoes') }
  });
}

// ---------- passo a passo de uma nota ----------

export async function mostrar([id]) {
  const r = await lerRecebimento(id);
  if (!r) { recado('Esse recebimento não existe mais.', 3000); ir('notas'); return; }
  const perfil = await lerPerfil();
  const orc = r.orcamentoId ? await lerOrcamento(r.orcamentoId) : null;
  const cliente = orc ? await lerCliente(orc.clienteId) : null;
  const regrasAno = regras(Number((r.data || new Date().toISOString()).slice(0, 4)));
  const nf = regrasAno.nfse || {};
  const tomadorNome = r.tomador?.nome || cliente?.nome || '';
  const tomadorCPF = r.tomador?.cpf || cliente?.cpf || '';
  const endereco = cliente?.endereco || '';
  const descricao = descricaoNota(r, { endereco });

  if (r.notaEmitida) {
    montarTela({
      titulo: 'Nota fiscal',
      ajuda: 'nota',
      corpo: [
        h('div', { class: 'aviso bom' }, h('p', { 'data-falar': '' }, `✔ A nota deste dinheiro já foi emitida${r.numeroNota ? ` (número ${r.numeroNota})` : ''}.`)),
        h('p', {}, `${r.descricao} — ${brl(r.valor)}`),
        botao('↩️', 'Errei: ainda não emiti', async () => {
          r.notaEmitida = false; r.numeroNota = '';
          await salvarRecebimento(r); mostrar([id]);
        })
      ],
      voltar: { acao: () => ir('notas') }
    });
    return;
  }

  let numero = '';
  const campoNumero = campoTexto({ rotulo: 'Número da nota', dica: 'Aparece no alto da nota, depois que o site emite.', teclado: 'numeric', aoMudar: (v) => { numero = v.trim(); } });
  const concluir = async () => {
    if (!numero) {
      if (!await confirmar('Não colocou o número da nota. Marcar como emitida mesmo assim?', { sim: 'Sim, marcar' })) return;
    }
    Object.assign(r, { notaEmitida: true, numeroNota: numero, notaDispensada: false });
    await salvarRecebimento(r);
    recado('✔ Nota marcada como emitida', 3000);
    ir('notas');
  };

  montarTela({
    titulo: 'Emitir a nota',
    ajuda: 'nota',
    corpo: [
      h('div', { class: 'cartao' },
        h('div', { class: 'linha-valor' }, h('span', {}, r.descricao), h('strong', { class: 'destaque' }, brl(r.valor))),
        h('p', { class: 'pequeno' }, `Recebido em ${dataBR(r.data)}`)),
      h('p', { class: 'instrucao' }, 'O app não emite a nota: ele deixa tudo pronto para você copiar e colar no site do governo. Siga os passos. Pode ir e voltar entre o site e o app quantas vezes quiser.'),

      passo(1, 'Abra o site da nota',
        h('p', {}, 'Toque no botão abaixo. Entre com a sua conta gov.br (a mesma do INSS e do app gov.br).'),
        botaoLink('🌐', 'Abrir o Emissor Nacional', regrasAno.links.emissorNFSe),
        h('p', { class: 'pequeno' }, 'Na primeira vez, o site pede um cadastro rápido do emissor. É só seguir.')),

      passo(2, 'Comece a nota',
        h('p', {}, 'Toque em "Emitir NFS-e" (ou "Nova NFS-e").'),
        campoCopiar('Data de competência (dia do serviço)', dataBR(r.data))),

      passo(3, 'Cliente (tomador)',
        h('p', {}, 'Escolha "Brasil" e coloque o CPF do cliente. O site completa o nome sozinho; se não completar, cole o nome.'),
        tomadorCPF ? campoCopiar('CPF do cliente', tomadorCPF.replace(/\D/g, ''), { mostrar: tomadorCPF }) : h('div', { class: 'aviso' }, h('p', {}, 'Não tem o CPF do cliente no app. Peça para ele, ou veja se o site deixa "tomador não informado".')),
        campoCopiar('Nome do cliente', tomadorNome)),

      passo(4, 'Serviço',
        campoCopiar('Município onde fez o serviço', perfil.cidade?.split(' - ')[0] || ''),
        campoCopiar('Código de tributação nacional', nf.codigoServico, { mostrar: `${nf.codigoServico} — ${nf.descricaoCodigo}` }),
        campoCopiar('Descrição do serviço', descricao)),

      passo(5, 'Valor',
        campoCopiar('Valor do serviço', valorParaSite(r.valor), { mostrar: brl(r.valor) }),
        h('p', {}, 'Imposto: não precisa mexer. O site já sabe que você é MEI (o imposto vai no DAS).'),
        h('p', {}, 'Confira tudo e toque em "Emitir NFS-e". Baixe o PDF da nota e mande para o cliente pelo WhatsApp.')),

      passo(6, 'Pronto? Marque aqui',
        campoNumero,
        botao('✅', 'Já emiti a nota', concluir, 'btn-principal')),

      !regrasAno.notaObrigatoriaPF
        ? h('div', { class: 'cartao' },
          h('p', { class: 'pequeno' }, `Em ${regrasAno.ano}, se o cliente é pessoa física (CPF), a nota ainda não é obrigatória.`),
          botao('🙅', 'Não vou emitir (cliente pessoa física)', async () => {
            if (!await confirmar('Marcar que não vai emitir a nota deste dinheiro? Ele sai da lista de notas para emitir e entra no relatório como "sem nota".', { sim: 'Sim, marcar' })) return;
            r.notaDispensada = true;
            await salvarRecebimento(r);
            recado('Marcado: sem nota', 3000);
            ir('notas');
          }))
        : null,
      h('p', { class: 'pequeno' }, 'As telas do site do governo podem mudar um pouco com o tempo. Os dados para copiar continuam os mesmos.')
    ],
    voltar: { acao: () => ir('notas') }
  });
}
