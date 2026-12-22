// backup.js (tela) — cópia de segurança (#/backup): fazer o backup pelo WhatsApp/Drive e trazer de volta.
// As regras do arquivo ficam em js/backup.js; a troca do banco numa transação só em db.js (substituirTudo).
import { h, botao, montarTela, perguntarOpcoes, recado, ir } from '../ui.js';
import { lerMeta, salvarMeta } from '../dados.js';
import { lerTudo, substituirTudo, STORES } from '../db.js';
import { montarBackup, lerBackup, resumoBackup, nomeBackup, diasSemBackup, META_DO_CELULAR } from '../backup.js';
import { temExemplo } from '../exemplo.js';
import { compartilharArquivo, baixarArquivo, lerArquivoTexto } from '../compartilhar.js';
import { cartaoCopiaFotos } from './copia-fotos.js';
import { dataBR, hojeISO } from '../formato.js';

const ERROS = {
  'nao-e-backup': 'Esse arquivo não é um backup do app. Escolha o arquivo que começa com "Backup_Coelho".',
  recibo: 'Esse arquivo é um recibo do parceiro. Para ele, use Dinheiro recebido → Receber recibo do parceiro.',
  'versao-nova': 'Esse backup foi feito numa versão mais nova do app. Feche e abra o app para ele atualizar e tente de novo.',
  estragado: 'Esse arquivo está estragado ou incompleto. Tente outro backup.'
};

/** Monta o arquivo do backup com o que está no banco agora. */
export async function arquivoBackup() {
  const agora = new Date().toISOString();
  const backup = montarBackup(await lerTudo(), { agora, dia: hojeISO() });
  return { blob: new Blob([JSON.stringify(backup)], { type: 'text/plain' }), nome: nomeBackup(hojeISO()) };
}

async function fazerBackup(soSalvar, aoTerminar) {
  const { blob, nome } = await arquivoBackup();
  const r = soSalvar
    ? (baixarArquivo(blob, nome), 'baixado')
    : await compartilharArquivo(blob, nome, 'Backup do app de orçamentos. Guarde esta mensagem: ela tem todos os seus dados.');
  if (r === 'cancelado') { recado('O backup não foi feito. Tente de novo e escolha o WhatsApp ou o Drive.', 4000); return; }
  await salvarMeta('backup', { ultimo: hojeISO(), como: r });
  recado(r === 'baixado' ? '✔ Backup salvo na pasta Downloads do celular' : '✔ Backup feito', 3500);
  aoTerminar();
}

async function restaurar(arquivo) {
  let texto;
  try { texto = await lerArquivoTexto(arquivo); } catch { recado('Não consegui abrir esse arquivo. Tente de novo.', 4000); return; }
  const lido = lerBackup(texto, STORES);
  if (!lido.ok) { recado(ERROS[lido.motivo], 6000); return; }
  const { backup } = lido;
  const novo = resumoBackup(backup.stores);
  const atual = resumoBackup(await lerTudo());
  const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
  const quando = dataBR(backup.dia);
  const escolha = await perguntarOpcoes(
    `Backup de ${quando}${novo.nome ? ` (${novo.nome})` : ''}: ${plural(novo.orcamentos, 'orçamento', 'orçamentos')}, ${plural(novo.clientes, 'cliente', 'clientes')}, ${plural(novo.recebimentos, 'recebimento', 'recebimentos')}.`,
    [
      { ico: '♻️', texto: 'Sim, trocar pelo backup', valor: 'sim', classe: 'btn-perigo' }
    ],
    [h('div', { class: 'aviso ruim' }, h('p', {},
      'Atenção: isso APAGA o que está neste celular agora e coloca o backup no lugar.' +
      (atual.orcamentos || atual.recebimentos ? ` Neste celular agora tem ${plural(atual.orcamentos, 'orçamento', 'orçamentos')} e ${plural(atual.recebimentos, 'recebimento', 'recebimentos')}.` : '')))]);
  if (escolha !== 'sim') return;
  try {
    // ficam os registros deste celular (proteção, lembrete); o exemplo some junto com o resto
    await substituirTudo(backup.stores, (store, x) => store === 'meta' && META_DO_CELULAR.includes(x.id) && x.id !== 'exemplo' && x.id !== 'backup');
    await salvarMeta('backup', { ultimo: backup.dia, restauradoEm: hojeISO() });
  } catch {
    recado('Não consegui trazer o backup. Nada foi mudado. Tente de novo.', 5000);
    return;
  }
  recado('✔ Backup trazido de volta', 2000);
  setTimeout(() => { location.replace('#/inicio'); location.reload(); }, 1500);
}

export async function mostrar() {
  const meta = await lerMeta('backup');
  const hoje = hojeISO();
  const dias = diasSemBackup(meta.ultimo, hoje);
  const exemplo = await temExemplo();
  const situacao = dias === null
    ? h('div', { class: 'aviso ruim' }, h('p', {}, '⚠️ Você ainda não fez nenhum backup.'))
    : h('div', { class: 'aviso' + (dias > 7 ? '' : ' bom') }, h('p', {},
      `${dias > 7 ? '⏰' : '✔'} Último backup: ${dataBR(meta.ultimo)} (${dias === 0 ? 'hoje' : dias === 1 ? 'ontem' : `há ${dias} dias`}).`));

  const arquivo = h('input', { type: 'file', accept: '.txt,.json,text/plain,application/json', hidden: true });
  arquivo.addEventListener('change', () => { const f = arquivo.files[0]; arquivo.value = ''; if (f) restaurar(f); });

  montarTela({
    titulo: 'Backup',
    ajuda: 'backup',
    corpo: [
      h('h2', {}, '💾 Cópia de segurança'),
      h('p', { class: 'instrucao' }, 'Seus dados ficam só neste celular. Se perder o celular sem backup, perde tudo.'),
      h('p', {}, 'O backup é um arquivo com tudo do app: orçamentos, clientes, dinheiro recebido e seus preços. Só as fotos das obras ficam de fora: elas têm uma cópia separada, mais embaixo. Faça uma vez por semana.'),
      situacao,

      h('section', { class: 'cartao' },
        h('h3', {}, '📤 Fazer o backup'),
        h('p', {}, 'Toque no botão e escolha o WhatsApp (mande para você mesmo ou para alguém da família) ou o Google Drive.'),
        botao('📤', 'Fazer backup agora', () => fazerBackup(false, mostrar), 'btn-principal'),
        botao('💾', 'Só salvar no celular', () => fazerBackup(true, mostrar)),
        h('p', { class: 'pequeno' }, 'Salvar só no celular não protege se perder o celular. Prefira mandar pelo WhatsApp ou Drive.'),
        exemplo ? h('p', { class: 'pequeno' }, '🧪 Os dados de exemplo não vão no backup.') : null),

      h('section', { class: 'cartao' },
        h('h3', {}, '📥 Trazer o backup de volta'),
        h('p', {}, 'Use quando trocar de celular ou se o app foi apagado. Baixe o arquivo "Backup_Coelho…" do WhatsApp ou do Drive e escolha ele aqui.'),
        botao('📥', 'Escolher o arquivo do backup', () => arquivo.click()),
        arquivo),

      await cartaoCopiaFotos(mostrar)
    ],
    voltar: { acao: () => history.length > 1 ? history.back() : ir('config') }
  });
}
