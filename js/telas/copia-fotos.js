// copia-fotos.js — cartão da tela Backup que cuida das fotos das obras: fazer a cópia, trazer de volta e apagar as que sobraram.
// As fotos pesam, por isso não vão no backup normal. A cópia é um zip (js/zip.js) com as fotos e um índice (js/fotos.js).
// Pelo WhatsApp/Drive vai com nome .txt, porque o Chrome não deixa mandar .zip; salva no celular vai como .zip mesmo.
import { h, botao, abrirFolha, confirmar, mostrarJanela, fecharJanela, recado } from '../ui.js';
import { listarFotos, trazerFoto, apagarFoto, listarOrcamentos, listarClientes, lerMeta, salvarMeta } from '../dados.js';
import { separarPartes, indiceFotos, lerIndiceFotos, tamanhoTexto, ordenarFotos, INDICE_FOTOS } from '../fotos.js';
import { montarZip, lerZip, tirarDoZip } from '../zip.js';
import { miniatura } from '../imagem.js';
import { compartilharArquivo, baixarArquivo } from '../compartilhar.js';
import { dataBR, hojeISO } from '../formato.js';

const conte = (n) => `${n} ${n === 1 ? 'foto' : 'fotos'}`;
const ERROS = {
  'nao-e-copia': 'Esse arquivo não é uma cópia das fotos, ou está incompleto. Escolha o que começa com "Fotos_Coelho".',
  'versao-nova': 'Essa cópia foi feita numa versão mais nova do app. Feche e abra o app para ele atualizar e tente de novo.'
};

/** Monta os arquivos e abre a folha para mandar cada um (o Chrome só deixa mandar logo depois de um toque). */
async function prepararCopia(fotos, nomeObra, recarregar) {
  recado('Preparando a cópia das fotos…', 60000);
  const dia = hojeISO(), partes = separarPartes(ordenarFotos(fotos)), prontas = [];
  try {
    for (const [i, lote] of partes.entries()) {
      const { indice, nomes } = indiceFotos(lote, nomeObra, { dia, parte: i + 1, partes: partes.length });
      const blob = await montarZip([{ nome: INDICE_FOTOS, blob: new Blob([JSON.stringify(indice)]), data: dia }, ...lote.map(f => ({ nome: nomes.get(f), blob: f.blob, data: f.data }))]);
      prontas.push({ blob, nome: `Fotos_Coelho_${dia}${partes.length > 1 ? `_parte${i + 1}de${partes.length}` : ''}`, qtd: lote.length });
    }
  } catch { recado('Não consegui montar a cópia. O celular pode estar sem espaço.', 5000); return; }

  const feitas = new Set();
  const desenhar = () => abrirFolha('Cópia das fotos pronta', [
    h('p', { class: 'instrucao' }, partes.length > 1
      ? `Ficou em ${partes.length} arquivos, porque o celular só manda até 50 MB de cada vez. Mande todos.`
      : 'Agora mande o arquivo para você mesmo no WhatsApp, ou guarde no Google Drive.'),
    ...prontas.map((p, i) => h('div', { class: 'cartao' },
      h('p', {}, h('strong', {}, partes.length > 1 ? `Arquivo ${i + 1} de ${partes.length}` : 'Arquivo das fotos'), ` · ${conte(p.qtd)}, ${tamanhoTexto(p.blob.size)}`, feitas.has(p) ? ' ✔' : ''),
      h('div', { class: 'atalhos' },
        botao('📤', 'Mandar', () => terminar(p, () => compartilharArquivo(new Blob([p.blob], { type: 'text/plain' }), p.nome + '.txt', 'Cópia das fotos das obras. Guarde esta mensagem: para trazer de volta, use Backup no app.')), feitas.has(p) ? '' : 'btn-principal'),
        botao('💾', 'Salvar no celular', () => terminar(p, () => { baixarArquivo(p.blob, p.nome + '.zip'); return 'baixado'; })))))
  ]);
  const terminar = async (p, mandar) => {
    const r = await mandar();
    if (r === 'cancelado') return;
    feitas.add(p);
    if (feitas.size < prontas.length) { desenhar(); recado(r === 'baixado' ? 'Salvo na pasta Downloads. Falta o próximo.' : '✔ Foi. Falta o próximo.', 3000); return; }
    const ate = fotos.reduce((m, f) => f.criadoEm > m ? f.criadoEm : m, '');
    await salvarMeta('copiaFotos', { ultimo: dia, ate });
    fecharJanela();
    await recarregar();
    recado(r === 'baixado' ? '✔ Cópia das fotos salva na pasta Downloads' : '✔ Cópia das fotos feita', 3500);
  };
  desenhar();
}

/** Coloca de volta as fotos dos arquivos escolhidos. Não apaga nada e pula as que já estão aqui. */
async function trazer(arquivos, recarregar) {
  recado('Trazendo as fotos…', 60000);
  const aqui = new Set((await listarFotos()).map(f => f.id));
  const obras = new Set((await listarOrcamentos()).map(o => o.id));
  let novas = 0, repetidas = 0, estragadas = 0, semObra = 0, erro = '';
  for (const arq of arquivos) {
    const itens = await lerZip(arq).catch(() => null);
    const porNome = new Map((itens || []).map(x => [x.nome, x]));
    const texto = porNome.has(INDICE_FOTOS) ? await (await tirarDoZip(arq, porNome.get(INDICE_FOTOS)))?.text() : '';
    const lido = lerIndiceFotos(texto || '');
    if (!lido.ok) { erro = ERROS[lido.motivo]; continue; }
    for (const { arquivo, obra, ...f } of lido.indice.fotos) {
      if (aqui.has(f.id)) { repetidas++; continue; }
      try {
        const blob = await tirarDoZip(arq, porNome.get(arquivo), 'image/jpeg');
        await trazerFoto({ ...f, ...await miniatura(blob), blob, tam: blob.size });
      } catch { estragadas++; continue; }
      aqui.add(f.id); novas++;
      if (!obras.has(f.orcamentoId)) semObra++;
    }
  }
  await recarregar();
  const linhas = [
    novas ? `✔ ${conte(novas)} de volta no app.` : '',
    repetidas ? `${conte(repetidas)} já ${repetidas === 1 ? 'estava' : 'estavam'} aqui.` : '',
    semObra ? `${conte(semObra)} ${semObra === 1 ? 'é' : 'são'} de obra que não está neste celular. Traga também o backup normal, o que começa com "Backup_Coelho".` : '',
    estragadas ? `${conte(estragadas)} não ${estragadas === 1 ? 'abriu' : 'abriram'}: o arquivo está estragado.` : '',
    erro
  ].filter(Boolean);
  mostrarJanela('Fotos das obras', (linhas.length ? linhas : ['Essa cópia não tem nenhuma foto.']).map(t => h('p', {}, t)));
}

export async function cartaoCopiaFotos(recarregar) {
  const [todas, orcs, clientes, copia] = await Promise.all([listarFotos(), listarOrcamentos(), listarClientes(), lerMeta('copiaFotos')]);
  const fotos = todas.filter(f => !f.exemplo);
  const peso = (l) => tamanhoTexto(l.reduce((s, f) => s + (f.tam || 0), 0));
  const novas = fotos.filter(f => f.criadoEm > (copia.ate || '')).length;
  const nomeObra = (id) => { const o = orcs.find(x => x.id === id); return o ? `${clientes.find(c => c.id === o.clienteId)?.nome || 'Obra'} N${o.numero}` : 'Obra antiga'; };
  const soltas = fotos.filter(f => !orcs.some(o => o.id === f.orcamentoId));

  const arquivo = h('input', { type: 'file', accept: '.txt,.zip,text/plain,application/zip', multiple: true, hidden: true });
  arquivo.addEventListener('change', () => { const l = [...arquivo.files]; arquivo.value = ''; if (l.length) trazer(l, recarregar); });

  return h('section', { class: 'cartao' },
    h('h3', {}, '📷 Fotos das obras'),
    h('p', {}, fotos.length
      ? `Você tem ${conte(fotos.length)} (${peso(fotos)}). Elas pesam, por isso não vão no backup de cima: têm uma cópia só delas.`
      : 'As fotos não vão no backup de cima, porque pesam. Quando você tirar alguma, a cópia delas é feita aqui.'),
    fotos.length ? h('p', { class: novas ? 'valor-atencao' : 'valor-pos' }, !copia.ultimo ? '⏰ Você ainda não fez a cópia das fotos.'
      : novas ? `⏰ Última cópia em ${dataBR(copia.ultimo)}. Depois dela ${novas === 1 ? 'entrou 1 foto' : `entraram ${novas} fotos`}.`
        : `✔ Todas estão na cópia de ${dataBR(copia.ultimo)}.`) : null,
    fotos.length ? botao('📤', 'Fazer a cópia das fotos', () => prepararCopia(fotos, nomeObra, recarregar)) : null,
    botao('📥', 'Trazer as fotos de volta', () => arquivo.click()),
    h('p', { class: 'pequeno' }, 'Trazer de volta não apaga nada: só coloca as que faltam.'),
    arquivo,
    soltas.length ? h('div', { class: 'aviso' },
      h('p', {}, `${conte(soltas.length)} (${peso(soltas)}) ${soltas.length === 1 ? 'é de obra que não está' : 'são de obras que não estão'} mais no app.`),
      botao('🗑️', soltas.length === 1 ? 'Apagar essa foto' : 'Apagar essas fotos', async () => {
        if (!await confirmar(`Apagar ${conte(soltas.length)} de obras que não estão mais no app? Não dá para desfazer.`, { sim: 'Sim, apagar', icoSim: '🗑️', perigo: true })) return;
        for (const f of soltas) await apagarFoto(f.id);
        await recarregar();
        recado('Fotos apagadas');
      }, 'btn-perigo btn-pequeno')) : null);
}
