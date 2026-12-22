// fotos.js (tela) — fotos de antes, durante e depois de cada obra (#/fotos/<orcId>).
// Tirar com a câmera ou escolher da galeria, ver grande, mandar, montar o "antes e depois".
// Também exporta o cartão que aparece na obra. As regras ficam em js/fotos.js e a redução em js/imagem.js.
import { h, botao, montarTela, confirmar, recado, ir, secao, segmento, abrirFolha, fecharJanela } from '../ui.js';
import { listarFotos, salvarFoto, apagarFoto, lerCliente, lerPerfil } from '../dados.js';
import { novoId } from '../db.js';
import { FASES, faseSugerida, ordenarFotos, nomeFoto } from '../fotos.js';
import { fotoReduzida, antesEDepois } from '../imagem.js';
import { compartilharArquivo, baixarArquivo } from '../compartilhar.js';
import { dataBR, hojeISO } from '../formato.js';
import { carregarOrc } from './orcamento.js';

const conte = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

/** Imagem vinda do banco. O endereço temporário é solto assim que ela aparece. */
function imagem(blob, alt, classe = '') {
  const src = URL.createObjectURL(blob);
  return h('img', { class: classe, src, alt, onLoad: () => URL.revokeObjectURL(src) });
}
const legenda = (f) => `${FASES[f.quando]}, ${dataBR(f.data)}`;

/** Guarda as fotos escolhidas, uma de cada vez. Devolve quantas entraram. */
async function guardar(arquivos, orc, quando) {
  let boas = 0, falha = '';
  for (const [i, a] of arquivos.entries()) {
    if (arquivos.length > 1) recado(`Guardando ${i + 1} de ${arquivos.length}…`, 20000);
    try {
      const r = await fotoReduzida(a);
      await salvarFoto({ id: novoId(), orcamentoId: orc.id, quando, criadoEm: new Date().toISOString(), ...r });
      boas++;
    } catch (e) {
      falha = e?.name === 'QuotaExceededError' ? 'O celular está sem espaço. Apague alguma coisa e tente de novo.' : 'Não consegui abrir uma das fotos. Tente outra.';
    }
  }
  return { boas, falha };
}

/** Os dois botões de colocar foto. fase() = em que fase elas entram. aoGuardar() roda no fim. */
function botoesFoto(orc, fase, aoGuardar) {
  const entrada = (extra) => {
    const el = h('input', { type: 'file', accept: 'image/*', hidden: true, ...extra });
    el.addEventListener('change', async () => {
      const arquivos = [...el.files];
      el.value = '';
      if (!arquivos.length) return;
      const quando = fase();
      const { boas, falha } = await guardar(arquivos, orc, quando);
      if (boas) await aoGuardar();
      const certo = boas ? `✔ ${boas === 1 ? 'Foto guardada' : `${boas} fotos guardadas`} em "${FASES[quando]}"` : '';
      recado([certo, falha].filter(Boolean).join('. '), falha ? 5000 : 3000);
    });
    return el;
  };
  const camera = entrada({ capture: 'environment' }), galeria = entrada({ multiple: true });
  return h('div', { class: 'grade-opcoes' },
    botao('📷', 'Tirar foto', () => camera.click(), 'btn-principal'),
    botao('🖼️', 'Escolher da galeria', () => galeria.click()), camera, galeria);
}

// ---------- foto grande ----------

function abrirFoto(fotos, i, { cliente, recarregar }) {
  const f = fotos[i], nome = nomeFoto(f, cliente?.nome);
  const mover = (n) => h('button', { type: 'button', class: 'btn btn-pequeno', disabled: !fotos[i + n], 'aria-label': n < 0 ? 'Foto anterior' : 'Próxima foto', onClick: () => abrirFoto(fotos, i + n, { cliente, recarregar }) }, n < 0 ? '←' : '→');
  abrirFolha(legenda(f), [
    imagem(f.blob, `Foto da obra: ${legenda(f)}`, 'foto-grande'),
    fotos.length > 1 ? h('div', { class: 'foto-passar' }, mover(-1), h('span', { class: 'pequeno' }, `${i + 1} de ${fotos.length}`), mover(1)) : null,
    segmento(Object.entries(FASES).map(([valor, texto]) => ({ valor, texto })), f.quando, async (v) => {
      f.quando = v;
      await salvarFoto(f);
      await recarregar();
      fecharJanela();
      recado(`✔ Foto mudada para "${FASES[v]}"`);
    }),
    h('div', { class: 'atalhos' },
      botao('📤', 'Mandar', async () => { if (await compartilharArquivo(f.blob, nome) === 'baixado') recado('Foto salva na pasta Downloads', 3000); }, 'btn-principal'),
      botao('💾', 'Salvar no celular', () => { baixarArquivo(f.blob, nome); recado('Foto salva na pasta Downloads', 3000); })),
    botao('🗑️', 'Apagar esta foto', async () => {
      if (!await confirmar('Apagar esta foto? Não dá para desfazer.', { sim: 'Sim, apagar', icoSim: '🗑️', perigo: true })) { abrirFoto(fotos, i, { cliente, recarregar }); return; }
      await apagarFoto(f.id);
      await recarregar();
      recado('Foto apagada');
    }, 'btn-perigo btn-pequeno')
  ].filter(Boolean));
}

// ---------- antes e depois ----------

function montarAntesDepois(antes, depois, { cliente, perfil }) {
  const par = { antes: antes[0], depois: depois.at(-1) };
  const previa = h('div', { class: 'previa-foto' });
  let pronta = null, vez = 0;
  const atualizar = async () => {
    const esta = ++vez;
    pronta = null;
    try {
      const blob = await antesEDepois(par.antes.blob, par.depois.blob, perfil);
      if (esta !== vez) return;   // já escolheu outra
      pronta = blob;
      previa.replaceChildren(imagem(blob, 'Antes e depois da obra', 'foto-grande'));
    } catch { recado('Não consegui montar a imagem com essas fotos.', 4000); }
  };
  const escolher = (qual, fotos) => {
    const faixa = h('div', { class: 'fotos-faixa' });
    const desenhar = () => faixa.replaceChildren(...fotos.map(f => h('button', {
      type: 'button', class: 'foto', 'aria-pressed': String(par[qual] === f), 'aria-label': `Usar a foto de ${legenda(f)}`,
      onClick: () => { par[qual] = f; desenhar(); atualizar(); }
    }, imagem(f.mini, ''))));
    desenhar();
    return fotos.length > 1 ? h('div', {}, h('p', { class: 'pequeno' }, `Trocar a de ${qual}:`), faixa) : null;
  };
  const nome = `Antes_e_depois_${nomeFoto({ quando: 'obra', data: hojeISO() }, cliente?.nome).slice(5)}`;
  const com = (fazer) => async () => { if (pronta) await fazer(pronta); else recado('Só um instante: montando a imagem…'); };
  abrirFolha('Antes e depois', [
    previa,
    h('div', { class: 'atalhos' },
      botao('📤', 'Mandar', com(async (b) => { if (await compartilharArquivo(b, nome) === 'baixado') recado('Imagem salva na pasta Downloads', 3000); }), 'btn-principal'),
      botao('💾', 'Salvar no celular', com((b) => { baixarArquivo(b, nome); recado('Imagem salva na pasta Downloads', 3000); }))),
    escolher('antes', antes),
    escolher('depois', depois),
    h('p', { class: 'pequeno' }, 'Vai com o seu nome e telefone embaixo. Antes de postar, peça ao dono da casa se pode.')
  ].filter(Boolean));
  atualizar();
}

// ---------- telas ----------

export async function mostrar([orcId]) {
  const orc = await carregarOrc(orcId);
  if (!orc) return;
  const [cliente, perfil, todas] = await Promise.all([lerCliente(orc.clienteId), lerPerfil(), listarFotos(orc.id)]);
  const fotos = ordenarFotos(todas);
  const recarregar = () => mostrar([orc.id]);
  const da = (fase) => fotos.filter(f => f.quando === fase);
  const antes = da('antes'), depois = da('depois');
  const fase = segmento(Object.entries(FASES).map(([valor, texto]) => ({ valor, texto })), faseSugerida(orc, hojeISO()));
  const naOrdem = Object.keys(FASES).flatMap(da);

  montarTela({
    titulo: 'Fotos da obra',
    ajuda: 'fotos',
    corpo: [
      h('div', { class: 'cartao' },
        h('h3', {}, `Obra de ${cliente?.nome || `Nº ${orc.numero}`}`),
        h('p', { class: 'pequeno', style: 'margin-bottom:0' }, 'A foto nova é de quando?'),
        fase,
        botoesFoto(orc, fase.valor, recarregar)),
      antes.length && depois.length ? h('div', { class: 'cartao' },
        h('h3', {}, 'Antes e depois'),
        h('p', { class: 'pequeno' }, 'Uma imagem só, com o seu nome e telefone, para mandar ao cliente ou mostrar para quem pedir orçamento.'),
        botao('🖼️', 'Montar o antes e depois', () => montarAntesDepois(antes, depois, { cliente, perfil }))) : null,
      ...Object.entries(FASES).flatMap(([id, nome]) => da(id).length ? [
        secao(`${nome} (${da(id).length})`),
        h('div', { class: 'fotos' }, ...da(id).map(f => h('button', {
          type: 'button', class: 'foto', 'aria-label': `Ver a foto de ${legenda(f)}`,
          onClick: () => abrirFoto(naOrdem, naOrdem.indexOf(f), { cliente, recarregar })
        }, imagem(f.mini, ''))))] : []),
      fotos.length ? null : h('div', { class: 'aviso info' },
        h('p', {}, h('strong', {}, 'Tire uma foto antes de começar.')),
        h('p', {}, 'Se depois alguém disser que você quebrou ou manchou alguma coisa, a foto mostra como estava. No fim, a de depois serve de propaganda.')),
      fotos.length ? h('p', { class: 'pequeno', style: 'margin-top:16px' }, 'As fotos ficam só neste celular e não vão no backup normal. ',
        h('a', { href: '#/backup' }, 'Fazer a cópia das fotos')) : null
    ],
    voltar: { acao: () => ir('orc-ver/' + orc.id) }
  });
}

/** Cartão "Fotos da obra" no detalhe do orçamento: as mais novas e o caminho para as outras. */
export async function cartaoFotos(orc) {
  const fotos = ordenarFotos(await listarFotos(orc.id));
  if (!fotos.length && orc.situacao === 'recusado') return null;
  const ver = () => ir('fotos/' + orc.id);
  return h('div', { class: 'cartao' },
    h('h3', {}, '📷 Fotos da obra'),
    fotos.length
      ? h('div', { class: 'fotos quatro' }, ...fotos.slice(-4).map(f => h('button', { type: 'button', class: 'foto', 'aria-label': `Foto de ${legenda(f)}: ver todas`, onClick: ver }, imagem(f.mini, ''), h('span', {}, FASES[f.quando]))))
      : h('p', { class: 'pequeno' }, 'Tire antes de começar e depois de pronto: serve de prova e de propaganda.'),
    botao('📷', fotos.length ? `Tirar ou ver as fotos (${conte(fotos.length, 'foto', 'fotos')})` : 'Colocar fotos', ver));
}
