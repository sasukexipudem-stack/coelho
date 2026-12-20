# UI: peças de tela, ajuda, voz, máscaras e CSS

**Abra esta página para:** mudar botão, campo, janela de confirmação/ajuda, leitura em voz alta, máscara (dinheiro, CNPJ, CPF, telefone), texto do "?", visual.

## Arquivos e funções
- `js/ui.js`: `h` (cria elemento), `botao`, `botaoLink`, `ir`, `montarTela`, `campoTexto`, `campoDinheiro`, `campoContador`, `mostrarJanela`, `mostrarAjuda`, `confirmar`, `fecharJanela`, `recado`, `falar`, `pararFala`, `ouvirTela`.
- `js/ajuda.js`: objeto `AJUDA` (chave → título + texto), `textoAjuda`.
- `js/formato.js` (puro, testado em `tests/formato.test.js`): `brl`, `digitosParaCentavos`, `hojeISO`, `dataBR`, `nomeMes`, `limpaCNPJ`, `mascaraCNPJ`, `validaCNPJ`, `mascaraCPF`, `mascaraTelefone`.
- `css/app.css`: variáveis em `:root` (cores, `--altura-btn: 60px`), `.btn`, `.escolhas`, `.grade`, `#rodape`, `.campo`, `.contador`, `.servico`, `.cartao`, `.aviso(.ruim/.bom)`, `.barra`, `dialog`, `#recado`.

**Depende de:** nada.

## Regras em vigor
- Toda tela é desenhada por `montarTela({ titulo, ajuda, corpo, voltar, proximo })`. Voltar fica embaixo à esquerda, Próximo embaixo à direita, sempre.
- Todo botão = ícone (emoji) + texto (`botao(ico, texto, acao)`).
- "?" abre `AJUDA[chave]` da tela (`montarTela({ajuda})`); chave que falta mostra `geral`.
- "Ouvir" lê o título + `#app h2`, `.instrucao` e `[data-falar]`; se não tiver nada, lê a ajuda. Tira emojis antes de falar. Voz pt-BR, velocidade 0,95. Tocar de novo para.
- Dinheiro estilo calculadora: só dígitos, entram pela direita, cursor sempre no fim, `inputmode=numeric`. Vazio mostra placeholder `R$ 0,00`.
- Excluir sempre passa por `confirmar(…, { perigo: true })`.
- CNPJ aceita letras (CNPJ alfanumérico): DV com valor `ASCII − 48`.
- `recado()` some ao trocar de tela; no assistente o erro aparece no próprio texto vermelho (`.erro`), sem recado repetido.

## Em aberto / não testado
- Voz pt-BR no Android depende do "Google Text-to-Speech" instalado.

## Decisões e mudanças (mais nova primeiro)
- D15 (v0.4.0, 19/12/2026): `copiarTexto`, `campoCopiar` (rótulo, valor, botão Copiar que fica verde), CSS `.passo`, `.copiar`, `.obrigacao.*`, `.contador-aviso`, `.lista-avisos`.
- D10 (v0.2.0, 18/12/2026): `campoDecimal` (medidas com vírgula), `selo`, `perguntarOpcoes` (janela com botões, devolve o valor), CSS do calendário e `[hidden]` com `!important`.
- D4 (v0.1.0, 18/12/2026): peças iniciais; ícones com emoji (funcionam offline, sem biblioteca).
