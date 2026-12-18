// compartilhar.js — mandar arquivo/texto pelo WhatsApp (Web Share API) ou salvar no celular.
// Atenção: o Chrome só compartilha alguns tipos de arquivo (pdf, txt, imagens…); .json NÃO. Por isso o recibo é .txt.

/** Abre a lista "Compartilhar" do Android com o arquivo. Sem suporte: baixa o arquivo. Devolve 'compartilhado' | 'cancelado' | 'baixado'. */
export async function compartilharArquivo(blob, nome, texto) {
  const arquivo = new File([blob], nome, { type: blob.type });
  if (navigator.canShare && navigator.canShare({ files: [arquivo] })) {
    try {
      await navigator.share({ files: [arquivo], title: nome, ...(texto ? { text: texto } : {}) });
      return 'compartilhado';
    } catch (e) {
      if (e.name === 'AbortError') return 'cancelado';
    }
  }
  baixarArquivo(blob, nome);
  return 'baixado';
}

/** Salva o arquivo na pasta Downloads do celular. */
export function baixarArquivo(blob, nome) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nome;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

/** Abre o WhatsApp com a mensagem pronta (direto na conversa do cliente, se tiver telefone). */
export function abrirWhatsApp(telefone, texto) {
  const numero = String(telefone || '').replace(/\D/g, '');
  const alvo = numero.length >= 10 ? `https://wa.me/55${numero}` : 'https://wa.me/';
  window.open(`${alvo}?text=${encodeURIComponent(texto)}`, '_blank');
}

/** Lê um arquivo escolhido pelo usuário como texto. */
export function lerArquivoTexto(arquivo) {
  return new Promise((ok, erro) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result));
    r.onerror = () => erro(r.error);
    r.readAsText(arquivo);
  });
}
