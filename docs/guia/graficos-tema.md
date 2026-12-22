# Gráficos e modo escuro

**Abra esta página para:** mudar um gráfico, criar outro ou mexer nas cores do claro e do escuro.

## Arquivos e funções
- `js/graficos.js` (só desenha, em SVG): `colunas({valores, rotulos, nomes, inicial, ler})`, `linhas({series, marcas, rotuloX, ler, inicial, maximo, resumo})`, `chaveLinha(classe)`; `escala(maximo)` e `curto(centavos)` são puras.
- Recebido mês a mês: `graficoDoAno` em `js/telas/recebimentos.js`.
- Para onde foi o dinheiro: `graficoCategorias` em `js/telas/financas.js`, conta em `paraOndeFoi` (`js/financas.js`). Tocar numa barra abre `#/movimentos/<mês>/cat-<categoria>`.
- Dívida diminuindo: `graficoDivida` em `js/telas/dividas.js`, contas em `historicoDaDivida` e `planoQuitacao(...).saldos`; `anotarDivida` (`js/dados.js`) guarda o total de cada mês na meta `historicoDividas`.
- `js/tema.js` (script comum, no `<head>` **antes** do CSS, para a tela já nascer na cor certa): `window.tema.escolhido()`, `.escolher('auto'|'claro'|'escuro')`, `.pintarBarra()`. Botões em Meus dados → Cor da tela.
- Cores: `css/app.css`, `:root` (claro) e `:root[data-tema="escuro"]`.

**Depende de:** [ui](ui.md), [financas](financas.md), [recebimentos](recebimentos.md).

## Regras em vigor
### Gráficos
- Um assunto por gráfico, um eixo só, traço fino. Uma série = laranja da marca. Verde, amarelo e vermelho são só situação.
- O valor aparece em cima ao tocar, arrastar ou usar as setas do teclado; nada de número em cada ponto. Duas linhas levam legenda (`chaveLinha`).
- Mês em andamento compara com o mês passado **até o mesmo dia**. "O que mais subiu" só a partir de R$ 20.
- Dívida: o histórico começa no primeiro mês com dívida; mês sem anotação repete o anterior. O futuro vai até a dívida acabar (no máximo 60 meses; 24 se ela nunca acaba).

### Tema
- Automático (segue o celular), Clara ou Escura. A escolha fica só neste celular (`localStorage.tema`) e não vai no backup.
- **Cor nova só como variável, com valor nos dois temas.** Texto com contraste de pelo menos 4,5. As 4 cores das obras e as linhas dos gráficos passam no teste de daltonismo nos dois temas.
- PDFs, a imagem do antes e depois e o QR Code são sempre claros.

## Em aberto / não testado
- O modo escuro automático num Android de verdade.

## Decisões e mudanças (mais nova primeiro)
- D25 (v0.13.0, 22/12/2026): área criada (etapa D). Contraste, largura e erros conferidos em todas as telas, claro e escuro, com 375 e 340 px.
