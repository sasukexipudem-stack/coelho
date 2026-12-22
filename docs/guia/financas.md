# Finanças: conta PJ e PF, contas fixas, dívidas, salário

**Abra esta página para:** mexer no controle do dinheiro (gasto, entrada, empresa → você), plano do mês, contas fixas, dívidas e simulador de quitação.

## Arquivos e funções
- `js/financas.js` (puro, testado em `tests/financas.test.js`): `resumoMes`, `jurosDoMes`, `mesesParaQuitar`, `ordenarDividas`, `planoQuitacao`, `historicoDaDivida`, `paraOndeFoi`, `sugestaoRetirada`, `mediaDiaADia`, `planoDoMes`, `estimativaIR` (este último usado em [impostos-ir](impostos-ir.md)).
- `js/telas/financas.js`: `mostrar` (#/financas[/mês], painel), `mostrarMovimentos` (#/movimentos/mês/filtro; filtro `todos`, `pf`, `pj` ou `cat-<categoria>`), `mostrarMovimento` (#/movimento/id|novo/tipo[/orcId]), `mostrarRetirada` (#/retirada); exporta `itemMovimento`. Gráfico: `graficoCategorias`.
- `js/telas/contas.js`: `mostrarLista` (#/contas), `mostrar` (#/conta/id|nova); exporta `situacaoConta(conta, mes, movimentos)` e `pagarConta(conta, mes)`.
- `js/telas/dividas.js`: `mostrarLista` (#/dividas: gráfico, ordem, simulador, dicas), `mostrar` (#/divida/id|nova, "Paguei uma parcela").
- `js/dados.js`: `CATEGORIAS`, `categoria`, `TIPOS_DIVIDA`, CRUD de `movimentos`, `contas`, `dividas`; `marcarSeExemplo`.

**Depende de:** [dados](dados.md) (stores), [recebimentos](recebimentos.md) (o que o cliente pagou = entrada da PJ), [gastar-reserva](gastar-reserva.md), [graficos-tema](graficos-tema.md), [ui](ui.md).

## Regras em vigor
- Caminho do dinheiro: cliente → **PJ** (recebimentos) → salário fixo → **PF** → contas da casa. `movimento.tipo`: `saida`, `entrada`, `retirada` (PJ→PF), `reserva` (dinheiro separado, ver [gastar-reserva](gastar-reserva.md)).
- Entrada da PJ = recebimentos do mês (não se lança de novo). Gasto com `conta:'pj'` = despesa da empresa (entra no IR como despesa).
- Gasto de obra: `movimento.orcamentoId`, escolhido em "É de qual obra?" (aparece nas categorias de obra e em tudo da PJ, menos DAS). Aberto pela obra (`/orcId`), mostra só as categorias de obra e não troca a conta. Ver [lucro](lucro.md).
- Conta fixa paga = movimento com `contaId` no mês (ou `contaMes`, se pagou a do mês que vem antes da hora); `situacaoConta` → paga/atrasada/aberta. Já venceu: pergunta "Paguei hoje" ou "Paguei no dia X".
- Pagar parcela: movimento `categoria:'dividas'` com `dividaId` e baixa o `saldo` (só ao criar).
- Plano do mês = salário − essenciais − outras contas − parcelas − dia a dia (média dos 3 meses anteriores de gastos PF que não são conta fixa nem dívida; sem histórico, o mês atual).
- Dívidas: avalanche (maior juros) ou bola de neve (menor saldo), guardado em meta `financas.metodo`; extra do simulador em `financas.extraDividas`. Parcela que não cobre os juros → "nunca acaba".
- Salário sugerido: média dos últimos 6 meses recebidos − gastos PJ − DAS − reserva (a porcentagem escolhida em Dinheiro guardado, sobre o que recebe; sem ela, 15% do que sobra), arredondado para baixo de R$10.
- Meta `financas`: `{salario, diaSalario, metodo, extraDividas}`.

## Em aberto / não testado
- Juros padrão por tipo de dívida são médias aproximadas (o usuário pode mudar).

## Decisões e mudanças (mais nova primeiro)
- D25 (v0.13.0, 22/12/2026): gráficos "Para onde foi o dinheiro" (com comparação) e da dívida; cartões "Posso gastar hoje" e "Dinheiro guardado"; DAS pago lança o gasto sozinho.
- D24 (v0.12.0, 22/12/2026): gasto ligado à obra; categorias `ajudante` e `material`.
- D17 (v0.6.0, 20/12/2026): área criada (fase 6). Dívidas sem ligação com banco: tudo digitado.
