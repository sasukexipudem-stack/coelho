// tema.js — claro ou escuro. Script comum (não é módulo), carregado no <head> antes do estilo: assim a tela já nasce na cor certa.
// A escolha fica só neste celular (localStorage 'tema': 'claro' | 'escuro'; sem nada = igual ao celular). As cores estão em css/app.css.
(function () {
  var sistema = matchMedia('(prefers-color-scheme: dark)');
  function escolhido() { try { return localStorage.getItem('tema') || 'auto'; } catch (e) { return 'auto'; } }
  /** Cor da barra do celular, em cima do app: laranja na tela inicial, a cor do topo nas outras. */
  function pintarBarra() {
    var raiz = document.documentElement;
    var cor = getComputedStyle(raiz).getPropertyValue(document.body && document.body.classList.contains('tela-inicio') ? '--laranja-fundo' : '--superficie').trim();
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta && cor) meta.setAttribute('content', cor);
  }
  function aplicar() {
    var t = escolhido();
    document.documentElement.dataset.tema = t === 'escuro' || (t === 'auto' && sistema.matches) ? 'escuro' : 'claro';
    pintarBarra();
  }
  sistema.addEventListener('change', aplicar);
  window.tema = {
    escolhido: escolhido,
    pintarBarra: pintarBarra,
    escolher: function (t) { try { if (t === 'auto') localStorage.removeItem('tema'); else localStorage.setItem('tema', t); } catch (e) { /* sem memória no navegador: vale até fechar */ } aplicar(); }
  };
  aplicar();
})();
