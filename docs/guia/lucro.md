# Quanto rende cada obra (lucro por dia)

**Abra esta página para:** mudar a conta de quanto sobra por dia em cada obra, os gastos ligados à obra ou a tela "Quanto rende".

## Arquivos e funções
- `js/lucro.js` (puro, testado em `tests/lucro.test.js`): `contaDaObra({orc, config, custoDia, parceiros, movimentos, diasAgenda})`, `mediaPorDia(contas)`, `nivelPorDia(porDia, diaria)`, `SITUACOES_COM_CONTA`.
- `js/telas/lucro.js`: `#/lucro` (todas, da que rende mais para a que rende menos) e `#/lucro/<orcId>` (a conta linha por linha, dias, gastos); `linhaLucro(orc)` no detalhe do orçamento.
- Gasto da obra: `mostrarMovimento` em `js/telas/financas.js`, rota `#/movimento/novo/saida/<orcId>`; `podeSerDeObra`, `CATS_DE_OBRA`, `obrasParaGasto`.
- `contaDoOrcamento` em `js/calculos.js`: a mesma conta da etapa que o orçamento usa (`conferencia` chama ela).

**Depende de:** [orcamento](orcamento.md), [agenda](agenda.md) (dias), [financas](financas.md) (`movimento.orcamentoId`), [configuracoes](configuracoes.md) (diária, transporte, custos).

## Regras em vigor
- Sobra = mão de obra − parte do parceiro − ajudante − transporte − outros gastos da obra − custo fixo por dia × dias. Por dia = sobra ÷ dias **de quem usa o app**.
- Etapa cobrada usa a divisão travada (`etapa.divisao`); etapa aberta usa a conta do orçamento.
- Ajudante e transporte: obra terminada usa o que foi lançado e, sem lançamento, o previsto. Com a obra andando vale o **maior** dos dois (ainda vai ter gasto). O transporte previsto conta mesmo quando o orçamento não cobra deslocamento.
- Dias: o que a pessoa corrigiu (`orc.diasTrabalhados`, só obra terminada) → agenda → previsto no orçamento. Zero dias = não mostra valor por dia.
- Verde = paga a diária ou mais; amarelo = pelo menos 80% dela; vermelho = menos que isso ou prejuízo. O risco tracejado é a diária.
- Não olha se o cliente já pagou: mostra à parte o que falta receber.

## Em aberto / não testado
- Gasto lançado só em parte (ex.: um tanque de quatro) deixa a obra terminada parecendo melhor do que foi. A tela mostra quantos gastos entraram.

## Decisões e mudanças (mais nova primeiro)
- D25 (v0.13.0, 22/12/2026): serviço a mais aprovado entra no valor e nos dias da obra ([extra](extra.md)).
- D24 (v0.12.0, 22/12/2026): área criada (etapa C).
