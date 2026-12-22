# Impostos, imposto de renda e guias (aprender)

**Abra esta página para:** mexer na aba Impostos, na estimativa do imposto de renda ou nos textos explicativos (caminho do dinheiro, receber, pagar, organizar, impostos, IR, pagar menos imposto).

## Arquivos e funções
- `js/telas/impostos.js`: `mostrar` (#/impostos: DAS do mês, limite, notas, IR, "Para fazer", quanto paga de imposto; **sem MEI** chama `mostrarSemMEI`), `mostrarIR` (#/ir[/ano]; sem MEI vai para `mostrarAutonomo`), `mostrarAutonomo` (#/autonomo[/ano]), `cartaoConvenio` (usado nas duas telas de IR), `lerAutonomo(r)` (meta `autonomo`: `plano` simplificado|normal, `issModo` porcento|fixo|nao, `issPorcento`, `issFixoAno`), `simular` (sem MEI × com MEI).
- `js/financas.js` (sem MEI): `inssAutonomoMes`, `carneLeaoMes`, `issAutonomoMes`, `estimativaAutonomo` (mês a mês, acerto na declaração, total); `irAnual` (simplificado × completo + redução, usado pelo MEI e pelo autônomo).
- `config-fiscal.js`: bloco `autonomo` em cada ano (`inssSimplificado`, `inssNormal`, `tetoINSS`, `codigoINSS`, `carneLeao` com tabela mensal, dependente, desconto simplificado e redução mensal, `issPadrao`), tudo `// CONFERIR`.
- `js/telas/aprender.js`: `TEMAS`, `ORDEM_TEMAS`, `mostrar` (#/aprender[/tema]).
- `js/financas.js`: `estimativaIR({faturamento, despesas, outrosRendimentos, deducoes:{saude, dependentes}, ano, ir})` → simplificado × completo, `reducao`, `imposto`, `melhor`; `impostoTabela`, `reducaoIR`.
- `js/telas/impostos.js`: `lerDeducoesIR()` (meta `ir`: `saudeMensal` padrão R$ 870 — convênio da esposa —, `esposaDependente`, `outrosDependentes`), `deducoesDoAno(d, meses)`.
- `config-fiscal.js`: bloco `ir` em cada ano (`presuncaoServicos`, `isencaoAnual`, `reducaoAte`, `limiteDeclaracao`, `tabelaAnual`, `deducaoDependente`, `descontoSimplificadoMax`, `reducao`), todos `// CONFERIR`.

**Depende de:** [fiscal](fiscal.md), [obrigacoes](obrigacoes.md), [financas](financas.md).

## Regras em vigor
- **Sem MEI (perfil.temMEI falso):** a aba Impostos mostra a conta de autônomo no CPF: guias do mês (do trabalho do mês passado), total do ano, comparação com o MEI (DAS × meses + IR do MEI) e IR do ano.
  - INSS só nos meses com recebimento: plano simplificado 11% do salário mínimo (padrão; só quem atende PF) ou normal 20% do recebido entre o mínimo e o teto.
  - Carnê-leão: tabela mensal sobre recebido − o maior entre (livro caixa + INSS + dependentes) e o desconto simplificado mensal (R$ 607,20); redução mensal da Lei 15.270 pelo recebido bruto (até R$ 5 mil zera; até R$ 7.350 diminui). Gasto maior que o recebido passa para o mês seguinte.
  - ISS: % do recebido (padrão 3%), valor fixo por ano (÷ 12) ou nada; cada cidade tem regra.
  - Declaração: tudo tributável; completo abate livro caixa + INSS + dependentes + saúde; acerto = IR do ano − carnê-leão pago (negativo = restituição). Livro caixa = saídas da conta PJ em Finanças.
- IR do MEI: lucro = recebido − gastos PJ; isento = 32% do recebido (serviço); tributável = lucro − isento (mín. 0) + outros rendimentos.
- Lei 15.270/2025 (a partir de 2026): até R$ 60 mil/ano não paga; até R$ 88,2 mil tem redução. Declaração obrigatória se tributável > `limiteDeclaracao`.
- Imposto = tabela anual da base (simplificado: tributável − 20% até o teto; completo: − dependentes − saúde) − redução (até R$ 60 mil: até `maxima`; até R$ 88,2 mil: `constante − fator × tributável`; só de `reducao.desde` = 2026 em diante), nunca negativo. Mostra o menor.
- Convênio da esposa só abate se ela for dependente; a tela avisa.
- Tudo é estimativa: a tela sempre manda conferir com contador/Sebrae em caso de outros rendimentos.

## Em aberto / não testado
- `limiteDeclaracao` de 2027 (ano-base 2026) ainda não saiu: repetido do ano anterior, CONFERIR.

## Decisões e mudanças (mais nova primeiro)
- D25 (v0.13.0, 22/12/2026): em Aprender, atalhos para "Posso gastar hoje" e para a reserva.
- D19 (v0.8.0, 21/12/2026): simulação sem MEI (autônomo): INSS, carnê-leão e ISS mês a mês, IR do ano com acerto, comparação com o MEI; ajustes de plano do INSS e ISS da cidade; `irAnual` separado; aviso da tela inicial leva para Impostos.
- D18 (v0.7.0, 20/12/2026): cálculo do imposto de verdade (tabela anual, simplificado × completo, redução da Lei 15.270); convênio da esposa (R$ 870/mês, editável) e dependentes; KPI mostra o valor estimado.
- D17 (v0.6.0, 20/12/2026): área criada (fase 6).
