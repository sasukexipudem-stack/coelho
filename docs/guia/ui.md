# UI: peças de tela, ajuda, máscaras e CSS

**Abra esta página para:** mudar botão, campo, janela de confirmação/ajuda, menu de baixo, peças de painel, máscara (dinheiro, CNPJ, CPF, telefone), texto do "?", visual.

## Arquivos e funções
- `js/ui.js`: `h` (cria elemento), `botao`, `botaoLink`, `ir`, `montarTela`, `campoTexto`, `campoDinheiro`, `campoContador`, `mostrarJanela`, `mostrarAjuda`, `confirmar`, `fecharJanela`, `recado`, `voltarTopo`, `campoDecimal`, `selo`, `perguntarOpcoes`, `campoCopiar`; `depoisDaTela(fn)` (roda depois que a próxima tela for desenhada); painel: `progresso(pct)`, `escolha`, `segmento`, `itemLista`, `lista`, `secao`, `kpi`, `campoData`, `navMes`, `trilha`.
- `js/icones.js`: `DESENHOS` (nome → SVG), `EMOJIS` (emoji → nome), `icone(qual)`, `comIcones(texto)`. As telas continuam escrevendo emoji; `h()` troca pelo desenho. `textContent` direto **não** troca: use `replaceChildren(icone('✅'))`. `comIcones` também prende o "R$" ao número (espaço que não quebra a linha).
- `js/telas/mais.js`: `abrirMais` (botão "+"), `receber` (escolhe a cobrança paga ou serviço sem orçamento).
- Peças novas em `ui.js`: `abrirFolha`, `fecharAoTocarFora`, `tijolos(feitas, total)`, `abasDinheiro`, `abasObras` (Orçamentos | Agenda | Clientes); `itemLista` aceita `tom` (`ruim`/`atencao`/`bom`/`marca`) e `extra`.
- `js/ajuda.js`: objeto `AJUDA` (chave → título + texto), `textoAjuda`.
- `js/formato.js` (puro, testado em `tests/formato.test.js`): `brl`, `digitosParaCentavos`, `hojeISO`, `diaDe` (dia local de um instante), `dataBR`, `nomeMes`, `limpaCNPJ`, `mascaraCNPJ`, `validaCNPJ`, `mascaraCPF`, `mascaraTelefone`.
- `css/app.css`: variáveis em `:root` e `:root[data-tema="escuro"]` (cores, ver [graficos-tema](graficos-tema.md); `--altura-btn: 48px`, `--altura-abas`), `#topo`, `#abas`, `.kpis`, `.lista-item`, `.secao`, `.trilha`, `.segmento`, `.artigo`, `.fluxo`, `.btn`, `.escolhas`, `.grade`, `#rodape`, `.campo`, `.contador`, `.servico`, `.cartao`, `.aviso(.ruim/.bom)`, `.barra`, `dialog`, `#recado`.

**Depende de:** nada.

## Regras em vigor
- Toda tela é desenhada por `montarTela({ titulo, ajuda, corpo, voltar, proximo })`. Menu de baixo (`#abas`) com 4 abas e o botão "+" no meio (Início, Orçamentos, **+ Novo**, Dinheiro, Impostos); Dinheiro junta Recebidos e Finanças (`abasDinheiro`), marcada pela `ABA_DA_ROTA`. Voltar = seta ← no topo (some nas telas de topo). `proximo` fica fixo embaixo, acima das abas. Só o assistente esconde as abas e usa o botão Voltar embaixo.
- Letra normal (16px), botão 48px, telas em painel (números no alto, listas clicáveis). Sem leitura em voz alta (tirada na fase 6).
- `replaceChildren` sempre com `...[...].filter(Boolean)` (senão `null` aparece como texto).
- Cores: laranja = marca, botão principal e o que está escolhido; verde/amarelo/vermelho **só** para situação. Painel laranja cheio só na tela inicial. Use as variáveis de `:root`, nunca cor solta.
- Uma tela tem no máximo um botão laranja por assunto; o resto é `btn` branco, linha de lista ou `escolhas`.
- Janela é folha que sobe de baixo no celular; tocar fora cancela.
- Todo botão = ícone (emoji, que vira desenho) + texto (`botao(ico, texto, acao)`). Toque duplo, ou outro toque enquanto a ação ainda está gravando, é ignorado (`semRepetir`).
- "?" abre `AJUDA[chave]` da tela (`montarTela({ajuda})`); chave que falta mostra `geral`.
- Dinheiro estilo calculadora: só dígitos, entram pela direita, cursor sempre no fim, `inputmode=numeric`. Vazio mostra placeholder `R$ 0,00`.
- Excluir sempre passa por `confirmar(…, { perigo: true })`.
- CNPJ aceita letras (CNPJ alfanumérico): DV com valor `ASCII − 48`.
- `recado()` some ao trocar de tela (para mostrar na próxima: `depoisDaTela(() => recado(…))`) e, com a janela aberta, aparece dentro dela; no assistente o erro aparece no próprio texto vermelho (`.erro`), sem recado repetido.

## Em aberto / não testado
- Nada.

## Decisões e mudanças (mais nova primeiro)
- D25 (v0.13.0, 22/12/2026): modo escuro (toda cor virou variável), proteção contra toque duplo nos botões, ícones `mapa`, `telefone`, `camera`, `lua`, `sol`, `cofrinho`; ajuda `clientes`, `cliente`, `fotos`, `extra`, `gastar`, `reserva`.
- D24 (v0.12.0, 22/12/2026): CSS da agenda (`.cal-agenda`, `.marca-obra`), da barra por dia (`.barra-dia`, `.linha-rende`) e da lista de material (`.itens-mat`); ícone `chuva`; ajuda `agenda`, `lucro`, `material`.
- D23 (v0.11.0, 22/12/2026): peças do Pix ficam em `js/telas/pix.js` (CSS `.cartao-pix`, `.pix-topo`, `.qr`, `.pix-aviso`).
- D22 (v0.10.0, 22/12/2026): visual refeito a pedido do usuário (etapa A): ícones próprios, cores com papel definido, painel do mês, botão "+", tijolos de andamento, números em painel único, janelas de baixo. Saiu o botão fixo "Início" das telas de Meus dados (o menu já leva).
- D17 (v0.6.0, 20/12/2026): visual novo (letra normal, painel, menu de baixo, seta ← no topo, ⚙ no topo). Voz tirada (`falar`, `ouvirTela`, `data-falar`). Peças de painel novas. Ajuda das telas novas em `ajuda.js`.
- D15 (v0.4.0, 19/12/2026): `copiarTexto`, `campoCopiar` (rótulo, valor, botão Copiar que fica verde), CSS `.passo`, `.copiar`, `.obrigacao.*`, `.contador-aviso`, `.lista-avisos`.
- D10 (v0.2.0, 18/12/2026): `campoDecimal` (medidas com vírgula), `selo`, `perguntarOpcoes` (janela com botões, devolve o valor), CSS do calendário e `[hidden]` com `!important`.
- D4 (v0.1.0, 18/12/2026): peças iniciais; ícones com emoji (funcionam offline, sem biblioteca).
