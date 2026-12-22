// pix.js (tela) — peças do Pix: campo da chave (com conferência), QR Code na tela e os botões de mandar/copiar o código.
// As contas ficam em js/pix.js (chave e código) e js/qr.js (desenho do QR).
import { h, botao, campoTexto, escolha, copiarTexto, recado, abrirFolha, ir } from '../ui.js';
import { lerChavePix, pixDe, NOME_TIPO_CHAVE } from '../pix.js';
import { mascaraCPF, mascaraTelefone, brl } from '../formato.js';
import { gerarQR, faixasQR } from '../qr.js';
import { abrirWhatsApp } from '../compartilhar.js';

/**
 * Campo da chave Pix. Embaixo mostra o que o app entendeu ("Celular: (11) 91234-5678").
 * Se 11 números servem para celular e CPF, pergunta qual é e regrava a chave com a máscara (aí não tem mais dúvida).
 * dicas: () => ({ cpf, telefone }) da mesma pessoa, para desempatar sozinho.
 */
export function campoPix({ rotulo, dica, valor, aoMudar, dicas = () => ({}) }) {
  const aviso = h('div', { class: 'pix-aviso', role: 'status' });
  let atual = valor || '';
  const conferir = () => {
    const { tipo, mostrar } = lerChavePix(atual, dicas());
    if (!atual) { aviso.replaceChildren(); return; }
    if (tipo === 'duvida') {
      const n = atual.replace(/\D/g, '');
      aviso.replaceChildren(h('p', { class: 'valor-atencao' }, 'Esse número pode ser celular ou CPF. Qual é?'),
        escolha([{ valor: mascaraTelefone(n), texto: 'É celular', ico: '📱' }, { valor: mascaraCPF(n), texto: 'É CPF', ico: '👤' }], null, (v) => {
          atual = v; campo.input.value = v; aoMudar(v); conferir();
        }));
      return;
    }
    aviso.replaceChildren(tipo
      ? h('p', { class: 'pequeno valor-pos' }, `✔ ${NOME_TIPO_CHAVE[tipo]}: ${mostrar}`)
      : h('p', { class: 'pequeno valor-atencao' }, 'Não reconheci essa chave. Pode ser celular com DDD, CPF, CNPJ, e-mail ou a chave aleatória do banco. Sem ela certa, o app não gera o QR Code.'));
  };
  const campo = campoTexto({ rotulo, dica, valor, aoMudar: (v) => { atual = v.trim(); aoMudar(atual); conferir(); } });
  campo.input.setAttribute('autocapitalize', 'none');
  conferir();
  return h('div', {}, campo, aviso);
}

/** QR Code em SVG, com a margem branca que a câmera precisa. */
export function desenhoQR(codigo) {
  const m = gerarQR(codigo), n = m.length + 8;
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${n} ${n}`);
  svg.setAttribute('class', 'qr');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', 'QR Code do Pix');
  svg.setAttribute('shape-rendering', 'crispEdges');
  const p = document.createElementNS(NS, 'path');
  p.setAttribute('d', faixasQR(m).map(f => `M${f.x + 4} ${f.y + 4}h${f.w}v1h-${f.w}z`).join(''));
  svg.append(p);
  return svg;
}

/**
 * Cartão com o Pix de uma pessoa: valor, QR para o cliente apontar a câmera, mandar o código sozinho no WhatsApp, copiar.
 * pessoa: { nome, pix, cpf?, telefone?, cidade? }. Sem chave que sirva → null (a tela já avisa que falta a chave).
 */
export function cartaoPix({ pessoa, valor, id, telefone, titulo = `${brl(valor)} para ${pessoa.nome || 'você'}` }) {
  const { tipo, mostrar, codigo } = pixDe(pessoa, valor, id);
  if (!codigo) return null;
  return h('div', { class: 'cartao cartao-pix' },
    h('div', { class: 'pix-topo' }, desenhoQR(codigo),
      h('div', {}, h('strong', {}, titulo), h('p', { class: 'pequeno' }, `${NOME_TIPO_CHAVE[tipo]}: ${mostrar}`),
        h('p', { class: 'pequeno' }, 'O cliente está perto? Ele aponta a câmera do app do banco aqui. O valor já vai preenchido.'))),
    h('div', { class: 'linha-acoes' },
      botao('💬', 'Mandar código', () => abrirWhatsApp(telefone, codigo), 'btn-pequeno'),
      botao('📋', 'Copiar código', async () => { recado(await copiarTexto(codigo) ? '✔ Código Pix copiado' : 'Não consegui copiar. Use "Mandar código".', 2500); }, 'btn-pequeno')));
}

/** Folha com o Pix de um valor a receber na conta de quem usa o app. Sem chave que sirva: leva para colocar a chave. */
export function abrirPix(dados) {
  const cartao = cartaoPix(dados);
  if (cartao) { abrirFolha('Receber por Pix', [cartao]); return; }
  ir('config/perfil');
  setTimeout(() => recado('Coloque aqui a sua chave Pix certa. Depois é só voltar.', 5000), 500); // trocar de tela apaga o recado
}
