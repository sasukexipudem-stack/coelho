// configuracoes.js — menu "Meus dados e preços", tela "Meus dados" (perfil) e "Onde ficam meus dados".
// Rotas: #/config, #/config/perfil, #/config/dados. Preços e gastos ficam em precos.js.
import { h, botao, montarTela, campoTexto, ir, confirmar, mostrarJanela, recado } from '../ui.js';
import { lerPerfil, salvarPerfil, lerMeta, salvarMeta } from '../dados.js';
import { pedirPersistencia } from '../db.js';
import { temExemplo, carregarExemplo, apagarExemplo, reciboDeExemplo } from '../exemplo.js';
import { baixarArquivo } from '../compartilhar.js';
import { mascaraCNPJ, validaCNPJ, mascaraTelefone, mascaraCPF } from '../formato.js';
import { salvadorAutomatico } from './precos.js';
import { passosAbrirMEI } from './assistente.js';

export async function mostrar([sub]) {
  if (sub === 'perfil') return mostrarPerfil();
  if (sub === 'dados') return mostrarDados();
  montarTela({
    titulo: 'Meus dados e preços',
    ajuda: 'configuracoes',
    corpo: [
      h('div', { class: 'escolhas' },
        botao('👤', 'Meus dados (nome, CNPJ, telefone)', () => ir('config/perfil')),
        botao('💵', 'Meus preços (diária e m²)', () => ir('precos')),
        botao('🤝', 'Meu parceiro', () => ir('parceiro')),
        botao('🚗', 'Transporte até a obra', () => ir('transporte')),
        botao('🧮', 'Gastos do mês', () => ir('custos')),
        botao('🔨', 'Ferramentas e EPI', () => ir('ferramentas')),
        botao('💾', 'Backup (cópia de segurança)', () => ir('backup')),
        botao('🔒', 'Onde ficam os meus dados', () => ir('config/dados')),
        botao('🧪', 'Ver o app com um exemplo', () => ir('config/dados')))
    ],
    voltar: { acao: () => ir('inicio') }
  });
}

/** Diminui a foto da logo para no máximo 400 px (o banco não fica pesado). */
function reduzirImagem(arquivo) {
  return new Promise((ok, erro) => {
    const img = new Image();
    img.onload = () => {
      const escala = Math.min(1, 400 / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * escala);
      c.height = Math.round(img.height * escala);
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src);
      ok(c.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = erro;
    img.src = URL.createObjectURL(arquivo);
  });
}

async function mostrarPerfil() {
  const perfil = await lerPerfil();
  const salvar = salvadorAutomatico(() => salvarPerfil(perfil));

  const avisoCNPJ = h('p', { class: 'erro' });
  const blocoMEI = h('div');
  const desenharMEI = () => {
    if (!perfil.temMEI) {
      blocoMEI.replaceChildren(...[
        h('p', {}, 'Você marcou que ainda não tem MEI.'),
        botao('📋', 'Ver como abrir o MEI', () => mostrarJanela('Como abrir ou reabrir o MEI', passosAbrirMEI())),
        botao('✅', 'Já tenho MEI', () => { perfil.temMEI = true; salvar(); desenharMEI(); }, 'btn-principal')].filter(Boolean));
      return;
    }
    blocoMEI.replaceChildren(...[
      campoTexto({
        rotulo: 'CNPJ', valor: mascaraCNPJ(perfil.cnpj), teclado: 'text', maiusculas: true, placeholder: '00.000.000/0000-00',
        aoMudar: (v, input) => {
          input.value = mascaraCNPJ(v); perfil.cnpj = input.value; salvar();
          avisoCNPJ.textContent = input.value.length === 18 && !validaCNPJ(input.value)
            ? 'Esse CNPJ parece ter um número errado. Confira no Certificado do MEI.' : '';
        }
      }),
      avisoCNPJ,
      campoTexto({ rotulo: 'Data de abertura do MEI', tipo: 'date', valor: perfil.dataAbertura, aoMudar: (v) => { perfil.dataAbertura = v; salvar(); } }),
      botao('❌', 'Ainda não tenho MEI', async () => {
        if (await confirmar('Marcar que você ainda não tem MEI? O CNPJ digitado fica guardado.', { sim: 'Sim, marcar' })) {
          perfil.temMEI = false; salvar(); desenharMEI();
        }
      })].filter(Boolean));
  };
  desenharMEI();

  const previaLogo = h('img', { class: 'logo-previa', alt: 'Sua logo', hidden: !perfil.logo, src: perfil.logo || undefined });
  const arquivoLogo = h('input', { type: 'file', accept: 'image/*', hidden: true });
  const tirarLogo = botao('🗑️', 'Tirar a logo', async () => {
    if (await confirmar('Tirar a logo do orçamento?', { sim: 'Sim, tirar', icoSim: '🗑️', perigo: true })) {
      perfil.logo = ''; previaLogo.hidden = true; tirarLogo.hidden = true; salvar();
    }
  }, 'btn-perigo');
  tirarLogo.hidden = !perfil.logo;
  arquivoLogo.addEventListener('change', async () => {
    const f = arquivoLogo.files[0];
    if (!f) return;
    try {
      perfil.logo = await reduzirImagem(f);
      previaLogo.src = perfil.logo; previaLogo.hidden = false; tirarLogo.hidden = false;
      salvar();
    } catch {
      recado('Não consegui abrir essa imagem. Tente outra foto.', 3500);
    }
  });

  montarTela({
    titulo: 'Meus dados',
    ajuda: 'perfil',
    corpo: [
      h('p', { class: 'instrucao' }, 'Esses dados aparecem no orçamento. Tudo é salvo sozinho.'),
      campoTexto({ rotulo: 'Nome', valor: perfil.nome, aoMudar: (v) => { perfil.nome = v; salvar(); } }),
      campoTexto({
        rotulo: 'Telefone (WhatsApp)', tipo: 'tel', teclado: 'tel', valor: perfil.telefone,
        aoMudar: (v, input) => { input.value = mascaraTelefone(v); perfil.telefone = input.value; salvar(); }
      }),
      campoTexto({ rotulo: 'Cidade', valor: perfil.cidade, aoMudar: (v) => { perfil.cidade = v; salvar(); } }),
      h('h2', {}, '🏢 MEI'),
      blocoMEI,
      h('h2', {}, '➕ Opcionais'),
      campoTexto({
        rotulo: 'CPF', dica: 'Opcional', teclado: 'numeric', valor: mascaraCPF(perfil.cpf), placeholder: '000.000.000-00',
        aoMudar: (v, input) => { input.value = mascaraCPF(v); perfil.cpf = input.value; salvar(); }
      }),
      campoTexto({ rotulo: 'Chave Pix', dica: 'Vai na mensagem de cobrança para o cliente pagar você.', valor: perfil.pix, aoMudar: (v) => { perfil.pix = v.trim(); salvar(); } }),
      h('label', { class: 'campo' }, 'Logo', h('span', { class: 'dica' }, 'Opcional. Aparece no alto do orçamento.')),
      previaLogo,
      arquivoLogo,
      botao('🖼️', perfil.logo ? 'Trocar a logo' : 'Escolher uma logo', () => arquivoLogo.click()),
      tirarLogo
    ],
    voltar: { acao: () => ir('config') },
    proximo: { ico: '🏠', texto: 'Início', acao: () => ir('inicio') }
  });
}

async function mostrarDados() {
  const persist = await lerMeta('persistencia');
  const situacao = h('div');
  const desenhar = (ok) => {
    situacao.replaceChildren(...[ok
      ? h('div', { class: 'aviso bom' }, h('p', {}, '✔ O celular está guardando os dados do app de forma protegida.'))
      : h('div', { class: 'aviso' },
        h('p', {}, 'O celular ainda não protegeu os dados do app. Instale o app na tela inicial (veja o guia de instalação) que a proteção costuma ligar sozinha.'),
        botao('🔒', 'Tentar proteger agora', async () => {
          const r = await pedirPersistencia().catch(() => false);
          await salvarMeta('persistencia', { ok: r, pedidoEm: new Date().toISOString() });
          desenhar(r);
          recado(r ? '✔ Protegido' : 'Ainda não deu. Instale o app e tente de novo.', 3000);
        }))].filter(Boolean));
  };
  desenhar(!!persist.ok);

  montarTela({
    titulo: 'Onde ficam os seus dados',
    ajuda: 'dados',
    corpo: [
      h('h2', {}, '📱 Seus dados ficam só neste celular'),
      h('p', { class: 'instrucao' }, 'Nada do que você coloca no app vai para a internet. Ninguém mais vê.'),
      h('p', { class: 'instrucao' }, 'Se perder o celular sem backup, perde tudo.'),
      h('p', {}, 'Backup é uma cópia de segurança: um arquivo com tudo do app, que você manda para o WhatsApp ou o Google Drive.'),
      botao('💾', 'Fazer o backup', () => ir('backup'), 'btn-principal'),
      situacao,
      h('p', { class: 'pequeno' }, 'Não limpe os "dados do site" do Chrome: isso apaga tudo o que está no app.'),
      await blocoExemplo()
    ],
    voltar: { acao: () => ir('config') }
  });
}

/** Botões para carregar / tirar os dados de exemplo e baixar um recibo de teste. */
export async function blocoExemplo() {
  const caixa = h('div', { class: 'cartao aviso-exemplo' });
  const desenhar = async () => {
    if (!await temExemplo()) {
      caixa.replaceChildren(...[
        h('h3', {}, '🧪 Ver o app com um exemplo'),
        h('p', {}, 'Coloca orçamentos, clientes, um parceiro e dinheiro recebido de mentira, para você ver todas as telas funcionando. Depois é só tirar: o que é seu de verdade continua.'),
        botao('🧪', 'Colocar o exemplo', async () => {
          if (!await confirmar('Colocar os dados de exemplo? Eles aparecem junto com os seus e saem todos de uma vez depois.', { sim: 'Sim, colocar', icoSim: '🧪' })) return;
          await carregarExemplo();
          recado('🧪 Exemplo colocado. Veja a tela inicial.', 3000);
          ir('inicio');
        }, 'btn-principal')].filter(Boolean));
      return;
    }
    caixa.replaceChildren(...[
      h('h3', {}, '🧪 O exemplo está ligado'),
      h('p', {}, 'Para testar "Receber recibo do parceiro", baixe um recibo de exemplo e escolha ele em Dinheiro recebido.'),
      botao('📥', 'Baixar um recibo de exemplo', () => {
        const { blob, nome } = reciboDeExemplo();
        baixarArquivo(blob, nome);
        recado('Recibo salvo na pasta Downloads', 3000);
      }),
      botao('🧹', 'Tirar o exemplo', async () => {
        if (!await confirmar('Tirar todos os dados de exemplo? Os orçamentos e recebimentos que você fez de verdade continuam. Seus dados e preços voltam a ser como eram antes do exemplo.', { sim: 'Sim, tirar', icoSim: '🧹' })) return;
        await apagarExemplo();
        location.replace('#/inicio');
        location.reload();
      }, 'btn-perigo')].filter(Boolean));
  };
  await desenhar();
  return caixa;
}
