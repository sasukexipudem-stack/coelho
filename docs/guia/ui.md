# UI: peças de tela, ajuda, máscaras e CSS

**Abra esta página para:** mudar botão, campo, janela de confirmação/ajuda, menu de baixo, peças de painel, máscara (dinheiro, CNPJ, CPF, telefone), texto do "?", visual.

## Arquivos e funções
- `js/ui.js`: `h` (cria elemento), `botao`, `botaoLink`, `ir`, `montarTela`, `campoTexto`, `campoDinheiro`, `campoContador`, `mostrarJanela`, `mostrarAjuda`, `confirmar`, `fecharJanela`, `recado`, `voltarTopo`, `campoDecimal`, `selo`, `perguntarOpcoes`, `campoCopiar`; painel: `escolha`, `segmento`, `itemLista`, `lista`, `secao`, `kpi`, `campoData`, `navMes`, `trilha`.
- `js/ajuda.js`: objeto `AJUDA` (chave → título + texto), `textoAjuda`.
- `js/formato.js` (puro, testado em `tests/formato.test.js`): `brl`, `digitosParaCentavos`, `hojeISO`, `dataBR`, `nomeMes`, `limpaCNPJ`, `mascaraCNPJ`, `validaCNPJ`, `mascaraCPF`, `mascaraTelefone`.
- `css/app.css`: variáveis em `:root` (cores, `--altura-btn: 46px`, `--altura-abas`), `#topo`, `#abas`, `.kpis`, `.lista-item`, `.secao`, `.trilha`, `.segmento`, `.artigo`, `.fluxo`, `.btn`, `.escolhas`, `.grade`, `#rodape`, `.campo`, `.contador`, `.servico`, `.cartao`, `.aviso(.ruim/.bom)`, `.barra`, `dialog`, `#recado`.

**Depende de:** nada.

## Regras em vigor
- Toda tela é desenhada por `montarTela({ titulo, ajuda, corpo, voltar, proximo })`. Menu de baixo (`#abas`) com 5 abas (Início, Orçamentos, Recebidos, Finanças, Impostos), marcada pela `ABA_DA_ROTA`. Voltar = seta ← no topo (some nas telas de topo). `proximo` fica fixo embaixo, acima das abas. Só o assistente esconde as abas e usa o botão Voltar embaixo.
- Letra normal (16px), botão 46px, telas em painel (números no alto, listas clicáveis). Sem leitura em voz alta (tirada na fase 6).
- `replaceChildren` sempre com `...[...].filter(Boolean)` (senão `null` aparece como texto).
- Todo botão = ícone (emoji) + texto (`botao(ico, texto, acao)`).
- "?" abre `AJUDA[chave]` da tela (`montarTela({ajuda})`); chave que falta mostra `geral`.
- Dinheiro estilo calculadora: só dígitos, entram pela direita, cursor sempre no fim, `inputmode=numeric`. Vazio mostra placeholder `R$ 0,00`.
- Excluir sempre passa por `confirmar(…, { perigo: true })`.
- CNPJ aceita letras (CNPJ alfanumérico): DV com valor `ASCII − 48`.
- `recado()` some ao trocar de tela; no assistente o erro aparece no próprio texto vermelho (`.erro`), sem recado repetido.

## Em aberto / não testado
- Nada.

## Decisões e mudanças (mais nova primeiro)
- D17 (v0.6.0, 20/12/2026): visual novo (letra normal, painel, menu de baixo, seta ← no topo, ⚙ no topo). Voz tirada (`falar`, `ouvirTela`, `data-falar`). Peças de painel novas. Ajuda das telas novas em `ajuda.js`.
- D15 (v0.4.0, 19/12/2026): `copiarTexto`, `campoCopiar` (rótulo, valor, botão Copiar que fica verde), CSS `.passo`, `.copiar`, `.obrigacao.*`, `.contador-aviso`, `.lista-avisos`.
- D10 (v0.2.0, 18/12/2026): `campoDecimal` (medidas com vírgula), `selo`, `perguntarOpcoes` (janela com botões, devolve o valor), CSS do calendário e `[hidden]` com `!important`.
- D4 (v0.1.0, 18/12/2026): peças iniciais; ícones com emoji (funcionam offline, sem biblioteca).
